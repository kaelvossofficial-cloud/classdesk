"""Jinja2 HTML renderer & Playwright Chromium single-page-locked PDF export engine."""

from __future__ import annotations

import base64
import csv
import io
import math
import mimetypes
import os
import re
import threading
import zipfile
from functools import lru_cache
from pathlib import Path
from typing import Any

from jinja2 import Environment, FileSystemLoader, select_autoescape
from playwright.sync_api import Browser, Playwright, sync_playwright
from pypdf import PdfReader, PdfWriter

from backend.db import DATA_DIR, EXPORTS_DIR, ROOT_DIR, SessionLocal, ExportJob
from backend.grading import format_ordinal

TEMPLATES_DIR = Path(__file__).resolve().parent / "templates"
PUBLIC_TEMPLATES_DIR = ROOT_DIR / "frontend" / "public" / "templates"
FONT_CACHE_DIR = ROOT_DIR / "frontend" / "node_modules"

TEMPLATE_CATALOG: list[dict[str, Any]] = [
    {
        "id": "laurel-academy",
        "name": "Laurel Academy",
        "audience": "Ceremonial Classic · Grades 6–12",
        "description": "Embossed royal navy and burnished gold laurel corner frame with classic academic serif headers.",
        "frame_file": "laurel-academy-frame.png",
        "default_accent": "#1E3A5F",
        "secondary": "#C4962C",
        "band_bg": "#F4F1EA",
        "palettes": [
            {"name": "Royal Navy", "hex": "#1E3A5F"},
            {"name": "Academic Emerald", "hex": "#14532D"},
            {"name": "Oxford Burgundy", "hex": "#6B1D2F"},
            {"name": "Warm Charcoal", "hex": "#292524"},
        ],
    },
    {
        "id": "storybook-doodles",
        "name": "Storybook Doodles",
        "audience": "Illustrated Primary · PG–Grade 5",
        "description": "Playful outer margin line-art doodles with golden yellow section bars and a pure white reading center.",
        "frame_file": "storybook-doodles-frame.png",
        "default_accent": "#F5B82E",
        "secondary": "#3B82F6",
        "band_bg": "#FEF7E0",
        "palettes": [
            {"name": "Sunlit Gold", "hex": "#F5B82E"},
            {"name": "Sky Cobalt", "hex": "#2563EB"},
            {"name": "Berry Coral", "hex": "#E11D48"},
            {"name": "Meadow Green", "hex": "#16A34A"},
        ],
    },
    {
        "id": "emerald-scholar",
        "name": "Emerald Scholar",
        "audience": "Heritage & Bilingual · All Grades",
        "description": "Deep forest emerald and champagne gold lattice frame paired with crisp Urdu bilingual headers.",
        "frame_file": "emerald-scholar-frame.png",
        "default_accent": "#14532D",
        "secondary": "#C4962C",
        "band_bg": "#F0F5F1",
        "palettes": [
            {"name": "Forest Emerald", "hex": "#14532D"},
            {"name": "Teal Heritage", "hex": "#115E59"},
            {"name": "Deep Navy", "hex": "#1E3A5F"},
            {"name": "Antique Umber", "hex": "#5C4033"},
        ],
    },
    {
        "id": "swiss-editorial",
        "name": "Swiss Editorial",
        "audience": "Minimal Modern · High School & College",
        "description": "Architectural header band, hairline dividers, and a high-clarity percentage hero block.",
        "frame_file": None,
        "strip_file": "swiss-editorial-accent.png",
        "default_accent": "#2C3539",
        "secondary": "#B48420",
        "band_bg": "#F4F2EE",
        "palettes": [
            {"name": "Slate Charcoal", "hex": "#2C3539"},
            {"name": "Academic Navy", "hex": "#1E3A5F"},
            {"name": "Deep Emerald", "hex": "#14532D"},
            {"name": "Espresso Ink", "hex": "#1B1917"},
        ],
    },
    {
        "id": "meadow-mint",
        "name": "Meadow Mint",
        "audience": "Playful Pastel · Montessori & KG",
        "description": "Gentle botanical sage and peach watercolor corners crafted for early-years progress reports.",
        "frame_file": "meadow-mint-frame.png",
        "default_accent": "#3E6B50",
        "secondary": "#D99B66",
        "band_bg": "#F3F7F4",
        "palettes": [
            {"name": "Soft Sage", "hex": "#3E6B50"},
            {"name": "Warm Terracotta", "hex": "#B45309"},
            {"name": "Muted Plum", "hex": "#6D4C6B"},
            {"name": "Ocean Slate", "hex": "#335C67"},
        ],
    },
    {
        "id": "ink-saver-press",
        "name": "Ink-Saver Press",
        "audience": "High-Contrast Photocopy · Bulk Print",
        "description": "Zero heavy fills and razor-sharp monochrome hairlines designed to cut toner usage by 80%.",
        "frame_file": None,
        "default_accent": "#1B1917",
        "secondary": "#57534E",
        "band_bg": "#FFFFFF",
        "palettes": [
            {"name": "Pure Charcoal", "hex": "#1B1917"},
            {"name": "Print Slate", "hex": "#334155"},
            {"name": "Dark Olive", "hex": "#14532D"},
            {"name": "Deep Navy", "hex": "#1E3A5F"},
        ],
    },
]

TEMPLATES_BY_ID = {t["id"]: t for t in TEMPLATE_CATALOG}

_jinja_env = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=select_autoescape(["html", "xml"]),
)


@lru_cache(maxsize=64)
def _file_to_data_uri(path_str: str) -> str:
    p = Path(path_str)
    if not p.exists() or not p.is_file():
        return ""
    mime, _ = mimetypes.guess_type(str(p))
    if not mime:
        mime = "application/octet-stream"
    b64 = base64.b64encode(p.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def resolve_asset_uri(rel_or_url: str | None) -> str:
    """Resolve `/templates/...` or `/storage/...` into offline-safe base64 data URIs."""
    if not rel_or_url:
        return ""
    val = rel_or_url.strip()
    if val.startswith("data:"):
        return val
    if val.startswith("/templates/"):
        p = PUBLIC_TEMPLATES_DIR / val.removeprefix("/templates/")
        return _file_to_data_uri(str(p))
    if val.startswith("/storage/"):
        p = DATA_DIR / "assets" / val.removeprefix("/storage/")
        return _file_to_data_uri(str(p))
    p = Path(val)
    if p.exists():
        return _file_to_data_uri(str(p))
    return ""


@lru_cache(maxsize=1)
def build_font_face_css() -> str:
    """Embed locally bundled @fontsource woff2 fonts for zero-network PDF rendering."""
    font_specs = [
        ("Newsreader", "@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2", "100 900"),
        ("Plus Jakarta Sans", "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2", "200 800"),
        ("Cinzel", "@fontsource-variable/cinzel/files/cinzel-latin-wght-normal.woff2", "400 800"),
        ("Playfair Display", "@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2", "400 800"),
        ("Noto Nastaliq Urdu", "@fontsource/noto-nastaliq-urdu/files/noto-nastaliq-urdu-arabic-400-normal.woff2", "400"),
        ("Noto Nastaliq Urdu", "@fontsource/noto-nastaliq-urdu/files/noto-nastaliq-urdu-arabic-700-normal.woff2", "700"),
    ]
    blocks: list[str] = []
    for family, rel_path, weight in font_specs:
        fp = FONT_CACHE_DIR / rel_path
        if fp.exists():
            uri = _file_to_data_uri(str(fp))
            blocks.append(
                f"@font-face {{ font-family: '{family}'; font-weight: {weight}; "
                f"font-style: normal; font-display: block; src: url('{uri}') format('woff2'); }}"
            )
    return "\n".join(blocks)


@lru_cache(maxsize=1)
def get_base_css() -> str:
    return (TEMPLATES_DIR / "_base_styles.css").read_text(encoding="utf-8")


def _initials(name: str) -> str:
    parts = [p for p in re.split(r"\s+", (name or "").strip()) if p]
    if not parts:
        return "ST"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def _density_class(subject_count: int, paper_size: str, force_ultra: bool = False) -> str:
    if force_ultra:
        return "density-ultra-compact"
    is_a5 = paper_size in ("A5", "A5_2UP")
    if is_a5:
        if subject_count >= 11:
            return "density-ultra-compact"
        if subject_count >= 8:
            return "density-compact"
        return "density-comfortable"
    if subject_count >= 13:
        return "density-ultra-compact"
    if subject_count >= 10:
        return "density-compact"
    if subject_count >= 8:
        return "density-standard"
    return "density-comfortable"


def _build_card_context(
    school: dict[str, Any],
    batch: dict[str, Any],
    student: dict[str, Any],
    benchmarks: dict[str, Any],
    grading_scale: list[dict[str, Any]],
    override_template_id: str | None = None,
    override_paper_size: str | None = None,
    override_accent_hex: str | None = None,
    override_options: dict[str, Any] | None = None,
    force_ultra_compact: bool = False,
) -> dict[str, Any]:
    template_id = override_template_id or batch.get("template_id") or "laurel-academy"
    tpl_meta = TEMPLATES_BY_ID.get(template_id, TEMPLATE_CATALOG[0])
    paper_size = override_paper_size or batch.get("paper_size") or "A4"
    accent_hex = override_accent_hex or batch.get("accent_hex") or tpl_meta["default_accent"]
    options = {**(batch.get("options") or {}), **(override_options or {})}

    typography = options.get("typography", "classic")
    typography_class = {
        "classic": "font-classic",
        "modern": "font-modern",
        "friendly": "font-friendly",
    }.get(typography, "font-classic")

    ink_saver = bool(options.get("ink_saver")) or template_id == "ink-saver-press"
    ink_saver_class = "ink-saver-active" if ink_saver else ""

    frame_file = tpl_meta.get("frame_file")
    frame_data_uri = resolve_asset_uri(f"/templates/{frame_file}") if frame_file else ""
    strip_file = tpl_meta.get("strip_file")
    swiss_strip_uri = resolve_asset_uri(f"/templates/{strip_file}") if strip_file else ""

    subjects = batch.get("subjects") or []
    has_any_practical = any(bool(s.get("has_practical")) for s in subjects)
    subj_high_raw = benchmarks.get("subject_highest") or {}
    subj_high_fmt = {
        k: (str(int(v)) if float(v).is_integer() else str(v)) if v else "—"
        for k, v in subj_high_raw.items()
    }

    size_class = "size-a5" if paper_size in ("A5", "A5_2UP") else "size-a4"
    frame_class = "has-frame" if frame_data_uri else "no-frame"
    table_head_fg = "#1B1917" if template_id == "storybook-doodles" else "#FFFFFF"

    return {
        "school": school,
        "batch": batch,
        "student": student,
        "options": options,
        "grading_scale": grading_scale,
        "benchmarks": benchmarks,
        "subject_highest": subj_high_fmt,
        "has_any_practical": has_any_practical,
        "student_initials": _initials(student.get("student_name", "")),
        "student_position_label": format_ordinal(student.get("position")),
        "frame_data_uri": frame_data_uri,
        "swiss_strip_uri": swiss_strip_uri,
        "school_logo_uri": resolve_asset_uri(school.get("logo_path")),
        "student_photo_uri": resolve_asset_uri(student.get("photo_path")),
        "teacher_sig_uri": resolve_asset_uri(school.get("teacher_sig_path")),
        "principal_sig_uri": resolve_asset_uri(school.get("principal_sig_path")),
        "template_id": template_id,
        "template_class": f"tpl-{template_id}",
        "size_class": size_class,
        "frame_class": frame_class,
        "typography_class": typography_class,
        "density_class": _density_class(len(subjects), paper_size, force_ultra=force_ultra_compact),
        "ink_saver_class": ink_saver_class,
        "accent_hex": accent_hex,
        "secondary_hex": tpl_meta["secondary"],
        "band_bg": tpl_meta["band_bg"],
        "table_head_bg": accent_hex,
        "table_head_fg": table_head_fg,
        "is_2up_slot": False,
        "page_size_css": "148mm 210mm" if paper_size == "A5" else "210mm 297mm",
        "font_face_css": build_font_face_css(),
        "base_css": get_base_css(),
    }


def render_student_card_html(
    school: dict[str, Any],
    batch: dict[str, Any],
    student: dict[str, Any],
    benchmarks: dict[str, Any],
    grading_scale: list[dict[str, Any]],
    override_template_id: str | None = None,
    override_paper_size: str | None = None,
    override_accent_hex: str | None = None,
    override_options: dict[str, Any] | None = None,
    force_ultra_compact: bool = False,
) -> str:
    ctx = _build_card_context(
        school=school,
        batch=batch,
        student=student,
        benchmarks=benchmarks,
        grading_scale=grading_scale,
        override_template_id=override_template_id,
        override_paper_size=override_paper_size,
        override_accent_hex=override_accent_hex,
        override_options=override_options,
        force_ultra_compact=force_ultra_compact,
    )
    tpl = _jinja_env.get_template("card_page.html")
    return tpl.render(**ctx)


def render_batch_cards_html(
    school: dict[str, Any],
    batch: dict[str, Any],
    students: list[dict[str, Any]],
    benchmarks: dict[str, Any],
    grading_scale: list[dict[str, Any]],
    force_ultra_compact: bool = False,
) -> str:
    paper_size = batch.get("paper_size") or "A4"
    effective_size = "A5" if paper_size == "A5_2UP" else paper_size
    template_id = batch.get("template_id") or "laurel-academy"
    tpl_meta = TEMPLATES_BY_ID.get(template_id, TEMPLATE_CATALOG[0])
    frame_file = tpl_meta.get("frame_file")
    frame_data_uri = resolve_asset_uri(f"/templates/{frame_file}") if frame_file else ""

    cards = [
        _build_card_context(
            school=school,
            batch=batch,
            student=stu,
            benchmarks=benchmarks,
            grading_scale=grading_scale,
            override_paper_size=effective_size,
            force_ultra_compact=force_ultra_compact,
        )
        for stu in students
    ]
    tpl = _jinja_env.get_template("batch_cards.html")
    return tpl.render(
        batch=batch,
        cards=cards,
        frame_data_uri=frame_data_uri,
        page_size_css="148mm 210mm" if effective_size == "A5" else "210mm 297mm",
        font_face_css=build_font_face_css(),
        base_css=get_base_css(),
    )


def render_2up_sheet_html(
    school: dict[str, Any],
    batch: dict[str, Any],
    students: list[dict[str, Any]],
    benchmarks: dict[str, Any],
    grading_scale: list[dict[str, Any]],
    force_ultra_compact: bool = False,
) -> str:
    contexts = [
        _build_card_context(
            school=school,
            batch=batch,
            student=stu,
            benchmarks=benchmarks,
            grading_scale=grading_scale,
            override_paper_size="A5_2UP",
            force_ultra_compact=force_ultra_compact,
        )
        for stu in students
    ]
    pairs: list[list[dict[str, Any] | None]] = []
    for i in range(0, len(contexts), 2):
        left = contexts[i]
        right = contexts[i + 1] if i + 1 < len(contexts) else None
        pairs.append([left, right])

    tpl = _jinja_env.get_template("sheet_2up.html")
    return tpl.render(
        pairs=pairs,
        font_face_css=build_font_face_css(),
        base_css=get_base_css(),
    )


class _PdfEngine:
    """Thread-safe Chromium Playwright PDF compiler."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._playwright: Playwright | None = None
        self._browser: Browser | None = None

    def _ensure_browser(self) -> Browser:
        if self._browser is None or not self._browser.is_connected():
            if self._playwright is None:
                self._playwright = sync_playwright().start()
            chrome_path = "/usr/bin/google-chrome"
            launch_kwargs: dict[str, Any] = {
                "args": ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"]
            }
            if os.path.exists(chrome_path):
                launch_kwargs["executable_path"] = chrome_path
            self._browser = self._playwright.chromium.launch(**launch_kwargs)
        return self._browser

    def compile_html_to_pdf(self, html: str, paper_size: str = "A4") -> bytes:
        width, height = {
            "A4": ("210mm", "297mm"),
            "A5": ("148mm", "210mm"),
            "A5_2UP": ("297mm", "210mm"),
        }.get(paper_size, ("210mm", "297mm"))

        with self._lock:
            browser = self._ensure_browser()
            page = browser.new_page()
            try:
                page.set_content(html, wait_until="load")
                pdf_bytes = page.pdf(
                    width=width,
                    height=height,
                    print_background=True,
                    prefer_css_page_size=True,
                    margin={"top": "0mm", "right": "0mm", "bottom": "0mm", "left": "0mm"},
                )
                return pdf_bytes
            finally:
                page.close()


pdf_engine = _PdfEngine()


def render_single_student_pdf_bytes(
    school: dict[str, Any],
    batch: dict[str, Any],
    student: dict[str, Any],
    benchmarks: dict[str, Any],
    grading_scale: list[dict[str, Any]],
) -> bytes:
    """Compile one student card to PDF and enforce strict 1-page output."""
    paper_size = batch.get("paper_size") or "A4"
    effective_size = "A5" if paper_size == "A5_2UP" else paper_size

    html = render_student_card_html(school, batch, student, benchmarks, grading_scale)
    pdf_bytes = pdf_engine.compile_html_to_pdf(html, paper_size=effective_size)
    page_count = len(PdfReader(io.BytesIO(pdf_bytes)).pages)
    if page_count != 1:
        html_compact = render_student_card_html(
            school, batch, student, benchmarks, grading_scale, force_ultra_compact=True
        )
        pdf_bytes = pdf_engine.compile_html_to_pdf(html_compact, paper_size=effective_size)
        page_count = len(PdfReader(io.BytesIO(pdf_bytes)).pages)
        if page_count != 1:
            raise RuntimeError(
                f"Single-page lock violated for roll {student.get('roll_no')}: rendered {page_count} pages"
            )
    return pdf_bytes


def _compile_batch_pages_fast(
    school: dict[str, Any],
    batch: dict[str, Any],
    students: list[dict[str, Any]],
    benchmarks: dict[str, Any],
    grading_scale: list[dict[str, Any]],
    job_id: str,
) -> list[bytes]:
    """Render all student cards in 1 Chromium pass and split/verify 1 page per student."""
    paper_size = batch.get("paper_size") or "A4"
    effective_size = "A5" if paper_size == "A5_2UP" else paper_size
    total = len(students)

    _update_job_progress(job_id, max(1, total // 4), total)
    html = render_batch_cards_html(school, batch, students, benchmarks, grading_scale)
    pdf_bytes = pdf_engine.compile_html_to_pdf(html, paper_size=effective_size)
    reader = PdfReader(io.BytesIO(pdf_bytes))

    if len(reader.pages) != total:
        # Retry once in ultra-compact density before falling back per-student
        html_compact = render_batch_cards_html(
            school, batch, students, benchmarks, grading_scale, force_ultra_compact=True
        )
        pdf_bytes = pdf_engine.compile_html_to_pdf(html_compact, paper_size=effective_size)
        reader = PdfReader(io.BytesIO(pdf_bytes))

    if len(reader.pages) == total:
        per_student_pdfs: list[bytes] = []
        for idx, page in enumerate(reader.pages, start=1):
            w = PdfWriter()
            w.add_page(page)
            buf = io.BytesIO()
            w.write(buf)
            per_student_pdfs.append(buf.getvalue())
            if idx % 5 == 0 or idx == total:
                _update_job_progress(job_id, idx, total)
        return per_student_pdfs

    # Guaranteed fallback: compile individually so any single overflowing card gets compact retry
    per_student_pdfs = []
    for idx, stu in enumerate(students, start=1):
        per_student_pdfs.append(render_single_student_pdf_bytes(school, batch, stu, benchmarks, grading_scale))
        _update_job_progress(job_id, idx, total)
    return per_student_pdfs


def build_summary_csv_bytes(
    students: list[dict[str, Any]],
    subjects: list[dict[str, Any]],
) -> bytes:
    """Build ranked merit CSV (UTF-8-SIG for Excel compatibility)."""
    buf = io.StringIO()
    writer = csv.writer(buf)

    headers = ["Rank", "Roll No", "Student Name", "Father Name", "Attendance"]
    for s in subjects:
        headers.append(f"{s['label']} ({s['max_marks']})")
    headers.extend(["Total Obtained", "Total Max", "Percentage", "Grade", "Status", "Remarks"])
    writer.writerow(headers)

    ordered = sorted(
        students,
        key=lambda x: (
            x["position"] if x.get("position") is not None else 999999,
            -(x.get("percentage") or 0),
            str(x.get("roll_no", "")),
        ),
    )

    for stu in ordered:
        res_map = {r["key"]: r for r in stu.get("subject_results", [])}
        row = [
            format_ordinal(stu.get("position")),
            stu.get("roll_no", ""),
            stu.get("student_name", ""),
            stu.get("father_name", "") or "",
            stu.get("attendance", "") or "",
        ]
        for s in subjects:
            r = res_map.get(s["key"], {})
            row.append(r.get("display_obtained", "—"))
        row.extend(
            [
                stu.get("total_obtained", 0),
                stu.get("total_max", 0),
                f"{stu.get('percentage', 0):.1f}%",
                stu.get("grade", ""),
                stu.get("status", ""),
                stu.get("remarks", "") or "",
            ]
        )
        writer.writerow(row)

    return buf.getvalue().encode("utf-8-sig")


def _safe_filename(val: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", str(val).strip())
    return cleaned.strip("_") or "student"


def execute_export_job(
    job_id: str,
    school: dict[str, Any],
    batch: dict[str, Any],
    students: list[dict[str, Any]],
    benchmarks: dict[str, Any],
    grading_scale: list[dict[str, Any]],
    export_type: str,
    single_student_id: str | None = None,
) -> Path:
    """Run export generation and update SQLite job progress."""
    with SessionLocal() as db:
        job = db.get(ExportJob, job_id)
        if job:
            job.status = "RUNNING"
            job.progress_total = 1 if export_type in ("CSV", "SINGLE_PDF") else len(students)
            job.progress_current = 0
            db.commit()

    try:
        EXPORTS_DIR.mkdir(parents=True, exist_ok=True)
        class_slug = _safe_filename(batch.get("class_name", "Class"))
        term_slug = _safe_filename(batch.get("title", "Term"))
        paper_size = batch.get("paper_size") or "A4"

        if export_type == "CSV":
            out_path = EXPORTS_DIR / f"{job_id}_summary_sheet.csv"
            csv_bytes = build_summary_csv_bytes(students, batch.get("subjects") or [])
            out_path.write_bytes(csv_bytes)
            _update_job_progress(job_id, 1, 1, status="DONE", output_path=str(out_path))
            return out_path

        if export_type == "SINGLE_PDF":
            target = next((s for s in students if s["id"] == single_student_id), None)
            if not target:
                raise ValueError("Target student not found for single PDF export.")
            pdf_bytes = render_single_student_pdf_bytes(school, batch, target, benchmarks, grading_scale)
            fname = f"{_safe_filename(target['roll_no'])}_{_safe_filename(target['student_name'])}.pdf"
            out_path = EXPORTS_DIR / f"{job_id}_{fname}"
            out_path.write_bytes(pdf_bytes)
            _update_job_progress(job_id, 1, 1, status="DONE", output_path=str(out_path))
            return out_path

        if export_type == "COMBINED_PDF" and paper_size == "A5_2UP":
            html = render_2up_sheet_html(school, batch, students, benchmarks, grading_scale)
            pdf_bytes = pdf_engine.compile_html_to_pdf(html, paper_size="A5_2UP")
            expected_pages = math.ceil(len(students) / 2)
            actual_pages = len(PdfReader(io.BytesIO(pdf_bytes)).pages)
            if actual_pages != expected_pages:
                html = render_2up_sheet_html(
                    school, batch, students, benchmarks, grading_scale, force_ultra_compact=True
                )
                pdf_bytes = pdf_engine.compile_html_to_pdf(html, paper_size="A5_2UP")
            out_path = EXPORTS_DIR / f"{job_id}_PRINT_ALL_A5_2UP.pdf"
            out_path.write_bytes(pdf_bytes)
            _update_job_progress(job_id, len(students), len(students), status="DONE", output_path=str(out_path))
            return out_path

        if export_type == "COMBINED_PDF":
            per_student_pdfs = _compile_batch_pages_fast(
                school, batch, students, benchmarks, grading_scale, job_id
            )
            writer = PdfWriter()
            for spdf in per_student_pdfs:
                writer.add_page(PdfReader(io.BytesIO(spdf)).pages[0])
            out_path = EXPORTS_DIR / f"{job_id}_PRINT_ALL_{paper_size}.pdf"
            with out_path.open("wb") as f:
                writer.write(f)
            _update_job_progress(job_id, len(students), len(students), status="DONE", output_path=str(out_path))
            return out_path

        if export_type == "INDIVIDUAL_ZIP":
            per_student_pdfs = _compile_batch_pages_fast(
                school, batch, students, benchmarks, grading_scale, job_id
            )
            zip_name = f"ClassDesk_{class_slug}_{term_slug}_Individual_{paper_size}.zip"
            out_path = EXPORTS_DIR / f"{job_id}_{zip_name}"
            with zipfile.ZipFile(out_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
                for stu, stu_pdf in zip(students, per_student_pdfs):
                    entry_name = f"{_safe_filename(stu['roll_no'])}_{_safe_filename(stu['student_name'])}.pdf"
                    zf.writestr(entry_name, stu_pdf)
                zf.writestr("summary_sheet.csv", build_summary_csv_bytes(students, batch.get("subjects") or []))
            _update_job_progress(job_id, len(students), len(students), status="DONE", output_path=str(out_path))
            return out_path

        raise ValueError(f"Unsupported export type: {export_type}")

    except Exception as exc:
        with SessionLocal() as db:
            job = db.get(ExportJob, job_id)
            if job:
                job.status = "FAILED"
                job.error_message = str(exc)
                db.commit()
        raise


def _update_job_progress(
    job_id: str,
    current: int,
    total: int,
    status: str | None = None,
    output_path: str | None = None,
) -> None:
    with SessionLocal() as db:
        job = db.get(ExportJob, job_id)
        if job:
            job.progress_current = current
            job.progress_total = total
            if status:
                job.status = status
            if output_path:
                job.output_path = output_path
            db.commit()
