"""Generate 3 starter .xlsx sheets, a 40-student mock class Excel, and 3 sample 1-page PDFs."""

from __future__ import annotations

import io
import json
import sys
from pathlib import Path

import openpyxl
from pypdf import PdfReader

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR))

from backend.db import SAMPLES_DIR, SessionLocal, init_db, seed_default_school  # noqa: E402
from backend.parser import build_starter_workbook  # noqa: E402
from backend.renderer import render_single_student_pdf_bytes  # noqa: E402
from backend.sample_data import SAMPLE_SUBJECTS, create_sample_batch_in_db  # noqa: E402


def write_40_student_mock_excel(students: list[dict], dest: Path) -> None:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Grade 9 Marks"

    headers = ["Roll No", "Student Name", "Father Name", "Attendance"]
    for s in SAMPLE_SUBJECTS:
        if s.get("has_practical"):
            headers.append(f"{s['label']} Theory ({s['theory_max']})")
            headers.append(f"{s['label']} Practical ({s['practical_max']})")
        else:
            headers.append(f"{s['label']} ({s['max_marks']})")
    headers.append("Remarks")
    ws.append(headers)

    for stu in students:
        row = [stu["roll_no"], stu["student_name"], stu.get("father_name", ""), stu.get("attendance", "")]
        marks = stu.get("marks", {})
        for s in SAMPLE_SUBJECTS:
            val = marks.get(s["key"], "")
            if s.get("has_practical"):
                obj = val if isinstance(val, dict) else {}
                row.append(obj.get("theory", ""))
                row.append(obj.get("practical", ""))
            else:
                row.append(val)
        row.append(stu.get("remarks", ""))
        ws.append(row)

    dest.parent.mkdir(parents=True, exist_ok=True)
    wb.save(dest)


def main() -> int:
    init_db()
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Starter .xlsx workbooks
    for variant, filename in [
        ("standard", "Standard_Marks.xlsx"),
        ("primary", "Primary_Simple.xlsx"),
        ("theory-practical", "Theory_Practical_Split.xlsx"),
    ]:
        out_path = SAMPLES_DIR / filename
        out_path.write_bytes(build_starter_workbook(variant))
        print(f"Generated starter sheet: {out_path}")

    # 2. 40-student mock batch + mock spreadsheet + 3 edge-case 1-page PDFs
    with SessionLocal() as db:
        school_obj = seed_default_school(db)
        batch_obj = create_sample_batch_in_db(db)

        from backend.main import _serialize_batch, _serialize_school

        school = _serialize_school(school_obj)
        batch = _serialize_batch(db, batch_obj, include_students=True)

    students = batch["students"]
    mock_xlsx = SAMPLES_DIR / "Mock_40_Students_Grade9.xlsx"
    write_40_student_mock_excel(students, mock_xlsx)
    print(f"Generated 40-student mock spreadsheet: {mock_xlsx}")

    top_stu = max(students, key=lambda s: s["percentage"])
    long_stu = max(students, key=lambda s: len(s["student_name"]) + len(s.get("father_name") or ""))
    missing_photo_stu = next(s for s in students if not s.get("photo_path"))

    for label, stu in [
        ("top_student.pdf", top_stu),
        ("long_name_student.pdf", long_stu),
        ("missing_photo_student.pdf", missing_photo_stu),
    ]:
        pdf_bytes = render_single_student_pdf_bytes(
            school=school,
            batch=batch,
            student=stu,
            benchmarks=batch["benchmarks"],
            grading_scale=school["grading_scale"],
        )
        page_count = len(PdfReader(io.BytesIO(pdf_bytes)).pages)
        assert page_count == 1, f"{label} rendered {page_count} pages (expected strictly 1)"
        out_pdf = SAMPLES_DIR / label
        out_pdf.write_bytes(pdf_bytes)
        print(f"Verified 1-page PDF ({len(pdf_bytes)} bytes): {out_pdf}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
