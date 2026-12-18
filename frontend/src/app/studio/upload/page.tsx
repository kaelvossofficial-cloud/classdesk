"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import { StudioShell } from "@/components/StudioShell";
import { api, getActiveBatchId, setActiveBatchId } from "@/lib/api";
import type { ColumnMapping, ParsedSheetResponse } from "@/lib/types";

function UploadStepInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const existingBatchId = searchParams.get("batch") || getActiveBatchId();

  const [title, setTitle] = useState("Annual Final Term 2026");
  const [className, setClassName] = useState("Grade 9 - Iqbal");
  const [sessionLabel, setSessionLabel] = useState("2026-27");

  const [parsed, setParsed] = useState<ParsedSheetResponse | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [parsing, setParsing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file?: File) {
    if (!file) return;
    try {
      setParsing(true);
      setError(null);
      const res = await api.parseSheet(file);
      setParsed(res);
      setMapping(res.proposed_mapping);
      setRows(res.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not parse spreadsheet.");
    } finally {
      setParsing(false);
    }
  }

  const rollColumn = useMemo(() => mapping.find((m) => m.role === "roll_no")?.column || null, [mapping]);

  const duplicateRollSet = useMemo(() => {
    if (!rollColumn) return new Set<string>();
    const counts = new Map<string, number>();
    for (const r of rows) {
      const v = (r[rollColumn] || "").trim();
      if (v) counts.set(v, (counts.get(v) || 0) + 1);
    }
    const dups = new Set<string>();
    counts.forEach((c, k) => {
      if (c > 1) dups.add(k);
    });
    return dups;
  }, [rows, rollColumn]);

  function updateMapping(index: number, patch: Partial<ColumnMapping>) {
    setMapping((prev) =>
      prev.map((m, i) => {
        if (i !== index) return m;
        const updated = { ...m, ...patch };
        if (patch.label !== undefined && !patch.subject_key) {
          updated.subject_key =
            patch.label
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "_")
              .replace(/^_|_$/g, "") || m.subject_key;
        }
        return updated;
      })
    );
  }

  function updateCell(rowIdx: number, col: string, value: string) {
    setRows((prev) => prev.map((r, i) => (i === rowIdx ? { ...r, [col]: value } : r)));
  }

  async function handleConfirmBatch() {
    if (!parsed) return;
    if (!title.trim() || !className.trim()) {
      setError("Exam Title and Class / Section are required.");
      return;
    }
    if (duplicateRollSet.size > 0) {
      setError(`Resolve duplicate Roll Numbers (${Array.from(duplicateRollSet).join(", ")}) inline before continuing.`);
      return;
    }
    try {
      setCreating(true);
      setError(null);
      const batch = await api.createBatch({
        title: title.trim(),
        class_name: className.trim(),
        session_label: sessionLabel.trim(),
        mapping,
        rows,
      });
      setActiveBatchId(batch.id);
      router.push(`/studio/students?batch=${encodeURIComponent(batch.id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save batch.");
      setCreating(false);
    }
  }

  return (
    <StudioShell
      currentStep={2}
      batchId={existingBatchId}
      title="Upload Marks Sheet & Format Guide"
      subtitle="Drop any messy Excel or CSV file. We auto-map subjects, detect absent markers, and flag duplicate Roll Numbers."
      actions={
        parsed && (
          <button
            type="button"
            onClick={handleConfirmBatch}
            disabled={creating || duplicateRollSet.size > 0}
            className="studio-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-50"
          >
            <span>{creating ? "Creating Batch…" : `Confirm ${rows.length} Students & Continue`}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )
      }
    >
      {error && (
        <div role="alert" className="mb-5 rounded-md border border-[#B91C1C]/25 bg-[#B91C1C]/[0.06] px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* Batch Metadata */}
      <section className="mb-6 grid gap-4 rounded-[10px] border border-[#E4DFD7] bg-white p-5 sm:grid-cols-3">
        <div>
          <label htmlFor="batch-title" className="block text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
            Exam Title *
          </label>
          <input
            id="batch-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Annual Final Term 2026"
            className="mt-1.5 w-full rounded-md border border-[#D6D0C4] px-3 py-2 text-sm text-[#1B1917] focus:border-[#14532D] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="batch-class" className="block text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
            Class / Section *
          </label>
          <input
            id="batch-class"
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Grade 9 - Iqbal"
            className="mt-1.5 w-full rounded-md border border-[#D6D0C4] px-3 py-2 text-sm text-[#1B1917] focus:border-[#14532D] focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="batch-session" className="block text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
            Academic Session
          </label>
          <input
            id="batch-session"
            type="text"
            value={sessionLabel}
            onChange={(e) => setSessionLabel(e.target.value)}
            placeholder="2026-27"
            className="mt-1.5 w-full rounded-md border border-[#D6D0C4] px-3 py-2 text-sm text-[#1B1917] focus:border-[#14532D] focus:outline-none"
          />
        </div>
      </section>

      {/* Dropzone + Best Format Guide Side by Side */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`studio-transition flex flex-col items-center justify-center rounded-[10px] border-2 border-dashed p-8 text-center ${
            dragOver ? "border-[#14532D] bg-[#14532D]/[0.04]" : "border-[#D6D0C4] bg-white"
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#E4DFD7] bg-[#FAF8F5] text-[#14532D]">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <h2 className="font-display mt-4 text-2xl font-semibold text-[#1B1917]">
            {parsing ? "Inspecting Spreadsheet…" : parsed ? `Loaded: ${parsed.filename}` : "Drop Excel or CSV Marks Sheet"}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[#6B655E]">
            Supports <code className="text-[#1B1917]">.xlsx</code>, <code className="text-[#1B1917]">.xls</code>, and{" "}
            <code className="text-[#1B1917]">.csv</code> up to 500 students. Messy column names like{" "}
            <code className="text-[#1B1917]">Std Name</code>, <code className="text-[#1B1917]">F/Name</code>, or{" "}
            <code className="text-[#1B1917]">A</code> for absent work out of the box.
          </p>

          <label className="studio-transition mt-5 inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22]">
            <Upload className="h-4 w-4" />
            <span>{parsed ? "Replace Spreadsheet" : "Choose .xlsx / .csv File"}</span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="sr-only"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </label>
        </section>

        {/* Best Sheet Format Guide */}
        <section className="rounded-[10px] border border-[#E4DFD7] bg-white p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#1B1917]">Best Sheet Format Guide</h2>
              <p className="mt-0.5 text-xs text-[#6B655E]">
                Follow this clean layout or download a starter sheet pre-formatted for your school.
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#E4DFD7]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4DFD7] bg-[#FAF8F5]">
                <tr>
                  <th className="px-2.5 py-2 font-semibold text-[#15803D]">
                    <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Roll No</span>
                  </th>
                  <th className="px-2.5 py-2 font-semibold text-[#15803D]">
                    <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Student Name</span>
                  </th>
                  <th className="px-2.5 py-2 font-semibold text-[#15803D]">
                    <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Eng (100)</span>
                  </th>
                  <th className="px-2.5 py-2 font-semibold text-[#15803D]">
                    <span className="inline-flex items-center gap-1"><Check className="h-3 w-3" /> Math (100)</span>
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums divide-y divide-[#E4DFD7]">
                <tr>
                  <td className="px-2.5 py-1.5 font-medium">101</td>
                  <td className="px-2.5 py-1.5">Ali Raza</td>
                  <td className="px-2.5 py-1.5">88</td>
                  <td className="px-2.5 py-1.5">92</td>
                </tr>
                <tr>
                  <td className="px-2.5 py-1.5 font-medium">102</td>
                  <td className="px-2.5 py-1.5">Fatima Zahra</td>
                  <td className="px-2.5 py-1.5 text-[#B91C1C] font-semibold">A</td>
                  <td className="px-2.5 py-1.5">85</td>
                </tr>
              </tbody>
            </table>
          </div>

          <ul className="mt-3 space-y-1 text-xs text-[#6B655E]">
            <li>• Put subject max marks in brackets like <code className="text-[#1B1917]">Islamiyat (50)</code>.</li>
            <li>• Type <code className="text-[#1B1917]">A</code> / <code className="text-[#1B1917]">ABS</code> for absent, <code className="text-[#1B1917]">M</code> for medical leave, or leave elective cells blank.</li>
          </ul>

          <div className="mt-4 border-t border-[#E4DFD7] pt-3">
            <span className="text-xs font-semibold text-[#1B1917]">Download Starter Templates (.xlsx):</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                { key: "standard", label: "Standard_Marks.xlsx" },
                { key: "primary", label: "Primary_Simple.xlsx" },
                { key: "theory-practical", label: "Theory_Practical_Split.xlsx" },
              ].map((tpl) => (
                <a
                  key={tpl.key}
                  href={`/api/starter-sheets/${tpl.key}`}
                  className="studio-transition inline-flex items-center gap-1.5 rounded border border-[#D6D0C4] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-medium text-[#1B1917] hover:border-[#14532D] hover:bg-white"
                >
                  <Download className="h-3.5 w-3.5 text-[#14532D]" />
                  <span>{tpl.label}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Smart Format Inspector */}
      {parsed && (
        <section className="mt-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#E4DFD7] bg-white px-5 py-4">
            <div className="tabular-nums flex flex-wrap items-center gap-5 text-sm">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" />
                {rows.length} Students Detected
              </span>
              <span className="text-[#6B655E]">
                {mapping.filter((m) => m.role.startsWith("subject")).length} Marks Columns
              </span>
              <span className="text-[#6B655E]">
                {parsed.stats.absent_markers_detected} Absent (<code className="text-[#1B1917]">A</code>) Markers
              </span>
            </div>
            {duplicateRollSet.size > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded bg-[#B91C1C]/[0.08] px-3 py-1 text-xs font-semibold text-[#B91C1C]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Duplicate Roll No(s): {Array.from(duplicateRollSet).join(", ")} — edit highlighted cells below
              </span>
            )}
          </div>

          {/* Column Mapper */}
          <div className="rounded-[10px] border border-[#E4DFD7] bg-white p-5">
            <h3 className="font-display text-lg font-semibold text-[#1B1917]">Smart Column Mapping</h3>
            <p className="mt-0.5 text-xs text-[#6B655E]">
              Verify detected columns and adjust subject labels, Max Marks, or Passing Marks inline.
            </p>

            <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#E4DFD7]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4DFD7] bg-[#FAF8F5] text-[#6B655E]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Spreadsheet Header</th>
                    <th className="px-3 py-2 font-semibold">Mapped Role</th>
                    <th className="px-3 py-2 font-semibold">Display Label / Parent Subject</th>
                    <th className="px-3 py-2 font-semibold">Max Marks</th>
                    <th className="px-3 py-2 font-semibold">Pass Marks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DFD7]">
                  {mapping.map((m, idx) => {
                    const isSubj = m.role.startsWith("subject");
                    return (
                      <tr key={m.column}>
                        <td className="px-3 py-2 font-semibold text-[#1B1917]">{m.column}</td>
                        <td className="px-3 py-2">
                          <select
                            aria-label={`Role for ${m.column}`}
                            value={m.role}
                            onChange={(e) => updateMapping(idx, { role: e.target.value as ColumnMapping["role"] })}
                            className="rounded border border-[#D6D0C4] bg-white px-2 py-1 text-xs text-[#1B1917]"
                          >
                            <option value="roll_no">Roll No</option>
                            <option value="student_name">Student Name</option>
                            <option value="father_name">Father Name</option>
                            <option value="attendance">Attendance</option>
                            <option value="remarks">Remarks</option>
                            <option value="subject">Subject Marks</option>
                            <option value="subject_theory">Subject — Theory</option>
                            <option value="subject_practical">Subject — Practical</option>
                            <option value="ignore">Ignore Column</option>
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          {isSubj ? (
                            <input
                              type="text"
                              value={m.label}
                              aria-label={`Subject label for ${m.column}`}
                              onChange={(e) => updateMapping(idx, { label: e.target.value })}
                              className="w-full min-w-[160px] rounded border border-[#D6D0C4] px-2 py-1 text-xs"
                            />
                          ) : (
                            <span className="text-[#6B655E]">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {isSubj ? (
                            <input
                              type="number"
                              value={m.max_marks}
                              aria-label={`Max marks for ${m.column}`}
                              onChange={(e) => updateMapping(idx, { max_marks: Number(e.target.value) })}
                              className="tabular-nums w-20 rounded border border-[#D6D0C4] px-2 py-1 text-xs"
                            />
                          ) : (
                            <span className="text-[#6B655E]">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {m.role === "subject" ? (
                            <input
                              type="number"
                              value={m.pass_marks}
                              aria-label={`Pass marks for ${m.column}`}
                              onChange={(e) => updateMapping(idx, { pass_marks: Number(e.target.value) })}
                              className="tabular-nums w-20 rounded border border-[#D6D0C4] px-2 py-1 text-xs"
                            />
                          ) : (
                            <span className="text-[#6B655E]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Inline Preview & Duplicate Roll Fixer */}
          <div className="rounded-[10px] border border-[#E4DFD7] bg-white p-5">
            <h3 id="parsed-preview-caption" className="font-display text-lg font-semibold text-[#1B1917]">
              Parsed Rows Preview ({rows.length} rows)
            </h3>
            <p className="mt-0.5 text-xs text-[#6B655E]">
              Any duplicate Roll Numbers are highlighted in red — edit them directly in the table before continuing.
            </p>

            <div tabIndex={0} role="region" aria-labelledby="parsed-preview-caption" className="table-scroll-region mt-4">
              <table className="text-left text-xs">
                <thead>
                  <tr>
                    <th className="px-3 py-2 font-semibold text-[#6B655E]">#</th>
                    {parsed.columns.map((c) => (
                      <th key={c} className="whitespace-nowrap px-3 py-2 font-semibold text-[#1B1917]">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DFD7]">
                  {rows.slice(0, 60).map((row, rIdx) => {
                    const rollVal = rollColumn ? (row[rollColumn] || "").trim() : "";
                    const isDup = Boolean(rollVal && duplicateRollSet.has(rollVal));
                    return (
                      <tr key={rIdx} className={isDup ? "bg-[#B91C1C]/[0.06]" : ""}>
                        <td className="tabular-nums px-3 py-1.5 text-[#6B655E]">{rIdx + 1}</td>
                        {parsed.columns.map((col) => {
                          const isRollCell = col === rollColumn;
                          return (
                            <td key={col} className="px-2 py-1">
                              {isRollCell ? (
                                <input
                                  type="text"
                                  value={row[col] || ""}
                                  aria-label={`Roll No row ${rIdx + 1}`}
                                  onChange={(e) => updateCell(rIdx, col, e.target.value)}
                                  className={`tabular-nums w-24 rounded border px-2 py-1 text-xs ${
                                    isDup ? "border-[#B91C1C] bg-white font-semibold text-[#B91C1C]" : "border-[#D6D0C4]"
                                  }`}
                                />
                              ) : (
                                <span className="tabular-nums whitespace-nowrap text-[#1B1917]">{row[col] || "—"}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </StudioShell>
  );
}

export default function UploadStepPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F5]" />}>
      <UploadStepInner />
    </Suspense>
  );
}
