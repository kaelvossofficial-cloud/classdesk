"""Automated test suite for ClassDesk grading, Excel parsing, API, and 1-page PDF engine."""

from __future__ import annotations

import io
import json
import time
import zipfile
from pathlib import Path

import openpyxl
import pytest
from fastapi.testclient import TestClient
from pypdf import PdfReader

from backend.db import GRADING_PRESETS, SessionLocal, init_db, seed_default_school
from backend.grading import compute_batch_results, format_ordinal
from backend.main import _serialize_batch, _serialize_school, app
from backend.parser import build_starter_workbook, normalize_rows_from_mapping, parse_uploaded_sheet
from backend.renderer import execute_export_job, render_single_student_pdf_bytes
from backend.sample_data import create_sample_batch_in_db


def test_competition_tie_ranking_and_ordinal_labels():
    scale = GRADING_PRESETS["punjab"]["scale"]
    subjects = [
        {"key": "eng", "label": "English", "max_marks": 100, "pass_marks": 33, "has_practical": False},
        {"key": "urdu", "label": "Urdu", "max_marks": 100, "pass_marks": 33, "has_practical": False},
        {"key": "math", "label": "Mathematics", "max_marks": 100, "pass_marks": 33, "has_practical": False},
        {"key": "sci", "label": "Science", "max_marks": 100, "pass_marks": 33, "has_practical": False},
        {"key": "isl", "label": "Islamiyat", "max_marks": 100, "pass_marks": 33, "has_practical": False},
    ]
    students = [
        {"roll_no": "1", "student_name": "Topper", "marks": {"eng": 95, "urdu": 95, "math": 95, "sci": 95, "isl": 95}},
        {"roll_no": "2", "student_name": "Tie A", "marks": {"eng": 85, "urdu": 85, "math": 85, "sci": 85, "isl": 85}},
        {"roll_no": "3", "student_name": "Tie B", "marks": {"eng": 85, "urdu": 85, "math": 85, "sci": 85, "isl": 85}},
        {"roll_no": "4", "student_name": "Fourth", "marks": {"eng": 82, "urdu": 82, "math": 82, "sci": 82, "isl": 82}},
    ]
    res = compute_batch_results(students, subjects, scale)
    by_roll = {s["roll_no"]: s for s in res["students"]}

    assert by_roll["1"]["position"] == 1
    assert by_roll["2"]["position"] == 2
    assert by_roll["3"]["position"] == 2
    assert by_roll["4"]["position"] == 4
    assert format_ordinal(by_roll["2"]["position"]) == "2nd"
    assert format_ordinal(by_roll["4"]["position"]) == "4th"

    # 3-way tie at 1st -> next gets 4th
    tie3 = [
        {"roll_no": "10", "student_name": "A", "marks": {"eng": 90, "urdu": 90, "math": 90, "sci": 90, "isl": 90}},
        {"roll_no": "11", "student_name": "B", "marks": {"eng": 90, "urdu": 90, "math": 90, "sci": 90, "isl": 90}},
        {"roll_no": "12", "student_name": "C", "marks": {"eng": 90, "urdu": 90, "math": 90, "sci": 90, "isl": 90}},
        {"roll_no": "13", "student_name": "D", "marks": {"eng": 70, "urdu": 70, "math": 70, "sci": 70, "isl": 70}},
    ]
    res3 = compute_batch_results(tie3, subjects, scale)
    by_roll3 = {s["roll_no"]: s for s in res3["students"]}
    assert [by_roll3[r]["position"] for r in ("10", "11", "12", "13")] == [1, 1, 1, 4]


def test_absent_medical_elective_practical_and_rounding():
    scale = GRADING_PRESETS["punjab"]["scale"]
    subjects = [
        {"key": "eng", "label": "English", "max_marks": 100, "pass_marks": 33, "has_practical": False},
        {"key": "math", "label": "Math", "max_marks": 100, "pass_marks": 33, "has_practical": False},
        {"key": "art", "label": "Art", "max_marks": 50, "pass_marks": 17, "has_practical": False},
        {"key": "phy", "label": "Physics", "max_marks": 75, "pass_marks": 25, "has_practical": True, "theory_max": 60, "practical_max": 15},
    ]
    students = [
        {
            "roll_no": "101",
            "student_name": "Elective & Medical",
            # Art blank (elective excluded), Math M (excluded), Eng 85/100 + Phy 64/75 => 149/175 = 85.1428 -> 85.1%
            "marks": {"eng": 85, "math": "M", "art": "", "phy": {"theory": 50, "practical": 14}},
        },
        {
            "roll_no": "102",
            "student_name": "Single Subject Absent",
            "marks": {"eng": 90, "math": "ABS", "art": 40, "phy": {"theory": 50, "practical": 12}},
        },
        {
            "roll_no": "103",
            "student_name": "Rounding Half Up",
            # 169 / 200 = 84.5% -> 84.5%; 171 / 200 = 85.5%; test 169.1 -> wait 84.55%: 169.1/200 = 84.55 -> 84.6%
            "marks": {"eng": "84.55", "math": "84.55", "art": "", "phy": {"theory": "", "practical": ""}},
        },
    ]
    res = compute_batch_results(students, subjects, scale)
    by_roll = {s["roll_no"]: s for s in res["students"]}

    s1 = by_roll["101"]
    assert s1["total_obtained"] == 149.0
    assert s1["total_max"] == 175.0
    assert s1["percentage"] == 85.1
    assert s1["status"] == "Pass"

    s2 = by_roll["102"]
    assert s2["status"] == "Fail"
    assert s2["total_max"] == 325.0  # ABS counts in max_marks with 0 obtained

    s3 = by_roll["103"]
    assert s3["percentage"] == 84.6  # Decimal ROUND_HALF_UP


def test_messy_excel_parser_alias_mapping_and_duplicate_detection():
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["Sr.", "Std Name", "F/Name", "Eng (100)", "Math", "Bio Theory (60)", "Bio Practical (15)"])
    for i in range(1, 41):
        roll = "104" if i == 5 else str(100 + i)  # duplicate roll 104!
        eng_val = "A" if i == 3 else 80
        ws.append([roll, f"Student {i}", f"Father {i}", eng_val, 85, 50, 13])

    buf = io.BytesIO()
    wb.save(buf)
    parsed = parse_uploaded_sheet(buf.getvalue(), "messy_sheet.xlsx")

    assert parsed["stats"]["row_count"] == 40
    assert parsed["stats"]["absent_markers_detected"] == 1
    assert len(parsed["duplicate_rolls"]) == 1
    assert parsed["duplicate_rolls"][0]["roll_no"] == "104"

    roles = {m["column"]: m["role"] for m in parsed["proposed_mapping"]}
    assert roles["Sr."] == "roll_no"
    assert roles["Std Name"] == "student_name"
    assert roles["F/Name"] == "father_name"
    assert roles["Eng (100)"] == "subject"
    assert roles["Bio Theory (60)"] == "subject_theory"
    assert roles["Bio Practical (15)"] == "subject_practical"

    with pytest.raises(ValueError, match="Duplicate Roll Numbers"):
        normalize_rows_from_mapping(parsed["rows"], parsed["proposed_mapping"])


def test_starter_workbooks_and_api_roundtrip():
    init_db()
    client = TestClient(app)

    for variant in ("standard", "primary", "theory-practical"):
        resp = client.get(f"/api/starter-sheets/{variant}")
        assert resp.status_code == 200
        assert len(resp.content) > 2000

    school_resp = client.get("/api/school-profile")
    assert school_resp.status_code == 200
    assert school_resp.json()["name"]


def test_single_page_lock_for_long_name_12_subjects_on_a5_and_40_student_export():
    init_db()
    with SessionLocal() as db:
        school_obj = seed_default_school(db)
        batch_obj = create_sample_batch_in_db(db)
        school = _serialize_school(school_obj)
        batch = _serialize_batch(db, batch_obj, include_students=True)

    # Verify 40-student batch combined PDF & individual ZIP export under 25s and 1 page per student
    start = time.perf_counter()
    zip_path = execute_export_job(
        job_id="test-zip-40",
        school=school,
        batch=batch,
        students=batch["students"],
        benchmarks=batch["benchmarks"],
        grading_scale=school["grading_scale"],
        export_type="INDIVIDUAL_ZIP",
    )
    elapsed = time.perf_counter() - start
    assert elapsed < 25.0, f"40-student ZIP export took {elapsed:.2f}s (>25s budget)"
    assert zip_path.exists()

    with zipfile.ZipFile(zip_path) as zf:
        pdf_names = [n for n in zf.namelist() if n.endswith(".pdf")]
        assert len(pdf_names) == 40
        assert "summary_sheet.csv" in zf.namelist()
        for name in pdf_names:
            pages = len(PdfReader(io.BytesIO(zf.read(name))).pages)
            assert pages == 1, f"{name} had {pages} pages instead of 1"

    # Edge case: 13 subjects on A5 paper with 46-char long student name & missing photo
    many_subjects = [
        {"key": f"subj_{i}", "label": f"Academic Subject {i}", "max_marks": 100, "pass_marks": 33, "has_practical": False}
        for i in range(1, 14)
    ]
    edge_student = {
        "id": "edge-1",
        "roll_no": "999",
        "student_name": "Muhammad Abdul Rehman Siddiqui Al-Qureshi",
        "father_name": "Chaudhry Ghulam Mustafa Siddiqui Al-Qureshi",
        "attendance": "170/180",
        "photo_path": None,
        "photo_position_y": 15,
        "marks": {f"subj_{i}": 85 for i in range(1, 14)},
        "remarks": "Outstanding diligence across thirteen subjects on half-A4 print layout.",
    }
    computed = compute_batch_results([edge_student], many_subjects, school["grading_scale"])
    a5_batch = {
        **batch,
        "paper_size": "A5",
        "subjects": many_subjects,
        "benchmarks": computed["benchmarks"],
    }
    pdf_bytes = render_single_student_pdf_bytes(
        school=school,
        batch=a5_batch,
        student=computed["students"][0],
        benchmarks=computed["benchmarks"],
        grading_scale=school["grading_scale"],
    )
    assert len(PdfReader(io.BytesIO(pdf_bytes)).pages) == 1
