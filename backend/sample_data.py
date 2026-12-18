"""Realistic 40-student sample batch, avatar photos, and cursive signatures generator."""

from __future__ import annotations

import json
import math
import random
import uuid
from typing import Any

from PIL import Image, ImageDraw
from sqlalchemy.orm import Session

from backend.db import (
    Batch,
    DEFAULT_BATCH_OPTIONS,
    PHOTO_ASSETS_DIR,
    SCHOOL_ASSETS_DIR,
    SchoolProfile,
    Student,
    seed_default_school,
)
from backend.grading import compute_batch_results, generate_auto_remark

SAMPLE_SUBJECTS: list[dict[str, Any]] = [
    {"key": "english", "label": "English", "max_marks": 100, "pass_marks": 33, "has_practical": False},
    {"key": "urdu", "label": "Urdu", "max_marks": 100, "pass_marks": 33, "has_practical": False},
    {"key": "mathematics", "label": "Mathematics", "max_marks": 100, "pass_marks": 33, "has_practical": False},
    {"key": "islamiyat", "label": "Islamiyat", "max_marks": 50, "pass_marks": 17, "has_practical": False},
    {"key": "pakistan_studies", "label": "Pakistan Studies", "max_marks": 50, "pass_marks": 17, "has_practical": False},
    {
        "key": "physics",
        "label": "Physics",
        "max_marks": 75,
        "pass_marks": 25,
        "has_practical": True,
        "theory_max": 60,
        "practical_max": 15,
    },
    {
        "key": "chemistry",
        "label": "Chemistry",
        "max_marks": 75,
        "pass_marks": 25,
        "has_practical": True,
        "theory_max": 60,
        "practical_max": 15,
    },
    {
        "key": "computer_science",
        "label": "Computer Science",
        "max_marks": 75,
        "pass_marks": 25,
        "has_practical": True,
        "theory_max": 50,
        "practical_max": 25,
    },
]

SAMPLE_NAMES: list[tuple[str, str]] = [
    ("Ayesha Tariq", "Tariq Mehmood"),
    ("Hamza Ali Khan", "Sajid Ali Khan"),
    ("Zainab Noor", "Muhammad Imran"),
    ("Muhammad Abdul Rehman Siddiqui Al-Qureshi", "Chaudhry Ghulam Mustafa Siddiqui"),
    ("Hoorain Fatima", "Kamran Ashraf"),
    ("Bilal Ahmed", "Nadeem Ahmed"),
    ("Maham Raza", "Syed Raza Haider"),
    ("Saad Abdullah", "Abdullah Javed"),
    ("Areeba Zahra", "Khalid Mehmood"),
    ("Umar Farooq", "Farooq Azam"),
    ("Eman Fatima", "Waseem Akram"),
    ("Hassan Raza", "Ghulam Abbas"),
    ("Minahil Tariq", "Tariq Aziz"),
    ("Zayan Mustafa", "Mustafa Kamal"),
    ("Laiba Noor", "Zahid Hussain"),
    ("Daniyal Sheikh", "Imtiaz Sheikh"),
    ("Amna Bibi", "Muhammad Aslam"),
    ("Usman Ghani", "Akhtar Ali"),
    ("Khadija Tul Kubra", "Rizwan Qureshi"),
    ("Talha Mahmood", "Mahmood Ul Hassan"),
    ("Fatima Zahra", "Arshad Iqbal"),
    ("Ahmad Hassan", "Nasir Mehmood"),
    ("Sana Yousaf", "Muhammad Yousaf"),
    ("Ibrahim Khan", "Shahid Khan"),
    ("Aiman Saeed", "Saeed Anwar"),
    ("Moiz Ur Rehman", "Habib Ur Rehman"),
    ("Hira Nadeem", "Nadeem Sarwar"),
    ("Subhan Ali", "Asif Ali"),
    ("Mahnoor Butt", "Javed Iqbal Butt"),
    ("Rayyan Siddiq", "Siddiq Akbar"),
    ("Nimra Khalid", "Khalid Pervez"),
    ("Huzaifa Malik", "Malik Shabbir"),
    ("Maryam Jamil", "Jamil Akhtar"),
    ("Fahad Nawaz", "Nawazish Ali"),
    ("Alishba Waqas", "Waqas Ahmed"),
    ("Taimoor Zafar", "Zafar Iqbal"),
    ("Rida Batool", "Syed Mazhar Hussain"),
    ("Shayan Arif", "Arif Mehmood"),
    ("Mehwish Asghar", "Asghar Ali"),
    ("Salman Haider", "Haider Zaman"),
]


def _draw_cursive_signature(dest_path, seed: int, ink_rgb: tuple[int, int, int]) -> None:
    """Create a realistic transparent PNG cursive signature."""
    w, h = 420, 140
    img = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    rng = random.Random(seed)

    points: list[tuple[float, float]] = []
    x = 28.0
    base_y = 84.0
    for i in range(42):
        t = i / 41.0
        dx = 7.5 + rng.uniform(-1.2, 2.2)
        dy = math.sin(i * 0.85 + seed) * rng.uniform(12, 28) - (14 if i in (2, 11, 21) else 0)
        x = min(w - 24.0, x + dx)
        y = max(24.0, min(h - 24.0, base_y + dy - t * 8))
        points.append((x, y))

    for i in range(len(points) - 1):
        width = 3 if i % 4 else 4
        draw.line([points[i], points[i + 1]], fill=(*ink_rgb, 235), width=width)

    # Flourish underline
    draw.line([(42, 108), (365, 96)], fill=(*ink_rgb, 200), width=2)
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest_path, format="PNG")


def _draw_student_portrait(dest_path, idx: int) -> None:
    """Generate a clean, well-framed portrait silhouette card for demo realism."""
    palettes = [
        ((232, 238, 245), (30, 58, 95), (217, 179, 145), (45, 38, 34)),
        ((234, 242, 236), (20, 83, 45), (225, 188, 154), (35, 30, 28)),
        ((246, 240, 229), (120, 53, 15), (208, 165, 130), (28, 25, 23)),
        ((238, 237, 244), (55, 48, 107), (228, 194, 162), (40, 32, 30)),
    ]
    bg, uniform, skin, hair = palettes[idx % len(palettes)]
    w, h = 280, 340
    img = Image.new("RGB", (w, h), bg)
    draw = ImageDraw.Draw(img)

    # Shoulders / uniform blazer
    draw.ellipse([36, 195, 244, 410], fill=uniform)
    # White collar
    draw.polygon([(115, 205), (140, 250), (165, 205)], fill=(250, 250, 249))
    # Neck
    draw.rectangle([122, 162, 158, 212], fill=skin)
    # Hair back
    draw.ellipse([86, 56, 194, 165], fill=hair)
    # Face
    draw.ellipse([93, 74, 187, 176], fill=skin)
    # Eyes & subtle smile
    draw.ellipse([116, 118, 124, 125], fill=(30, 25, 22))
    draw.ellipse([156, 118, 164, 125], fill=(30, 25, 22))
    draw.arc([124, 136, 156, 155], start=15, end=165, fill=(140, 75, 65), width=2)

    dest_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(dest_path, format="JPEG", quality=88)


def ensure_sample_signatures(db: Session, school: SchoolProfile) -> None:
    teacher_file = SCHOOL_ASSETS_DIR / "sample_teacher_sig.png"
    principal_file = SCHOOL_ASSETS_DIR / "sample_principal_sig.png"
    if not teacher_file.exists():
        _draw_cursive_signature(teacher_file, seed=7, ink_rgb=(27, 25, 23))
    if not principal_file.exists():
        _draw_cursive_signature(principal_file, seed=19, ink_rgb=(30, 58, 95))

    changed = False
    if not school.teacher_sig_path:
        school.teacher_sig_path = "/storage/schools/sample_teacher_sig.png"
        changed = True
    if not school.principal_sig_path:
        school.principal_sig_path = "/storage/schools/sample_principal_sig.png"
        changed = True
    if not school.logo_path:
        school.logo_path = "/templates/sample-school-crest.png"
        changed = True
    if changed:
        db.commit()
        db.refresh(school)


def generate_sample_students_raw() -> list[dict[str, Any]]:
    """Build 40 deterministic sample students showcasing ties, long names, ABS, and missing photos."""
    rng = random.Random(20261217)
    students: list[dict[str, Any]] = []

    for idx, (name, father) in enumerate(SAMPLE_NAMES):
        roll = str(101 + idx)
        # Specific edge cases at fixed indices:
        # idx 0: Top student (~95%)
        # idx 1 & idx 2: Exact tie at same percentage (~86.0%)
        # idx 3: 46-char long student & father name
        # idx 7: Absent in Physics practical & Math ("A")
        # idx 14: Medical leave in Urdu ("M")
        # idx 36..39: Intentionally missing photos (36 matched, 4 missing)
        if idx == 0:
            marks = {
                "english": 94, "urdu": 92, "mathematics": 98, "islamiyat": 49,
                "pakistan_studies": 48,
                "physics": {"theory": 58, "practical": 15},
                "chemistry": {"theory": 56, "practical": 15},
                "computer_science": {"theory": 48, "practical": 24},
            }
            att = "179/180"
        elif idx in (1, 2):
            # Exact identical total 540 / 625 = 86.4% -> tie rank 2nd!
            marks = {
                "english": 86, "urdu": 84, "mathematics": 90, "islamiyat": 44,
                "pakistan_studies": 43,
                "physics": {"theory": 52, "practical": 14},
                "chemistry": {"theory": 50, "practical": 13},
                "computer_science": {"theory": 42, "practical": 22},
            }
            att = "175/180"
        elif idx == 7:
            marks = {
                "english": 71, "urdu": 74, "mathematics": "A", "islamiyat": 38,
                "pakistan_studies": 36,
                "physics": {"theory": 42, "practical": "A"},
                "chemistry": {"theory": 44, "practical": 12},
                "computer_science": {"theory": 36, "practical": 19},
            }
            att = "158/180"
        elif idx == 14:
            marks = {
                "english": 79, "urdu": "M", "mathematics": 81, "islamiyat": 41,
                "pakistan_studies": 40,
                "physics": {"theory": 48, "practical": 13},
                "chemistry": {"theory": 47, "practical": 12},
                "computer_science": {"theory": 40, "practical": 21},
            }
            att = "164/180"
        else:
            tier = rng.uniform(0.54, 0.91)
            marks = {
                "english": min(99, max(35, round(100 * tier + rng.randint(-6, 6)))),
                "urdu": min(98, max(36, round(100 * tier + rng.randint(-6, 6)))),
                "mathematics": min(100, max(30, round(100 * tier + rng.randint(-9, 8)))),
                "islamiyat": min(50, max(20, round(50 * tier + rng.randint(-3, 4)))),
                "pakistan_studies": min(50, max(20, round(50 * tier + rng.randint(-3, 4)))),
                "physics": {
                    "theory": min(60, max(20, round(60 * tier + rng.randint(-4, 4)))),
                    "practical": min(15, max(8, round(15 * tier + rng.randint(-1, 2)))),
                },
                "chemistry": {
                    "theory": min(60, max(20, round(60 * tier + rng.randint(-4, 4)))),
                    "practical": min(15, max(8, round(15 * tier + rng.randint(-1, 2)))),
                },
                "computer_science": {
                    "theory": min(50, max(18, round(50 * tier + rng.randint(-4, 4)))),
                    "practical": min(25, max(12, round(25 * tier + rng.randint(-2, 2)))),
                },
            }
            att = f"{rng.randint(155, 179)}/180"

        students.append(
            {
                "roll_no": roll,
                "student_name": name,
                "father_name": father,
                "attendance": att,
                "marks": marks,
                "remarks": "",
                "has_photo": idx < 36,
            }
        )

    return students


def create_sample_batch_in_db(db: Session) -> Batch:
    """Create and persist a full 40-student realistic batch ready to inspect and export."""
    school = seed_default_school(db)
    ensure_sample_signatures(db, school)
    grading_scale = json.loads(school.grading_scale_json)

    batch_id = f"demo-{uuid.uuid4().hex[:8]}"
    batch_photo_dir = PHOTO_ASSETS_DIR / batch_id
    batch_photo_dir.mkdir(parents=True, exist_ok=True)

    raw_students = generate_sample_students_raw()
    for idx, stu in enumerate(raw_students):
        if stu["has_photo"]:
            pfile = batch_photo_dir / f"{stu['roll_no']}.jpg"
            _draw_student_portrait(pfile, idx)
            stu["photo_path"] = f"/storage/photos/{batch_id}/{stu['roll_no']}.jpg"
        else:
            stu["photo_path"] = None

    computed = compute_batch_results(raw_students, SAMPLE_SUBJECTS, grading_scale)

    batch = Batch(
        id=batch_id,
        school_id=school.id,
        title="Annual Final Term 2026",
        class_name="Grade 9 - Iqbal Section",
        session_label="2026-27",
        template_id="laurel-academy",
        paper_size="A4",
        accent_hex="#1E3A5F",
        options_json=json.dumps(DEFAULT_BATCH_OPTIONS),
        subjects_json=json.dumps(SAMPLE_SUBJECTS),
    )
    db.add(batch)

    for stu in computed["students"]:
        remark = generate_auto_remark(
            stu["percentage"], stu["status"], stu["grade"], stu["student_name"], grading_scale
        )
        db.add(
            Student(
                id=uuid.uuid4().hex,
                batch_id=batch_id,
                roll_no=stu["roll_no"],
                student_name=stu["student_name"],
                father_name=stu["father_name"],
                attendance=stu["attendance"],
                photo_path=stu.get("photo_path"),
                photo_position_y=15,
                marks_json=json.dumps(stu["marks"]),
                total_obtained=stu["total_obtained"],
                total_max=stu["total_max"],
                percentage=stu["percentage"],
                grade=stu["grade"],
                position=stu["position"],
                status=stu["status"],
                remarks=remark,
            )
        )

    db.commit()
    db.refresh(batch)
    return batch
