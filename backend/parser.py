"""Smart Excel/CSV sheet parser, alias mapper, and starter template generator."""

from __future__ import annotations

import io
import re
from typing import Any

import openpyxl
import pandas as pd
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from backend.grading import classify_marker

ROLL_ALIASES = {
    "roll", "rollno", "roll_no", "roll#", "rollnumber", "sr", "srno", "sr#", "id", "stdid", "studentid", "regno"
}
NAME_ALIASES = {
    "name", "student", "studentname", "stdname", "sname", "fullname", "candidatename", "pupilname"
}
FATHER_ALIASES = {
    "father", "fathername", "fathersname", "fname", "f/name", "guardian", "guardianname", "parentname"
}
ATTENDANCE_ALIASES = {"attendance", "att", "present", "days", "presentdays"}
REMARKS_ALIASES = {"remarks", "remark", "comment", "comments", "note", "teacherremarks"}

SUBJECT_SHORTCUTS = {
    "eng": "English",
    "english": "English",
    "urdu": "Urdu",
    "math": "Mathematics",
    "maths": "Mathematics",
    "mathematics": "Mathematics",
    "sci": "Science",
    "science": "Science",
    "gen science": "General Science",
    "g.sci": "General Science",
    "isl": "Islamiyat",
    "islamiat": "Islamiyat",
    "islamiyat": "Islamiyat",
    "pst": "Pakistan Studies",
    "pak studies": "Pakistan Studies",
    "pak.st": "Pakistan Studies",
    "phy": "Physics",
    "physics": "Physics",
    "chem": "Chemistry",
    "chemistry": "Chemistry",
    "bio": "Biology",
    "biology": "Biology",
    "comp": "Computer Science",
    "cs": "Computer Science",
    "computer": "Computer Science",
    "gk": "General Knowledge",
    "art": "Art & Drawing",
    "drawing": "Art & Drawing",
}


def _norm_key(header: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", str(header).strip().lower())


def _slug_key(label: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "_", label.strip().lower()).strip("_")
    return s or "subject"


def _extract_max_marks(header: str) -> tuple[str, int | None]:
    m = re.search(r"\((\d+(?:\.\d+)?)\)\s*$", str(header).strip())
    if m:
        clean = str(header).strip()[: m.start()].strip()
        return clean, int(float(m.group(1)))
    m2 = re.search(r"/\s*(\d+(?:\.\d+)?)\s*$", str(header).strip())
    if m2:
        clean = str(header).strip()[: m2.start()].strip()
        return clean, int(float(m2.group(1)))
    return str(header).strip(), None


def _pretty_subject_label(raw_label: str) -> str:
    key = raw_label.strip().lower()
    if key in SUBJECT_SHORTCUTS:
        return SUBJECT_SHORTCUTS[key]
    return raw_label.strip().title() if raw_label.strip().islower() else raw_label.strip()


def build_starter_workbook(variant: str) -> bytes:
    """Create 1 of 3 starter .xlsx templates for schools."""
    wb = openpyxl.Workbook()
    ws = wb.active

    header_fill = PatternFill(start_color="14532D", end_color="14532D", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    body_font = Font(name="Calibri", size=11, color="1B1917")
    thin = Side(border_style="thin", color="D6D3D1")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    if variant == "primary":
        ws.title = "Primary Marks"
        headers = [
            "Roll No",
            "Student Name",
            "Father Name",
            "Attendance",
            "English (100)",
            "Urdu (100)",
            "Mathematics (100)",
            "General Knowledge (50)",
            "Islamiyat (50)",
            "Art & Drawing (50)",
            "Remarks",
        ]
        sample_rows = [
            ["101", "Ayan Ahmed", "Tariq Mehmood", "176/180", 92, 88, 95, 46, 48, 45, "Bright and curious learner."],
            ["102", "Hoorain Fatima", "Sajid Hussain", "178/180", 95, 91, 90, 48, 49, 47, "Excellent handwriting and focus."],
            ["103", "Zainab Noor", "Imran Ali", "169/180", 78, 84, "A", 40, 44, 42, "Absent in Math paper."],
        ]
    elif variant == "theory-practical":
        ws.title = "Science Marks Split"
        headers = [
            "Roll No",
            "Student Name",
            "Father Name",
            "Attendance",
            "English (100)",
            "Urdu (100)",
            "Mathematics (100)",
            "Physics Theory (60)",
            "Physics Practical (15)",
            "Chemistry Theory (60)",
            "Chemistry Practical (15)",
            "Computer Theory (50)",
            "Computer Practical (25)",
        ]
        sample_rows = [
            ["201", "Hamza Raza", "Muhammad Arif", "174/180", 86, 82, 91, 52, 14, 49, 13, 44, 23],
            ["202", "Ayesha Siddiqa", "Kamran Ashraf", "179/180", 90, 88, 94, 56, 15, 53, 14, 46, 24],
            ["203", "Bilal Khan", "Aslam Khan", "165/180", 71, 74, 68, 41, 11, 39, "A", "", ""],
        ]
    else:
        ws.title = "Standard Marks"
        headers = [
            "Roll No",
            "Student Name",
            "Father Name",
            "Attendance",
            "English (100)",
            "Urdu (100)",
            "Mathematics (100)",
            "Science (100)",
            "Islamiyat (50)",
            "Pakistan Studies (50)",
            "Computer Science (100)",
            "Remarks",
        ]
        sample_rows = [
            ["101", "Ali Raza", "Muhammad Akram", "175/180", 88, 84, 92, 86, 45, 43, 89, "Consistent top performer."],
            ["102", "Fatima Zahra", "Khalid Mahmood", "178/180", 91, 89, 85, 88, 47, 45, 90, ""],
            ["103", "Usman Ghani", "Nadeem Akhtar", "162/180", 67, 72, "A", 64, 38, 36, 70, "Needs Math re-test."],
        ]

    ws.append(headers)
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border
    ws.row_dimensions[1].height = 28

    for r_idx, row_vals in enumerate(sample_rows, start=2):
        ws.append(row_vals)
        for c_idx in range(1, len(headers) + 1):
            cell = ws.cell(row=r_idx, column=c_idx)
            cell.font = body_font
            cell.border = border
            cell.alignment = Alignment(horizontal="left" if c_idx in (2, 3, len(headers)) else "center", vertical="center")

    for col_idx, header in enumerate(headers, start=1):
        width = max(14, min(32, len(header) + 6))
        ws.column_dimensions[get_column_letter(col_idx)].width = width

    # Add a quick format instruction sheet
    guide = wb.create_sheet(title="Format Guide")
    guide_lines = [
        ["ClassDesk Best Sheet Format Tips"],
        ["1. Keep Row 1 as clear column headers (e.g., Roll No, Student Name, English (100))."],
        ["2. Roll No values must be unique for every student in the class."],
        ["3. Type 'A' or 'ABS' for absent students; type 'M' or 'Leave' for medical leave."],
        ["4. Leave elective subjects blank if a student does not take that subject."],
        ["5. For Science Theory + Practical, name columns e.g. 'Physics Theory (60)' and 'Physics Practical (15)'."],
    ]
    for row in guide_lines:
        guide.append(row)
    guide.column_dimensions["A"].width = 88

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def parse_uploaded_sheet(file_bytes: bytes, filename: str) -> dict[str, Any]:
    """Parse .xlsx/.xls/.csv safely preserving Roll No strings and absent markers."""
    lower = (filename or "").lower()
    if lower.endswith(".csv"):
        df = pd.read_csv(io.BytesIO(file_bytes), dtype=str, keep_default_na=False)
    elif lower.endswith(".xlsx"):
        df = pd.read_excel(io.BytesIO(file_bytes), dtype=str, keep_default_na=False, engine="openpyxl")
    elif lower.endswith(".xls"):
        df = pd.read_excel(io.BytesIO(file_bytes), dtype=str, keep_default_na=False)
    else:
        raise ValueError("Unsupported file format. Please upload .xlsx, .xls, or .csv.")

    # Clean column names and drop completely blank rows/columns
    df.columns = [str(c).strip() if str(c).strip() else f"Column_{i+1}" for i, c in enumerate(df.columns)]
    df = df.loc[:, ~df.columns.str.startswith("Unnamed:")]
    df = df.apply(lambda col: col.map(lambda v: str(v).strip() if v is not None else ""))
    df = df[df.apply(lambda r: any(bool(v) for v in r), axis=1)].reset_index(drop=True)

    if df.empty or len(df.columns) == 0:
        raise ValueError("The uploaded file appears empty. Please check Row 1 headers and student rows.")

    columns = list(df.columns)
    proposed_mapping: list[dict[str, Any]] = []
    used_subject_keys: dict[str, int] = {}

    # Detect Theory / Practical base pairs first
    tp_pairs: dict[str, dict[str, Any]] = {}

    for col in columns:
        clean_name, inline_max = _extract_max_marks(col)
        nk = _norm_key(clean_name)

        role = "ignore"
        label = clean_name
        subject_key = ""
        max_marks = inline_max or 100
        pass_marks = max(1, round(max_marks * 0.33))

        if nk in ROLL_ALIASES or (nk.startswith("roll") and len(nk) <= 10):
            role = "roll_no"
        elif nk in NAME_ALIASES:
            role = "student_name"
        elif nk in FATHER_ALIASES or "father" in nk:
            role = "father_name"
        elif nk in ATTENDANCE_ALIASES:
            role = "attendance"
        elif nk in REMARKS_ALIASES:
            role = "remarks"
        else:
            # Check if Theory or Practical sub-column
            m_th = re.match(r"^(.+?)[\s_-]+(?:theory|th)$", clean_name, re.IGNORECASE)
            m_pr = re.match(r"^(.+?)[\s_-]+(?:practical|prac|pr)$", clean_name, re.IGNORECASE)
            if m_th:
                base = _pretty_subject_label(m_th.group(1))
                s_key = _slug_key(base)
                role = "subject_theory"
                label = base
                subject_key = s_key
                max_marks = inline_max or 60
                tp_pairs.setdefault(s_key, {"label": base})["theory_max"] = max_marks
            elif m_pr:
                base = _pretty_subject_label(m_pr.group(1))
                s_key = _slug_key(base)
                role = "subject_practical"
                label = base
                subject_key = s_key
                max_marks = inline_max or 15
                tp_pairs.setdefault(s_key, {"label": base})["practical_max"] = max_marks
            else:
                # Verify column mostly contains numeric marks or A/M/blank markers
                vals = [v for v in df[col].tolist() if v]
                valid_count = sum(1 for v in vals if classify_marker(v) in ("NUMERIC", "ABSENT", "MEDICAL"))
                if vals and (valid_count / len(vals)) >= 0.45:
                    role = "subject"
                    label = _pretty_subject_label(clean_name)
                    base_slug = _slug_key(label)
                    count = used_subject_keys.get(base_slug, 0)
                    used_subject_keys[base_slug] = count + 1
                    subject_key = base_slug if count == 0 else f"{base_slug}_{count + 1}"
                elif not vals:
                    role = "subject"
                    label = _pretty_subject_label(clean_name)
                    subject_key = _slug_key(label)

        proposed_mapping.append(
            {
                "column": col,
                "role": role,
                "subject_key": subject_key,
                "label": label,
                "max_marks": max_marks,
                "pass_marks": max(1, round(max_marks * 0.33)),
            }
        )

    rows: list[dict[str, str]] = df.to_dict(orient="records")

    # Identify warnings & duplicate Roll Numbers
    warnings: list[str] = []
    roll_cols = [m["column"] for m in proposed_mapping if m["role"] == "roll_no"]
    name_cols = [m["column"] for m in proposed_mapping if m["role"] == "student_name"]
    subj_cols = [m for m in proposed_mapping if m["role"].startswith("subject")]

    if not roll_cols:
        warnings.append("No Roll Number column was auto-detected — please assign one below.")
    if not name_cols:
        warnings.append("No Student Name column was auto-detected — please assign one below.")
    if not subj_cols:
        warnings.append("No Marks columns detected — mark subject columns below.")

    duplicate_rolls: list[dict[str, Any]] = []
    if roll_cols:
        rc = roll_cols[0]
        seen: dict[str, list[int]] = {}
        for idx, row in enumerate(rows):
            val = str(row.get(rc, "")).strip()
            if val:
                seen.setdefault(val, []).append(idx)
        for roll_val, indices in seen.items():
            if len(indices) > 1:
                duplicate_rolls.append({"roll_no": roll_val, "row_indices": indices})
        if duplicate_rolls:
            dup_list = ", ".join(d["roll_no"] for d in duplicate_rolls[:5])
            warnings.append(f"{len(duplicate_rolls)} duplicate Roll No(s) found ({dup_list}). Edit inline before continuing.")

    absent_cells = 0
    for row in rows:
        for sc in subj_cols:
            if classify_marker(row.get(sc["column"])) == "ABSENT":
                absent_cells += 1

    proposed_subjects = build_subjects_from_mapping(proposed_mapping)

    return {
        "filename": filename,
        "columns": columns,
        "proposed_mapping": proposed_mapping,
        "proposed_subjects": proposed_subjects,
        "rows": rows,
        "warnings": warnings,
        "duplicate_rolls": duplicate_rolls,
        "stats": {
            "row_count": len(rows),
            "subject_count": len(proposed_subjects),
            "absent_markers_detected": absent_cells,
        },
    }


def build_subjects_from_mapping(mapping: list[dict[str, Any]]) -> list[dict[str, Any]]:
    subjects_by_key: dict[str, dict[str, Any]] = {}
    ordered_keys: list[str] = []

    for m in mapping:
        role = m.get("role", "ignore")
        if role not in ("subject", "subject_theory", "subject_practical"):
            continue
        key = m.get("subject_key") or _slug_key(m.get("label") or m.get("column", "subj"))
        label = (m.get("label") or m.get("column") or key).strip()
        col_max = int(float(m.get("max_marks") or 100))
        col_pass = int(float(m.get("pass_marks") or max(1, round(col_max * 0.33))))

        if key not in subjects_by_key:
            ordered_keys.append(key)
            subjects_by_key[key] = {
                "key": key,
                "label": label,
                "max_marks": col_max,
                "pass_marks": col_pass,
                "has_practical": role in ("subject_theory", "subject_practical"),
                "theory_max": col_max if role == "subject_theory" else None,
                "practical_max": col_max if role == "subject_practical" else None,
            }
        else:
            existing = subjects_by_key[key]
            existing["has_practical"] = True
            if role == "subject_theory":
                existing["theory_max"] = col_max
            elif role == "subject_practical":
                existing["practical_max"] = col_max
            t_m = existing.get("theory_max") or 0
            p_m = existing.get("practical_max") or 0
            existing["max_marks"] = t_m + p_m if (t_m or p_m) else existing["max_marks"] + col_max
            existing["pass_marks"] = max(1, round(existing["max_marks"] * 0.33))

    return [subjects_by_key[k] for k in ordered_keys]


def normalize_rows_from_mapping(
    rows: list[dict[str, Any]],
    mapping: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Convert raw rows + edited mapping into validated student dicts + subject definitions."""
    subjects = build_subjects_from_mapping(mapping)
    if not subjects:
        raise ValueError("Please map at least one subject marks column.")

    roll_col = next((m["column"] for m in mapping if m.get("role") == "roll_no"), None)
    name_col = next((m["column"] for m in mapping if m.get("role") == "student_name"), None)
    father_col = next((m["column"] for m in mapping if m.get("role") == "father_name"), None)
    att_col = next((m["column"] for m in mapping if m.get("role") == "attendance"), None)
    rem_col = next((m["column"] for m in mapping if m.get("role") == "remarks"), None)

    if not roll_col or not name_col:
        raise ValueError("Both a Roll Number column and a Student Name column are required.")

    students: list[dict[str, Any]] = []
    seen_rolls: dict[str, int] = {}
    duplicates: list[str] = []

    for idx, row in enumerate(rows):
        roll_no = str(row.get(roll_col, "")).strip()
        student_name = str(row.get(name_col, "")).strip()
        if not roll_no and not student_name:
            continue
        if not roll_no:
            roll_no = str(idx + 1)
        if not student_name:
            student_name = f"Student {roll_no}"

        if roll_no in seen_rolls:
            duplicates.append(roll_no)
        seen_rolls[roll_no] = idx

        marks: dict[str, Any] = {}
        for m in mapping:
            role = m.get("role", "ignore")
            if role not in ("subject", "subject_theory", "subject_practical"):
                continue
            key = m.get("subject_key") or _slug_key(m.get("label") or m.get("column", ""))
            raw_val = str(row.get(m["column"], "")).strip()

            if role == "subject":
                marks[key] = raw_val
            else:
                entry = marks.get(key)
                if not isinstance(entry, dict):
                    entry = {}
                if role == "subject_theory":
                    entry["theory"] = raw_val
                else:
                    entry["practical"] = raw_val
                marks[key] = entry

        students.append(
            {
                "roll_no": roll_no,
                "student_name": student_name,
                "father_name": str(row.get(father_col, "")).strip() if father_col else "",
                "attendance": str(row.get(att_col, "")).strip() if att_col else "",
                "remarks": str(row.get(rem_col, "")).strip() if rem_col else "",
                "marks": marks,
            }
        )

    if duplicates:
        raise ValueError(f"Duplicate Roll Numbers found: {', '.join(sorted(set(duplicates)))}. Fix them inline before proceeding.")
    if not students:
        raise ValueError("No valid student rows found after mapping.")

    return students, subjects
