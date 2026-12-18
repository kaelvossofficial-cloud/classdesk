"""SQLite database models, presets, and initialization for ClassDesk."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker

ROOT_DIR = Path(__file__).resolve().parent.parent


def get_data_dir() -> Path:
    raw = os.environ.get("CLASSDESK_DATA_DIR", str(ROOT_DIR / "data"))
    p = Path(raw)
    if not p.is_absolute():
        p = ROOT_DIR / p
    return p


DATA_DIR = get_data_dir()
ASSETS_DIR = DATA_DIR / "assets"
SCHOOL_ASSETS_DIR = ASSETS_DIR / "schools"
PHOTO_ASSETS_DIR = ASSETS_DIR / "photos"
EXPORTS_DIR = DATA_DIR / "exports"
SAMPLES_DIR = DATA_DIR / "samples"

for _d in (DATA_DIR, SCHOOL_ASSETS_DIR, PHOTO_ASSETS_DIR, EXPORTS_DIR, SAMPLES_DIR):
    _d.mkdir(parents=True, exist_ok=True)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


GRADING_PRESETS: dict[str, dict[str, Any]] = {
    "punjab": {
        "id": "punjab",
        "name": "Punjab / BISE Standard",
        "description": "Standard Pakistani matric & secondary board scale (A+ >= 90%, pass >= 33%).",
        "scale": [
            {"grade": "A+", "min": 90, "gpa": 4.0, "remark": "Outstanding academic distinction! Keep shining."},
            {"grade": "A", "min": 80, "gpa": 3.7, "remark": "Excellent performance and steady dedication."},
            {"grade": "B+", "min": 70, "gpa": 3.3, "remark": "Very good effort with strong potential ahead."},
            {"grade": "B", "min": 60, "gpa": 2.8, "remark": "Good progress; focus on consistent revision."},
            {"grade": "C", "min": 50, "gpa": 2.3, "remark": "Satisfactory work; extra practice will lift scores."},
            {"grade": "D", "min": 40, "gpa": 1.7, "remark": "Passed with room to grow; closer study advised."},
            {"grade": "E", "min": 33, "gpa": 1.0, "remark": "Borderline pass; needs daily guided practice."},
            {"grade": "F", "min": 0, "gpa": 0.0, "remark": "Needs focused attention and parent-teacher review."},
        ],
    },
    "federal": {
        "id": "federal",
        "name": "Federal / FBISE Grade Scale",
        "description": "Federal Board / modern private academy scale (A+ >= 90%, A >= 80%, pass >= 40%).",
        "scale": [
            {"grade": "A+", "min": 90, "gpa": 4.0, "remark": "Exceptional command across all subjects."},
            {"grade": "A", "min": 80, "gpa": 3.6, "remark": "Commendable achievement and disciplined study."},
            {"grade": "B", "min": 70, "gpa": 3.0, "remark": "Solid understanding; aim higher next term."},
            {"grade": "C", "min": 60, "gpa": 2.5, "remark": "Fair effort; strengthen weaker topics early."},
            {"grade": "D", "min": 50, "gpa": 2.0, "remark": "Developing steady habits; keep practicing."},
            {"grade": "E", "min": 40, "gpa": 1.5, "remark": "Minimum pass achieved; regular support needed."},
            {"grade": "F", "min": 0, "gpa": 0.0, "remark": "Below pass threshold; remedial plan recommended."},
        ],
    },
    "cambridge": {
        "id": "cambridge",
        "name": "Cambridge / O-Level Tiers",
        "description": "Cambridge-aligned alphabetical grade tiers (A* >= 90%, A >= 80%, pass >= 45%).",
        "scale": [
            {"grade": "A*", "min": 90, "gpa": 4.0, "remark": "Distinction-level mastery and analytical clarity."},
            {"grade": "A", "min": 80, "gpa": 3.7, "remark": "Strong conceptual grasp and neat presentation."},
            {"grade": "B", "min": 70, "gpa": 3.2, "remark": "Capable performance; polish exam technique."},
            {"grade": "C", "min": 60, "gpa": 2.6, "remark": "Creditable work; practice past-paper timing."},
            {"grade": "D", "min": 50, "gpa": 2.0, "remark": "Pass standard met; build depth in core concepts."},
            {"grade": "E", "min": 45, "gpa": 1.5, "remark": "Marginal pass; guided revision strongly advised."},
            {"grade": "U", "min": 0, "gpa": 0.0, "remark": "Ungraded; requires immediate academic intervention."},
        ],
    },
}


class Base(DeclarativeBase):
    pass


class SchoolProfile(Base):
    __tablename__ = "school_profiles"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    tagline: Mapped[str | None] = mapped_column(String(240), nullable=True)
    urdu_title: Mapped[str | None] = mapped_column(String(240), nullable=True)
    address: Mapped[str | None] = mapped_column(String(300), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(80), nullable=True)
    logo_path: Mapped[str | None] = mapped_column(String(300), nullable=True)
    teacher_sig_path: Mapped[str | None] = mapped_column(String(300), nullable=True)
    principal_sig_path: Mapped[str | None] = mapped_column(String(300), nullable=True)
    grading_scale_json: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)


class Batch(Base):
    __tablename__ = "batches"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    school_id: Mapped[str] = mapped_column(String(64), ForeignKey("school_profiles.id"), default="default")
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    class_name: Mapped[str] = mapped_column(String(120), nullable=False)
    session_label: Mapped[str | None] = mapped_column(String(80), nullable=True)
    template_id: Mapped[str] = mapped_column(String(64), default="laurel-academy")
    paper_size: Mapped[str] = mapped_column(String(24), default="A4")
    accent_hex: Mapped[str] = mapped_column(String(16), default="#1E3A5F")
    options_json: Mapped[str] = mapped_column(Text, nullable=False)
    subjects_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    students: Mapped[list["Student"]] = relationship(
        "Student", back_populates="batch", cascade="all, delete-orphan", order_by="Student.roll_no"
    )
    exports: Mapped[list["ExportJob"]] = relationship(
        "ExportJob", back_populates="batch", cascade="all, delete-orphan"
    )


class Student(Base):
    __tablename__ = "students"
    __table_args__ = (UniqueConstraint("batch_id", "roll_no", name="uq_batch_roll"),)

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    batch_id: Mapped[str] = mapped_column(String(64), ForeignKey("batches.id", ondelete="CASCADE"), nullable=False)
    roll_no: Mapped[str] = mapped_column(String(48), nullable=False)
    student_name: Mapped[str] = mapped_column(String(180), nullable=False)
    father_name: Mapped[str | None] = mapped_column(String(180), nullable=True)
    attendance: Mapped[str | None] = mapped_column(String(40), nullable=True)
    photo_path: Mapped[str | None] = mapped_column(String(300), nullable=True)
    photo_position_y: Mapped[int] = mapped_column(Integer, default=15)
    marks_json: Mapped[str] = mapped_column(Text, nullable=False)
    total_obtained: Mapped[float | None] = mapped_column(Float, nullable=True)
    total_max: Mapped[float | None] = mapped_column(Float, nullable=True)
    percentage: Mapped[float | None] = mapped_column(Float, nullable=True)
    grade: Mapped[str | None] = mapped_column(String(16), nullable=True)
    position: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[str | None] = mapped_column(String(24), nullable=True)
    remarks: Mapped[str | None] = mapped_column(Text, nullable=True)

    batch: Mapped["Batch"] = relationship("Batch", back_populates="students")


class ExportJob(Base):
    __tablename__ = "export_jobs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    batch_id: Mapped[str] = mapped_column(String(64), ForeignKey("batches.id", ondelete="CASCADE"), nullable=False)
    export_type: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="PENDING")
    progress_current: Mapped[int] = mapped_column(Integer, default=0)
    progress_total: Mapped[int] = mapped_column(Integer, default=0)
    output_path: Mapped[str | None] = mapped_column(String(400), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    batch: Mapped["Batch"] = relationship("Batch", back_populates="exports")


def create_db_engine(db_path: Path | None = None):
    target = db_path or (DATA_DIR / "classdesk.db")
    target.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        f"sqlite:///{target}",
        connect_args={"check_same_thread": False},
        future=True,
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.close()

    return engine


engine = create_db_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


DEFAULT_BATCH_OPTIONS: dict[str, Any] = {
    "typography": "classic",
    "show_photo": True,
    "show_rank": True,
    "show_grading_key": True,
    "show_attendance": True,
    "show_remarks": True,
    "show_urdu_header": True,
    "show_signatures": True,
    "ink_saver": False,
}


def seed_default_school(db: Session) -> SchoolProfile:
    profile = db.get(SchoolProfile, "default")
    if profile is None:
        profile = SchoolProfile(
            id="default",
            name="Bright Future Grammar School",
            tagline="Excellence in Character & Scholarship",
            urdu_title="برائٹ فیوچر گرامر اسکول — تعلیمی نتیجہ کارڈ",
            address="Circular Road, Model Town, Kasur",
            phone="+92 49 2764510",
            logo_path="/templates/sample-school-crest.png",
            teacher_sig_path=None,
            principal_sig_path=None,
            grading_scale_json=json.dumps(GRADING_PRESETS["punjab"]["scale"]),
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_default_school(db)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
