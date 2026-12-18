"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileArchive,
  FileSpreadsheet,
  FileText,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { CardIframePreview } from "@/components/CardIframePreview";
import { StudioShell } from "@/components/StudioShell";
import { api, getActiveBatchId } from "@/lib/api";
import type { BatchRecord, ExportJobStatus, PreflightReport } from "@/lib/types";

function ExportStepInner() {
  const searchParams = useSearchParams();
  const batchId = searchParams.get("batch") || getActiveBatchId();

  const [batch, setBatch] = useState<BatchRecord | null>(null);
  const [preflight, setPreflight] = useState<PreflightReport | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [previewHtml, setPreviewHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [job, setJob] = useState<ExportJobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!batchId) {
      setLoading(false);
      return;
    }
    Promise.all([api.getBatch(batchId), api.getPreflight(batchId)])
      .then(([b, p]) => {
        setBatch(b);
        setPreflight(p);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load export studio."))
      .finally(() => setLoading(false));
  }, [batchId]);

  const students = useMemo(() => batch?.students || [], [batch]);
  const currentStudent = students[currentIdx] || null;

  useEffect(() => {
    if (!batch || !currentStudent) return;
    let cancelled = false;
    setPreviewLoading(true);
    api
      .fetchPreviewHtml(batch.id, currentStudent.id)
      .then((html) => {
        if (!cancelled) setPreviewHtml(html);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load preview.");
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [batch, currentStudent]);

  // Poll running export job until DONE / FAILED
  useEffect(() => {
    if (!job || job.status === "DONE" || job.status === "FAILED") return;
    const timer = window.setInterval(async () => {
      try {
        const next = await api.getExportStatus(job.job_id);
        setJob(next);
        if (next.status === "DONE" && next.download_url) {
          window.clearInterval(timer);
          const link = document.createElement("a");
          link.href = next.download_url;
          link.download = "";
          document.body.appendChild(link);
          link.click();
          link.remove();
        } else if (next.status === "FAILED") {
          window.clearInterval(timer);
          setError(next.error_message || "Export failed.");
        }
      } catch (err) {
        window.clearInterval(timer);
        setError(err instanceof Error ? err.message : "Failed checking export status.");
      }
    }, 650);
    return () => window.clearInterval(timer);
  }, [job]);

  async function triggerExport(type: ExportJobStatus["export_type"]) {
    if (!batch) return;
    try {
      setError(null);
      const created = await api.startExport(
        batch.id,
        type,
        type === "SINGLE_PDF" ? currentStudent?.id : undefined
      );
      setJob(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start export.");
    }
  }

  function jumpToStudentId(studentId?: string) {
    if (!studentId) return;
    const idx = students.findIndex((s) => s.id === studentId);
    if (idx >= 0) setCurrentIdx(idx);
  }

  const isExporting = Boolean(job && (job.status === "PENDING" || job.status === "RUNNING"));

  return (
    <StudioShell
      currentStep={5}
      batchId={batchId}
      batchLabel={batch ? `${batch.class_name} · ${batch.title}` : null}
      title="Preflight Check & Bulk Print Export"
      subtitle="Verify edge cases with one click, confirm the automated preflight checks, and download print-shop PDFs."
    >
      {error && (
        <div role="alert" className="mb-5 rounded-md border border-[#B91C1C]/25 bg-[#B91C1C]/[0.06] px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {!batchId ? (
        <div className="rounded-[10px] border border-[#E4DFD7] bg-white p-8 text-center">
          <p className="text-sm text-[#6B655E]">No batch ready for export yet.</p>
          <Link href="/studio/upload" className="mt-4 inline-block rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white">
            Upload Marks Sheet
          </Link>
        </div>
      ) : loading || !batch ? (
        <div className="h-96 animate-pulse rounded-[10px] border border-[#E4DFD7] bg-white" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          {/* Left: Spotlight Preview & Paginator */}
          <section className="rounded-[10px] border border-[#E4DFD7] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DFD7] pb-4">
              <div className="flex flex-wrap gap-1.5">
                {preflight &&
                  (
                    [
                      { label: "Top Student", id: preflight.spotlights.top },
                      { label: "Average Student", id: preflight.spotlights.average },
                      { label: "Longest Name", id: preflight.spotlights.longest_name },
                      { label: "Missing Photo", id: preflight.spotlights.missing_photo },
                    ] as const
                  ).map((sp) => (
                    <button
                      key={sp.label}
                      type="button"
                      onClick={() => jumpToStudentId(sp.id)}
                      className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-semibold ${
                        currentStudent?.id === sp.id
                          ? "border-[#14532D] bg-[#14532D] text-white"
                          : "border-[#E4DFD7] bg-[#FAF8F5] text-[#1B1917] hover:border-[#14532D]"
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
              </div>

              <div className="tabular-nums flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  disabled={currentIdx === 0}
                  aria-label="Previous student"
                  className="cursor-pointer rounded border border-[#E4DFD7] p-1 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-semibold text-[#1B1917]">
                  {currentIdx + 1} / {students.length}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(students.length - 1, i + 1))}
                  disabled={currentIdx >= students.length - 1}
                  aria-label="Next student"
                  className="cursor-pointer rounded border border-[#E4DFD7] p-1 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {currentStudent && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B655E]">
                <span>
                  Previewing <strong className="text-[#1B1917]">{currentStudent.student_name}</strong> (Roll{" "}
                  <span className="tabular-nums">{currentStudent.roll_no}</span> ·{" "}
                  <span className="tabular-nums">{currentStudent.percentage.toFixed(1)}%</span> · Rank{" "}
                  <span className="tabular-nums">{currentStudent.position_label}</span>)
                </span>
                <Link
                  href={`/studio/students?batch=${encodeURIComponent(batch.id)}`}
                  className="font-semibold text-[#14532D] hover:underline"
                >
                  Fix typo inline →
                </Link>
              </div>
            )}

            <div className="mt-4 flex justify-center overflow-x-auto">
              <CardIframePreview
                html={previewHtml}
                paperSize={batch.paper_size}
                loading={previewLoading}
                scale={batch.paper_size === "A4" ? 0.64 : 0.82}
              />
            </div>
          </section>

          {/* Right: Preflight QA Checklist + Export Actions */}
          <aside className="space-y-6">
            {preflight && (
              <section className="rounded-[10px] border border-[#E4DFD7] bg-white p-5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#14532D]" />
                  <h2 className="font-display text-xl font-semibold text-[#1B1917]">Preflight QA Checklist</h2>
                </div>
                <ul className="mt-4 space-y-2.5">
                  {preflight.checks.map((chk) => (
                    <li
                      key={chk.id}
                      className="flex items-start gap-2.5 rounded-md border border-[#E4DFD7] bg-[#FAF8F5] px-3 py-2.5 text-xs"
                    >
                      {chk.status === "pass" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                      )}
                      <div>
                        <div className="font-semibold text-[#1B1917]">{chk.label}</div>
                        <div className="mt-0.5 text-[#6B655E]">{chk.detail}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="rounded-[10px] border border-[#E4DFD7] bg-white p-5">
              <h2 className="font-display text-xl font-semibold text-[#1B1917]">Export Print Files</h2>
              <p className="mt-1 text-xs text-[#6B655E]">
                Paper layout: <strong className="text-[#1B1917]">{batch.paper_size}</strong> · Template:{" "}
                <strong className="text-[#1B1917]">{batch.template_id}</strong>
              </p>

              {/* Progress Bar (Native <progress> + polite live status) */}
              {job && (
                <div className="mt-4 rounded-md border border-[#E4DFD7] bg-[#FAF8F5] p-3.5">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#1B1917]">
                    <span role="status" aria-live="polite">
                      {job.status === "DONE"
                        ? "Export complete — download ready."
                        : job.status === "FAILED"
                          ? "Export failed."
                          : `Rendering ${job.progress_current} of ${job.progress_total} student card(s)…`}
                    </span>
                    <span className="tabular-nums text-[#6B655E]">
                      {job.progress_total > 0
                        ? `${Math.round((job.progress_current / job.progress_total) * 100)}%`
                        : "0%"}
                    </span>
                  </div>
                  <progress
                    className="studio-progress"
                    value={job.progress_current}
                    max={Math.max(1, job.progress_total)}
                    aria-label="PDF export progress"
                  />
                  {job.status === "DONE" && job.download_url && (
                    <a
                      href={job.download_url}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Click here if download did not start automatically</span>
                    </a>
                  )}
                </div>
              )}

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => void triggerExport("COMBINED_PDF")}
                  className="studio-transition flex w-full cursor-pointer items-center justify-between rounded-md bg-[#14532D] px-4 py-3 text-left text-white hover:bg-[#0F3F22] disabled:opacity-60"
                >
                  <div>
                    <div className="text-sm font-semibold">Download Combined PDF</div>
                    <div className="text-xs text-white/80">
                      {batch.paper_size === "A5_2UP"
                        ? "2-up A5 cards per landscape A4 sheet with cut guide"
                        : `PRINT_ALL_${batch.paper_size}.pdf (${students.length} locked pages)`}
                    </div>
                  </div>
                  <Printer className="h-5 w-5 shrink-0" />
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => void triggerExport("INDIVIDUAL_ZIP")}
                  className="studio-transition flex w-full cursor-pointer items-center justify-between rounded-md border border-[#14532D] bg-[#FAF8F5] px-4 py-3 text-left text-[#1B1917] hover:bg-white disabled:opacity-60"
                >
                  <div>
                    <div className="text-sm font-semibold">Download Individual PDFs (.zip)</div>
                    <div className="text-xs text-[#6B655E]">
                      Named <code className="text-[#1B1917]">Roll_Name.pdf</code> for WhatsApp + summary CSV
                    </div>
                  </div>
                  <FileArchive className="h-5 w-5 shrink-0 text-[#14532D]" />
                </button>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => void triggerExport("CSV")}
                  className="studio-transition flex w-full cursor-pointer items-center justify-between rounded-md border border-[#E4DFD7] bg-white px-4 py-2.5 text-left text-[#1B1917] hover:border-[#14532D] disabled:opacity-60"
                >
                  <div>
                    <div className="text-sm font-semibold">Download Class Merit Sheet (.csv)</div>
                    <div className="text-xs text-[#6B655E]">Ranked award & notice-board spreadsheet</div>
                  </div>
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#6B655E]" />
                </button>

                {currentStudent && (
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void triggerExport("SINGLE_PDF")}
                    className="studio-transition flex w-full cursor-pointer items-center justify-between rounded-md border border-[#E4DFD7] bg-white px-4 py-2.5 text-left text-[#1B1917] hover:border-[#14532D] disabled:opacity-60"
                  >
                    <div>
                      <div className="text-sm font-semibold">Download Single Student PDF</div>
                      <div className="text-xs text-[#6B655E]">
                        Only {currentStudent.student_name} (Roll {currentStudent.roll_no})
                      </div>
                    </div>
                    <FileText className="h-4 w-4 shrink-0 text-[#6B655E]" />
                  </button>
                )}
              </div>
            </section>
          </aside>
        </div>
      )}
    </StudioShell>
  );
}

export default function ExportStepPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F5]" />}>
      <ExportStepInner />
    </Suspense>
  );
}
