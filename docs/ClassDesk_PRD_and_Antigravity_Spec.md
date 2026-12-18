# ClassDesk — Market Research, Product Requirements Document (PRD) & Antigravity Build Spec

**Document Version:** 1.0 (V1 Launch Spec)  
**Date:** December 17, 2026  
**Target Builder:** Google Antigravity (Autonomous Coding Agent)  
**Primary Market:** Private Schools, Academies & Tuition Centers (Pakistan / South Asia launch; globally adaptable)  
**Core Promise:** Upload a messy marks spreadsheet and student photos → pick a genuinely beautiful, print-shop-grade result card template → edit any student or school detail inline → export print-ready A4 or A5/Half-A4 PDFs in one ZIP in under 3 minutes.

---

## 1. Market Research & Real Client Preferences (Grounded Findings)

Before locking features, we benchmarked active Pakistani school report card platforms (**KiddieCove**, **EduVision360**, **Learnova**) and the most-used global report card design libraries (**Canva**, **Visme**).

### 1.1 Competitive Landscape & Pricing Benchmarks

| Competitor | What Schools Pay | What Schools Actually Praise | Gap / Opportunity for ClassDesk |
| :--- | :--- | :--- | :--- |
| **KiddieCove** (PK) | Starts at **PKR 3,000/mo** (report cards included) | Bulk spreadsheet upload, auto grade/rank, customizable templates, direct WhatsApp/SMS PDF sharing | Full ERP bloat—many small schools just want fast, gorgeous result cards & vouchers without migrating their whole school. |
| **EduVision360** (PK) | Tiered school ERP license | Spreadsheet-style marks entry (`A` for absent), **ties share same position**, uploaded teacher/principal signatures, award/merit lists, optional theory+practical splits, publishing locks marks | Utilitarian, software-looking PDF printouts that lack warmth, illustrated primary templates, or modern editorial craft. |
| **Learnova** (PK) | Subscription school platform | Ends the "weekend marathon" of handwritten cards, permanent digital archive for re-issuing lost cards, term-over-term comparison trend | Heavy onboarding and login setup; slow for a principal/clerk who just needs Friday's term cards printed *today*. |
| **Canva / Visme** | Freemium / paid design seats | Parents & principals *love* illustrated preschool borders, clean navy/gold high-school layouts, balanced spacing, and joyful visual hierarchy | **Zero batch automation from Excel**—teachers manually duplicate slides 40 times and copy-paste marks by hand, causing math errors. |

### 1.2 What Schools, Principals & Parents Actually Want
1. **Zero Math Errors & Instant Tie Handling:** Automatic totals, percentage, letter grade, Pass/Fail status, and class position where **tied students share the exact same rank** (no manual calculator mistakes).
2. **Handles Real-World Messy Marks:** Typing `A` / `Abs` for absent students, `M` / `Leave` for medical leave, elective subjects (students not penalized for subjects they don't take), and optional **Theory + Practical** split columns for Grades 9–12.
3. **Real Signatures & Official Feel:** Uploaded transparent PNG signatures for **Class Teacher** and **Principal**, plus a blank line for **Parent/Guardian Signature**, school crest/logo, campus address, phone, and optional **Urdu / bilingual subtitle** (`Noto Nastaliq Urdu`).
4. **Age-Appropriate Beautiful Templates (NOT "Coded HTML Tables"):**
   - **Pre-School & Primary (PG–Grade 5):** Warm white printable center, joyful hand-drawn border illustrations (pencils, stars, books, laurel doodles), rounded student portrait, bright but ink-safe header accents (golden yellow, soft sage, sky blue).
   - **Middle & High School (Grades 6–12):** Ceremonial academic serif titles, deep navy/emerald/burgundy accents, crisp hairline tables, balanced badge summary strips, **Ink-Saver Monochrome / Dual-Tone** option for local print shops.
5. **Fast Duplicate / Edit Fix:** If a parent catches a typo in a student's name, photo, or mark after previewing, the clerk clicks **one row**, fixes it inline, and re-exports just that single card (or the whole ZIP) in 2 seconds.
6. **Exact Delivery Formats Local Print Shops Use:**
   - **Combined A4 PDF** (`PRINT_ALL_A4.pdf`) — 1 full-page card per student (or optional 2-up A5 on A4).
   - **Individual Half-A4 / A5 PDFs in a ZIP** (`101_Ali_Raza.pdf`, etc.) — perfect for WhatsApp delivery to parents + local printing.
   - **Merit / Award Summary Sheet** (`class_summary.csv` & printable award sheet) for the notice board and principal review.

### 1.3 Anti-Slop Design Thesis
Schools run on **paper, trust, clarity, and tradition**—not dark neon dashboards. ClassDesk must feel like a calm, sunlit **editorial print studio** designed by a real product designer:
- **Zero purple/cyan neon gradients**, zero glowing orbs, zero `rounded-full` eyebrow pills above H2s, zero box-inside-box clutter.
- **Tactile paper workspace:** Warm off-white background (`#FAF8F5`), pure white print-canvas cards (`#FFFFFF`), deep warm ink text (`#1B1917`), hairline `1px` borders (`#E4DFD7`), and one disciplined academic accent: **Deep Forest / Emerald (`#14532D`)** or **Academic Navy (`#1E3A5F`)** with subtle **Burnished Gold (`#C4962C`)** highlights for top ranks and active highlights.

---

## 2. Executive Summary & Success Metrics

- **Product Name:** ClassDesk
- **One-Line Pitch:** Turn any class Excel/CSV sheet and photo folder into designer-crafted, print-ready student result cards in under 3 minutes.
- **Primary User:** Private school clerks, class teachers, exam controllers, and school principals (typically on Windows laptops with 4GB–8GB RAM, mid-tier screens `1280×720`–`1440×900`, sometimes patchy internet).
- **V1 Monetization Model (Validated Against Market):**
  - Free Trial: 1 full class preview (up to 40 students, subtle draft watermark on exports).
  - Founding School Plan: **PKR 3,000/mo** (or **\$12/mo** global) — unlimited classes, all 6 templates, watermark-free exports, saved school branding.
  - Per-Term Pass (Low-friction entry): **PKR 4,500 / term** for schools that only print 2–3 times a year.
- **V1 Success Metrics:**
  - Time to First Result Card Preview: **≤ 3 minutes** from opening the app with a raw sheet.
  - Export Reliability: **100% single-page lock** (0 students accidentally spilling onto page 2).
  - Pilot Conversion: **2+ paying local schools** in Kasur/Punjab from the first 5 live sample demos.

---

## 3. User Personas & Guided 5-Step Journey

### Primary Persona: "Sir Tariq" — Exam Controller / School Clerk
- **Context:** Manages 150–600 students across PG to Grade 10. Already keeps marks in messy Excel files with inconsistent headers (`Std Name`, `Eng`, `Urdu`, `T.Marks`, `Ob`).
- **Fear:** Embarrassing calculation mistakes in front of parents, heads cropped off student photos, ugly Excel-looking printouts that make the school look cheap.
- **Device:** Office Windows laptop, basic printer or sends a `.zip` / PDF on USB/WhatsApp to a local photocopy shop.

### End-to-End 5-Step Studio Flow (Zero Learning Curve)
Every screen lives inside a calm **5-step horizontal stepper** (always visible, clickable to jump back, auto-saved locally):

1. **Step 1 — School Info & Branding:** Enter School Name, Campus/Tagline, Address, Phone, Exam Title, Session, Optional Urdu Title, Upload School Logo (PNG/SVG/JPG), Upload Class Teacher & Principal Signatures (with clean background preview), and configure the Grading Scale (e.g., `A+ ≥ 90%`, `A ≥ 80%`... editable table with 1-click Punjab/Federal/Cambridge presets).
2. **Step 2 — Upload Sheet (+ Best Format Guide):** Drag-drop `.xlsx` or `.csv`. Right beside the dropzone sits a crystal-clear **"Best Sheet Format Guide"** showing:
   - Exact example mini-table (with green checkmarks for recommended headers).
   - **1-click Download Starter Templates:** `Standard_Marks.xlsx`, `Primary_Simple.xlsx`, and `Theory_Practical_Split.xlsx`.
   - **Smart Format Inspector:** Automatically detects headers, lets the user visually map any weird column (`"S.Name"` → `Student Name`, `"Eng"` → Subject `English`, max marks editable inline), detects `A`/`Abs`/`M` absent markers, and flags missing marks or duplicate Roll Numbers *before* proceeding.
3. **Step 3 — Student Photos & Quick Edit:**
   - Drag-drop a `.zip` or multiple image files — auto-matches by **Roll No** (`101.jpg`) or normalized **Student Name** (`ali_raza.png`), showing matched vs. missing counts.
   - Clean, familiar spreadsheet-like **Student Editor Drawer/Table**: click any student to edit Name, Father's Name, Roll No, Attendance, Remarks, individual Subject Marks, or swap/crop their photo (`center top` face-safe framing). Unmatched students get a clean, uniform initials/silhouette frame so layouts never shift.
4. **Step 4 — Pick a Beautiful Template & Customize:**
   - Visual gallery of **6 genuinely designer-crafted templates** powered by **Nano Banana 3** illustrated/textured backgrounds (live preview with **actual student #1 data**, NOT fake Lorem Ipsum).
   - Simple right-hand customization controls (no overwhelming Photoshop sliders):
     - **Paper Size:** `A4 Portrait (Full Page)` | `A5 / Half-A4 Portrait` | `2-Up A5 on A4 (Cut Guide)`
     - **Accent Color Preset:** 4 curated academic palettes per template (plus optional custom school hex)
     - **Typography Preset:** `Classic Academic` | `Modern Clean` | `Friendly Primary`
     - **Visibility Toggles:** Show Photo, Show Class Rank, Show Grading Key, Show Attendance, Show Remarks, Show Bilingual/Urdu Header, Show Teacher/Principal Signatures, **Ink-Saver Print Mode**
     - **Auto Remarks Generator:** Assign smart, warm remarks based on percentage tier (`90%+`, `80–89%`, `70–79%`, etc.) editable per student.
5. **Step 5 — Preview, Check & Bulk Export:**
   - Paginated live preview of the whole class (switch between Top Student, Average Student, Longest Name Student, and Missing-Photo Student to verify zero overflow!).
   - Preflight QA checklist automatically runs: `✓ All pages strictly 1 page`, `✓ Zero NaN/broken totals`, `✓ Ties ranked cleanly`, `✓ Photos framed top-center`, `✓ Missing photos flagged (3)`.
   - One-click export options:
     - **Download Combined PDF** (`PRINT_ALL.pdf`)
     - **Download Individual PDFs (.zip)** (e.g., `101_Ali_Raza.pdf`)
     - **Download Class Merit Sheet** (`summary_sheet.csv`)
     - **Download Single Student PDF** (for quick parent corrections)

---

## 4. Functional Requirements (P0 / P1 / P2)

### Module A: School Profile & Assets (`P0`)
- **Purpose:** Store reusable school identity so clerks never re-type headers every term.
- **Exact Behavior:** Local SQLite persistence (`school_profiles` table) supporting multiple campuses/presets. Upload logo + 2 signature images (`class_teacher_sig`, `principal_sig`) stored locally under `/storage/assets/`.
- **Acceptance Criteria:** Refreshing the browser preserves all school fields, uploaded images, and custom grading scale thresholds.

### Module B: Smart Sheet Upload & Format Guidance (`P0`)
- **Purpose:** Accept real messy school Excel/CSV files while gently guiding clerks toward cleaner future sheets.
- **Inputs:** `.xlsx`, `.xls`, `.csv` up to 10MB, up to 500 students per batch.
- **Exact Behavior:**
  - Provides downloadable starter `.xlsx` templates (3 variants).
  - Auto-maps common header aliases (`Roll`, `Roll #`, `ID`, `Sr.` → `roll_no`; `Name`, `Student`, `Std Name` → `student_name`; `F.Name`, `Father` → `father_name`).
  - Handles `A`, `ABS`, `Absent` as absent (`0` obtained, excluded from pass average if configured or flagged `ABS` in red muted pill).
  - Detects duplicate `roll_no` values and highlights affected rows inline before moving on.
  - Supports setting per-subject `max_marks` (default `100`, editable inline) and `passing_marks` (default `33` or `40`).
  - Supports optional `Theory + Practical` sub-columns mapped cleanly under one parent subject.
- **Acceptance Criteria:** Uploading a messy 40-row sheet with `Std Name`, `F/Name`, `Eng (100)`, `Math`, and `A` parses with 0 crashes, correctly computes totals, and flags any duplicate Roll No or missing cell.

### Module C: Student Photos & Inline Editing (`P0`)
- **Purpose:** Eliminate broken photo crops and let clerks fix typos in seconds without re-uploading Excel.
- **Exact Behavior:**
  - Accepts `.zip` or multi-select `.jpg`/`.jpeg`/`.png`/`.webp`.
  - Normalizes filenames (lowercase, strip spaces/underscores/punctuation) and matches against `roll_no` first, then `student_name`.
  - Shows a clean **Matched (36) · Missing (4) · Unused Photos (1)** summary bar.
  - Allows clicking any student row to edit any field, upload/swap a single photo, drag photo vertical position (`object-position`) if needed, or edit teacher remarks.
- **Acceptance Criteria:** Every portrait renders with `object-fit: cover; object-position: center top;` inside a locked frame; missing photos render a uniform neutral initials/silhouette box with identical dimensions.

### Module D: Grading, Ranking & Tie Engine (`P0`)
- **Purpose:** Deterministic math with zero floating-point or tie bugs.
- **Exact Behavior:**
  - Calculates `obtained_total`, `max_total`, `percentage` (rounded to 1 decimal, e.g., `84.6%`), `letter_grade`, `gpa` (optional), `status` (`Pass` / `Fail` / `Promoted`), and **standard competition ranking** (e.g., `1st, 2nd, 2nd, 4th` when two students tie).
  - Computes optional **Class Highest**, **Class Average**, and **Subject Highest** benchmarks.
  - Elective subjects marked blank/`N/A` are excluded from that student's `max_total` so they are never unfairly penalized.
- **Acceptance Criteria:** Two students with identical `425/500` receive the exact same `2nd` position, and the next student (`410/500`) receives `4th`.

### Module E: 6 Beautiful Print Templates + Nano Banana 3 Assets (`P0`)
- **Purpose:** Deliver print-shop quality result cards that parents frame and share—never looking like coded HTML tables.
- **Templates Required in V1 (Each Generated With Dedicated Nano Banana 3 Visual Assets):**
  1. **Laurel Academy (Ceremonial Classic — Grades 6–12):** Cream/ivory border tint, subtle embossed gold-navy corner laurel frame, serif school title (`Cinzel` / `Newsreader`), royal navy header band.
  2. **Storybook Doodles (Illustrated Primary — PG–Grade 5):** Pure white inner reading area, warm golden-yellow (`#F5B82E`) section bars, playful hand-drawn school doodles (books, stars, ruler, paper plane) tucked around the outer margin only.
  3. **Emerald Scholar (Modern Islamic / Heritage — All Grades):** Deep emerald (`#14532D`) & muted antique gold (`#C4962C`) geometric subtle corner border, clean optional `Noto Nastaliq Urdu` header line.
  4. **Swiss Editorial (Minimal Modern — High School / College):** Zero heavy borders, crisp `1px` hairline dividers, large tabular percentage KPI display, slate/charcoal palette, ultra-refined typography.
  5. **Meadow Mint (Playful Pastel — Montessori / Kindergarten):** Soft sage/peach corner botanical watercolor frame, friendly rounded sans typography, badge-style skill/conduct rating stars.
  6. **Ink-Saver Press (High-Contrast Photocopy Mode — Budget Bulk Printing):** Pure white, crisp dark charcoal borders, zero heavy solid color fills so local schools save 80% toner on 500-student batches.

### Module F: Preflight QA & Bulk Export Engine (`P0`)
- **Exact Behavior:**
  - Compiles templates using **WeasyPrint** (or Playwright/Chromium PDF CDP for pixel-exact CSS Grid & Google Fonts) via a FastAPI background job.
  - Verifies `page_count == 1` per student PDF before packaging.
  - Streams live progress bar (`Rendering 18 of 42 students…`).
  - Produces:
    - `PRINT_ALL_A4.pdf` or `PRINT_ALL_A5.pdf`
    - `ClassDesk_<Class>_<Term>_Individual_A5.zip` (`<roll>_<safe_name>.pdf`)
    - `summary_sheet.csv` (ranked merit list)
- **Acceptance Criteria:** A 40-student batch with photos finishes exporting in under 25 seconds locally; every individual PDF is strictly 1 page with crisp embedded fonts and no cut-off text.

### Module G: Future Enhancements (`P1` / `P2` — Do NOT Block V1)
- **P1:** 3-Copy Landscape Fee Voucher generator (Bank / School / Student copies) using the same CSV mapper.
- **P1:** Term-over-Term progress sparkline chart (Midterm vs Final comparison).
- **P2:** WhatsApp batch share helper + Cloud school account login (Supabase Auth + Postgres) for re-issuing old cards years later.

---

## 5. Screen & Component Inventory (All States)

| Route / Screen | Primary Action | Empty State | Loading State | Error / Edge State |
| :--- | :--- | :--- | :--- | :--- |
| `/` **Dashboard / Recent Batches** | `New Result Batch` or resume draft | Calm editorial welcome card showing the 3 steps + sample demo button (`Try With 40 Sample Students`) | Compact row skeleton | Clear inline notice if SQLite fails to initialize |
| `/studio/school` **Step 1: School Info** | Save branding & `Next: Upload Sheet` | Pre-filled realistic helper labels (`e.g., Bright Future Academy`) | Subtle upload progress on logo/sig | File type/size warning (>5MB or unsupported format) |
| `/studio/upload` **Step 2: Upload Sheet** | Drop `.xlsx`/`.csv` & confirm column mapping | Dropzone + side-by-side **Best Sheet Format Guide** + 3 starter download buttons | Parsing spinner with row count | Clear fixable list: *"2 duplicate Roll Nos found (104)"*, *"No Marks columns detected"* |
| `/studio/students` **Step 3: Photos & Edit** | Match photos, fix typos inline | Friendly reminder that photos are optional + uniform silhouette preview | Matching badge count shimmer | *"3 unmatched images"* drawer with manual drag-assign |
| `/studio/design` **Step 4: Templates** | Pick template, tweak accent/toggles | Always renders using Student #1 (or mock student) | Thumbnail shimmer | Fallback to Ink-Saver CSS if a background asset is missing |
| `/studio/export` **Step 5: Preview & Export** | Run Preflight & Download PDF/ZIP | Locked until Step 2 has ≥1 valid student | Determinate progress bar (`18/42`) | Retry failed student card without losing whole batch |

---

## 6. UI/UX & Aesthetic Direction (Exact Design Tokens)

### 6.1 App Workspace Palette (Anti-Slop Editorial Print Studio)
- **Canvas Background:** `#FAF8F5` (warm cotton paper)
- **Elevated Surface (Panels / Cards):** `#FFFFFF`
- **Primary Ink:** `#1B1917` (deep warm charcoal — WCAG AAA on `#FAF8F5`)
- **Muted Text:** `#6B655E` (warm taupe — WCAG AA)
- **Hairline Border:** `#E4DFD7` (`1px solid` — use whitespace and hairlines, never thick nested boxes)
- **Primary Accent:** `#14532D` (deep academic forest green — hover `#0F3F22`)
- **Secondary Accent:** `#B48420` (burnished gold — sparingly for active stars, top-rank badge, and step completion)
- **Semantic Status:** Success `#15803D` · Warning `#B45309` · Error `#B91C1C` (tinted softly with 8% opacity backgrounds)

### 6.2 Typography Pairing (Zero Default `Inter` Slop)
- **App Display / Headings:** `Newsreader` (serif, optical weight 500–600, tight `-0.02em` tracking)
- **App UI / Body:** `Plus Jakarta Sans` (400, 500, 600 — friendly, clear, crisp at 14px–15px)
- **Numbers / Marks / Tables:** `tabular-nums` forced on **all** marks, percentages, roll numbers, and ranks so columns align perfectly.
- **Template Serif (Ceremonial):** `Cinzel` & `Playfair Display`
- **Template Bilingual / Urdu:** `Noto Nastaliq Urdu` (loaded locally via `@fontsource` or bundled TTF so offline PDF rendering never breaks)

### 6.3 Spacing, Layout & Motion
- Base grid: `8px` spacing scale; max workspace container `1280px` centered.
- Radius hierarchy: `6px` inputs/buttons · `10px` panels · `4px` paper-card previews (mimicking real printed paper).
- Transitions: `180ms cubic-bezier(0.22, 1, 0.36, 1)` on step changes, tab switches, and button presses (`transform`/`opacity` only — zero heavy blur/WebGL lag on 4GB RAM school PCs).

---

## 7. Nano Banana 3 (`gemini-nano-banana-3`) Asset Generation Spec

**Rule for Antigravity:** Do **NOT** draw clip-art, laurels, borders, or school doodles with inline SVG paths or crude CSS boxes. Use Google's **Nano Banana 3** image generation model (`gemini-nano-banana-3` via Google GenAI SDK `client.interactions.create`) to generate crisp, high-resolution (300 DPI print-grade), **text-free** background frames and crests, save them into `frontend/public/templates/`, and lock the center **65–70% pure white (`#FFFFFF`)** so live HTML text and marks tables never collide with illustrations.

### Verified API Call Pattern (Python `google-genai`)
```python
from google import genai
import base64

client = genai.Client(http_options={"api_version": "v1beta"})
interaction = client.interactions.create(
    model="gemini-nano-banana-3",
    input=PROMPT,
)
# Save generated image asset locally to frontend/public/templates/<name>.png
```

### Exact Nano Banana 3 Prompts to Generate (6 Assets + 1 Sample Crest)

1. **`laurel-academy-frame.png` (A4 Portrait, `3:4` or exact A4 ratio):**
   > *"Ultra-clean printable academic report card border frame on a pure flat #FFFFFF white background. Subtle classic navy blue (#1E3A5F) and muted antique gold (#C4962C) thin double-line frame along the outer edges with delicate symmetrical botanical laurel leaf flourishes only in the four outer corners. The entire center 75% of the page is 100% pure blank white with zero text, zero watermarks, zero logos, zero shadows, print-ready flat vector illustration aesthetic."*
2. **`storybook-doodles-frame.png` (A4 Portrait):**
   > *"Charming hand-drawn primary school report card border frame on a pure flat #FFFFFF white background. Warm golden yellow (#F5B82E), sky blue (#3B82F6), and dark navy (#1E2D3D) clean playful line-art doodles placed strictly along the narrow outer margin (open books, small stars, wooden pencil, paper airplane, tiny globe). The entire center 70% of the page is completely empty pure white with zero text, zero letters, zero shading, crisp flat editorial print illustration."*
3. **`emerald-scholar-frame.png` (A4 Portrait):**
   > *"Refined heritage school certificate border frame on a pure flat #FFFFFF white background. Elegant thin geometric corner lattice ornaments in deep forest emerald (#14532D) and muted champagne gold (#C4962C) around the outer edges only. Completely empty pure flat white center 75% area, zero text, zero calligraphy, zero shadows, high-resolution crisp print graphic."*
4. **`meadow-mint-frame.png` (A4 Portrait):**
   > *"Gentle kindergarten progress report border frame on a pure flat #FFFFFF white background. Soft sage green (#86A889), warm cream peach (#F2C9A5), and muted marigold delicate watercolor leaf sprigs tucked neatly in the top-left and bottom-right outer corners only. Keep center 75% pure solid #FFFFFF white with zero text, zero clutter, calm Scandinavian storybook print aesthetic."*
5. **`swiss-editorial-accent.png` (Thin Header Accent Strip, wide aspect):**
   > *"Minimalist geometric architectural paper texture accent strip in muted slate charcoal (#2C3539) and crisp warm sand (#E4DFD7), subtle hairline grid, zero text, flat Swiss print design aesthetic."*
6. **`sample-school-crest.png` (Square `1:1` Transparent/White):**
   > *"Minimalist flat vector academic school crest emblem featuring an open book and subtle olive branches inside a clean shield silhouette in deep emerald (#14532D) and antique gold (#C4962C) on a pure solid #FFFFFF background. Zero text, zero letters, crisp symmetrical logo mark."*

---

## 8. Technical Architecture & Data Model

### 8.1 Recommended Stack (Fast, Offline-Friendly, Local-First V1)
- **Frontend:** Next.js 15 (App Router, TypeScript, Tailwind CSS) + `lucide-react` icons + `@fontsource` bundled fonts.
- **Backend / Batch PDF Worker:** Python 3.11+ with **FastAPI**, **pandas** + **openpyxl** (Excel/CSV parsing), **Pillow** (image resize & crop optimization), **WeasyPrint** (or Playwright Chromium headless for exact print fidelity), and **zipfile**.
- **Database:** Local **SQLite** via SQLAlchemy (zero cloud setup needed for V1; easy migration path to Supabase PostgreSQL in V2).
- **Asset Storage:** Local filesystem (`/data/assets/schools/`, `/data/assets/photos/`, `/data/exports/`), strictly ignored in `.gitignore`.

### 8.2 Complete SQLite Schema

```sql
CREATE TABLE school_profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT,
  urdu_title TEXT,
  address TEXT,
  phone TEXT,
  logo_path TEXT,
  teacher_sig_path TEXT,
  principal_sig_path TEXT,
  grading_scale_json TEXT NOT NULL, -- [{grade:"A+", min:90, remark:"Outstanding work!"}]
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE batches (
  id TEXT PRIMARY KEY,
  school_id TEXT REFERENCES school_profiles(id),
  title TEXT NOT NULL,              -- e.g. "Final Term 2026"
  class_name TEXT NOT NULL,         -- e.g. "Grade 5 - Blue"
  session_label TEXT,               -- e.g. "2026-27"
  template_id TEXT DEFAULT 'laurel-academy',
  paper_size TEXT DEFAULT 'A4',     -- 'A4' | 'A5' | 'A5_2UP'
  accent_hex TEXT DEFAULT '#1E3A5F',
  options_json TEXT NOT NULL,       -- visibility toggles + typography preset
  subjects_json TEXT NOT NULL,      -- [{key, label, max_marks, pass_marks, has_practical}]
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE students (
  id TEXT PRIMARY KEY,
  batch_id TEXT REFERENCES batches(id) ON DELETE CASCADE,
  roll_no TEXT NOT NULL,
  student_name TEXT NOT NULL,
  father_name TEXT,
  attendance TEXT,                  -- e.g. "172/180"
  photo_path TEXT,
  photo_position_y INTEGER DEFAULT 15, -- % for object-position: center Y%
  marks_json TEXT NOT NULL,         -- {eng: 88, math: "A", sci: {theory: 52, practical: 18}}
  total_obtained REAL,
  total_max REAL,
  percentage REAL,
  grade TEXT,
  position INTEGER,
  status TEXT,                      -- 'Pass' | 'Fail' | 'Absent'
  remarks TEXT,
  UNIQUE(batch_id, roll_no)
);

CREATE TABLE export_jobs (
  id TEXT PRIMARY KEY,
  batch_id TEXT REFERENCES batches(id),
  export_type TEXT NOT NULL,        -- 'COMBINED_PDF' | 'INDIVIDUAL_ZIP' | 'SINGLE_PDF' | 'CSV'
  status TEXT NOT NULL,             -- 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED'
  progress_current INTEGER DEFAULT 0,
  progress_total INTEGER DEFAULT 0,
  output_path TEXT,
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 8.3 Core FastAPI Endpoints
- `GET/PUT /api/school-profile` — Load/update school info & grading presets.
- `POST /api/assets/upload` — Upload logo, signatures, or single student photo.
- `GET /api/starter-sheets/{variant}` — Download `.xlsx` starter format (`standard`, `primary`, `theory-practical`).
- `POST /api/batches/parse-sheet` — Upload `.xlsx`/`.csv`, return detected headers, preview rows, smart mappings, and validation warnings.
- `POST /api/batches/{id}/match-photos` — Upload `.zip` or multi-files, auto-match to students, return matched/unmatched report.
- `PATCH /api/students/{id}` — Inline edit any student field, mark, photo crop, or remark; recomputes batch ranks automatically.
- `GET /api/batches/{id}/preview/{student_id}` — Return rendered print-exact HTML preview.
- `POST /api/batches/{id}/export` — Start background export job (`COMBINED_PDF` | `INDIVIDUAL_ZIP` | `CSV`).
- `GET /api/exports/{job_id}` & `/api/exports/{job_id}/download` — Poll progress & stream file download.

---

## 9. Non-Functional Requirements & Edge-Case Matrix

| Edge Case | Required System Handling |
| :--- | :--- |
| **Long student or father name** (e.g., 42+ chars) | CSS `max-width` + graceful 2-line wrap with `font-size` clamp; guaranteed never to push the table onto page 2. |
| **12+ subjects on an A5 card** | Automatic compact table-row density class (`.density-compact`) kicks in when `subjects.length > 9`, locking card to exactly 1 page. |
| **Missing student photo** | Renders crisp neutral initials circle or clean silhouette box of exact locked dimensions (`28×34mm` A4 / `18×22mm` A5). |
| **Odd photo aspect ratio** (wide selfie / tall portrait) | `object-fit: cover; object-position: center top;` prevents stretched faces or chopped heads. |
| **Absent (`A`/`ABS`) in one or all subjects** | Displays subtle muted `ABS` badge; counts as 0 for overall total unless marked exempt; clearly labeled in `summary_sheet.csv`. |
| **Duplicate Roll Numbers in Excel** | Blocked at Step 2 with red inline highlight and one-click fix (edit Roll No inline). |
| **Tied percentages** | Standard competition ranking (`1st, 2nd, 2nd, 4th`). |
| **Large batch (150–400 students)** | Async FastAPI background worker streams progress without browser timeout; low memory footprint. |
| **Offline / local print-shop PC** | All fonts (`Newsreader`, `Plus Jakarta Sans`, `Cinzel`, `Noto Nastaliq Urdu`) and Nano Banana 3 template assets bundled locally—works offline. |

---

## 10. GitHub Repository Structure & Push Requirements

Antigravity must initialize a clean Git repository, commit logically, and **push to GitHub** (`origin main`) after passing automated verification:

```text
classdesk/
├── README.md                    # Setup, screenshots, sample workflow, license
├── .gitignore                   # Ignore node_modules, .venv, data/, .env, exports/
├── .env.example                 # GEMINI_API_KEY placeholder (never commit real key!)
├── docker-compose.yml           # Optional 1-command local run
├── scripts/
│   ├── generate_templates.py    # Nano Banana 3 asset generator script
│   └── generate_samples.py      # Generates 3 starter .xlsx sheets + 40-student mock class
├── backend/
│   ├── main.py                  # FastAPI app & routes
│   ├── db.py                    # SQLite models & init
│   ├── parser.py                # Excel/CSV smart parser & alias mapper
│   ├── grading.py               # Totals, grades, tie-aware ranking engine
│   ├── renderer.py              # Jinja2 + WeasyPrint/Chromium PDF compiler
│   ├── templates/               # 6 HTML/CSS print-locked result card templates
│   └── requirements.txt
├── frontend/
│   ├── src/app/                 # 5-step studio routes + dashboard
│   ├── src/components/          # Stepper, FormatGuide, PhotoMatcher, CardPreview
│   ├── public/templates/        # Generated Nano Banana 3 PNG assets
│   └── package.json
└── .github/workflows/ci.yml     # Lint, frontend typecheck/build, pytest grading tests
```

### Mandatory GitHub Quality Gate Before Pushing
1. Run `pytest` on `backend/grading.py` (verifying tie ranking, `ABS` handling, elective exclusions, and rounding).
2. Run `scripts/generate_samples.py` and render 3 sample PDFs (Top Student, Long Name Student, Missing Photo Student) — confirm **exact 1-page output**.
3. Run `npm run build` in `frontend/` with zero TypeScript errors.
4. Ensure **no `.env`, real API keys, or student test photos** are committed.
5. Create clean commit history and push to the user's GitHub repository (`gh repo create classdesk --private --source=. --push` or push to the existing repo URL the user provides).

---

## 11. Copy-Paste Master Prompt for Google Antigravity

> **Task:** Build **ClassDesk** V1 end-to-end using this exact PRD (`ClassDesk_PRD_and_Antigravity_Spec.md`), generate all template artwork with **Nano Banana 3** (`gemini-nano-banana-3`), run tests & build verification, and push to GitHub.
>
> **Strict Execution Rules:**
> 1. **UI/UX Anti-Slop Mandate:** Build a calm, warm editorial print-studio interface (`#FAF8F5` canvas, `#FFFFFF` paper cards, `#1B1917` ink, `#14532D` deep academic emerald, `#B48420` muted gold, `1px` `#E4DFD7` borders). Use `Newsreader` (headings) + `Plus Jakarta Sans` (UI) + `tabular-nums` on every mark/percentage. **Zero** purple/cyan neon gradients, **zero** dark-mode slop, **zero** `Inter` default fingerprints, **zero** cluttered box-inside-box layouts.
> 2. **Real School Template Craft:** Generate all 6 text-free background frames + sample crest using `gemini-nano-banana-3` via Google GenAI SDK (`scripts/generate_templates.py`), keeping the center 70–75% pure flat `#FFFFFF`. Do **not** draw fake clip-art SVGs in code.
> 3. **Exact 5-Step Guided Studio:** School Info & Signatures → Upload Sheet (with visual Best Format Guide + 3 downloadable `.xlsx` starter templates + smart column mapper) → Bulk Photo Matching & Inline Student Editor → Template Gallery & Live Customization → Preflight Check & Bulk PDF/ZIP Export.
> 4. **Zero-Defect PDF Engine:** Lock every student card strictly to 1 page (`A4` or `A5`), force `object-fit: cover; object-position: center top;` on portraits, handle `A`/`ABS`, ties (`1st, 2nd, 2nd, 4th`), long names, and uniform placeholders for missing photos.
> 5. **Verify & Push to GitHub:** Write `pytest` tests for grading/ranking/ties, test-export a 40-student mock class (bundle a `"Try With 40 Sample Students"` button in the app), verify `npm run build` passes cleanly, confirm zero secrets are staged, and push cleanly to GitHub with a clear `README.md`.
> 6. **Open Decisions to Check With User Before Pushing:** Confirm whether the GitHub repo should be **private** or **public**, and use `GEMINI_API_KEY` from the environment for running `scripts/generate_templates.py`.

---

## 12. Open Decisions & Assumptions
- **Assumption (V1 Local-First):** V1 runs locally on SQLite + local filesystem so schools can use it fast with zero cloud hosting bills; Supabase cloud login/archive is deferred to V2.
- **Assumption (Currency/Language):** Defaults to English labels with an optional Urdu/bilingual header toggle (`Noto Nastaliq Urdu`) and PKR founding pricing copy.
- **Open Confirmation Before GitHub Push:** Confirm target GitHub repo name (`classdesk`) and visibility (`private` recommended while commercializing).
