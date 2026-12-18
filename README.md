# ClassDesk

**Turn any class Excel/CSV marks sheet and student photo folder into designer-crafted, print-ready A4 and A5 result cards in under 3 minutes.**

ClassDesk is a local-first editorial result card studio designed for private schools, academies, and exam controllers.

---

## Key Capabilities

- **5-Step Guided Result Studio:**
  1. **School Info & Branding:** Save school name, address, crest logo, optional bilingual Urdu title (`Noto Nastaliq Urdu`), transparent Class Teacher & Principal signatures, and 1-click **Punjab / BISE**, **Federal / FBISE**, or **Cambridge** grading presets.
  2. **Smart Sheet Upload + Best Format Guide:** Upload messy `.xlsx`, `.xls`, or `.csv` files (`Std Name`, `F/Name`, `Eng (100)`), download 3 pre-formatted starter `.xlsx` templates, map Theory + Practical split columns, detect `A`/`ABS` and `M`/`Leave` markers, and resolve duplicate Roll Numbers inline.
  3. **Bulk Photo Matching & Inline Student Editor:** Drop a `.zip` or multi-select folder of student portraits (`101.jpg` or `ali_raza.png`), manually link unmatched photos, edit any mark or typo inline with instant rank recalculation, and adjust vertical face framing (`object-position: center Y%`).
  4. **6 Print-Crafted Templates:**
     - **Laurel Academy** (Ceremonial navy & gold botanical corners)
     - **Storybook Doodles** (Illustrated primary school borders)
     - **Emerald Scholar** (Heritage emerald & gold corner lattice with Urdu header support)
     - **Swiss Editorial** (Minimal architectural header & crisp hairlines)
     - **Meadow Mint** (Gentle sage & peach watercolor corners for Montessori/KG)
     - **Ink-Saver Press** (High-contrast photocopy mode saving 80% toner)
  5. **Preflight QA & Bulk Print Exports:** Live spotlight previewer (**Top Student**, **Average**, **Longest Name**, **Missing Photo**), strict 1-page lock across **A4 Portrait**, **A5 Portrait**, and **2-Up A5 on A4 (with cut guide)**, combined `PRINT_ALL.pdf`, individual `<roll>_<name>.pdf` ZIP bundle, single-student PDF, and ranked `summary_sheet.csv`.

- **Deterministic Grading & Competition Ranking Engine:** Uses `decimal.Decimal` (`ROUND_HALF_UP`), standard competition ranking (`1st, 2nd, 2nd, 4th` on tied percentages), elective exclusions, and `ABS`/`MED` handling.

---

## Local Setup

### 1. Backend (FastAPI + Playwright Chromium PDF Engine)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
playwright install chromium
uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend (Next.js 15 App Router)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` and click **Try With 40 Sample Students** to test the full 5-step workflow immediately.

### Optional: Regenerate Template Artwork via Gemini Nano Banana 3

```bash
cp .env.example .env
export GEMINI_API_KEY="your_api_key"
python scripts/generate_templates.py
```

### Docker Compose

```bash
docker compose up --build
```

---

## Verification & Quality Gates

```bash
# 1. Run grading, parser, and 40-student 1-page PDF tests
pytest -v backend/tests/test_classdesk.py

# 2. Generate 3 starter .xlsx files, 40-student mock Excel, and 3 sample 1-page PDFs
python scripts/generate_samples.py

# 3. Verify frontend TypeScript & production build
cd frontend && npm run build
```

---

## Project Structure

```text
classdesk/
├── README.md
├── .env.example
├── docker-compose.yml
├── docs/ClassDesk_PRD_and_Antigravity_Spec.md
├── scripts/
│   ├── generate_templates.py
│   └── generate_samples.py
├── backend/
│   ├── main.py
│   ├── db.py
│   ├── parser.py
│   ├── grading.py
│   ├── renderer.py
│   ├── sample_data.py
│   ├── templates/
│   ├── tests/test_classdesk.py
│   └── requirements.txt
└── frontend/
    ├── public/templates/
    └── src/
```

## License

MIT
