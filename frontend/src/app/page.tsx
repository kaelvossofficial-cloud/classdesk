"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  FolderOpen,
  Printer,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api, setActiveBatchId } from "@/lib/api";
import type { BatchRecord, SchoolProfile } from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [school, setSchool] = useState<SchoolProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    try {
      setError(null);
      const [bRes, sRes] = await Promise.all([api.listBatches(), api.getSchoolProfile()]);
      setBatches(bRes.batches);
      setSchool(sRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load ClassDesk workspace.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  async function handleTrySample() {
    try {
      setDemoLoading(true);
      setError(null);
      const created = await api.createDemoBatch();
      setActiveBatchId(created.id);
      router.push(`/studio/design?batch=${encodeURIComponent(created.id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate sample class.");
      setDemoLoading(false);
    }
  }

  async function handleDeleteBatch(batchId: string) {
    try {
      await api.deleteBatch(batchId);
      setBatches((prev) => prev.filter((b) => b.id !== batchId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete batch.");
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1B1917]">
      <header className="border-b border-[#E4DFD7] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <BookOpenCheck className="h-6 w-6 text-[#14532D]" />
            <div>
              <span className="font-display text-xl font-semibold text-[#1B1917]">ClassDesk</span>
              <span className="ml-3 text-xs text-[#6B655E]">Editorial Result Card Studio</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/studio/school"
              className="studio-transition inline-flex items-center gap-2 rounded-md border border-[#E4DFD7] bg-white px-3.5 py-2 text-sm font-medium text-[#1B1917] hover:border-[#14532D]"
            >
              <Building2 className="h-4 w-4 text-[#6B655E]" />
              <span>{school ? school.name : "School Settings"}</span>
            </Link>
            <Link
              href="/studio/upload"
              className="studio-transition inline-flex items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22]"
            >
              <span>New Result Batch</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-6 py-10">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-[#B91C1C]/25 bg-[#B91C1C]/[0.06] px-4 py-3 text-sm text-[#B91C1C]"
          >
            {error}
          </div>
        )}

        {/* Editorial Hero */}
        <section className="grid gap-8 rounded-[10px] border border-[#E4DFD7] bg-white p-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#B48420]">
              Print-Shop Ready · Under 3 Minutes
            </p>
            <h1 className="font-display mt-2 text-4xl font-semibold leading-[1.12] text-[#1B1917]">
              Turn any messy class marks sheet into framed, print-ready result cards.
            </h1>
            <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-[#6B655E]">
              Upload your Excel or CSV marks register and student photos, inspect ties and absent markers automatically,
              choose from six illustrated or ceremonial print templates, and export combined A4 or individual A5 PDFs in
              one clean ZIP.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/studio/school"
                className="studio-transition inline-flex items-center gap-2 rounded-md bg-[#14532D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F3F22]"
              >
                <span>Start New Class Batch</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleTrySample}
                disabled={demoLoading}
                className="studio-transition inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#D6D0C4] bg-[#FAF8F5] px-4 py-2.5 text-sm font-semibold text-[#1B1917] hover:border-[#14532D] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4 text-[#B48420]" />
                <span>{demoLoading ? "Creating 40 Sample Cards…" : "Try With 40 Sample Students"}</span>
              </button>
            </div>
          </div>

          {/* Calm 3-Step Summary */}
          <div className="flex flex-col justify-between gap-4 rounded-[8px] border border-[#E4DFD7] bg-[#FAF8F5] p-5">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#E4DFD7] bg-white text-xs font-semibold text-[#14532D]">
                  1
                </span>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#1B1917]">Save School Identity Once</h2>
                  <p className="text-xs text-[#6B655E]">
                    Crest, optional Urdu title, class teacher & principal signatures, and board grading presets.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#E4DFD7] bg-white text-xs font-semibold text-[#14532D]">
                  2
                </span>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#1B1917]">Drop Excel + Student Photos</h2>
                  <p className="text-xs text-[#6B655E]">
                    Smart column mapping handles <code className="text-[#1B1917]">A</code>/absent, ties (1st, 2nd, 2nd, 4th), and inline edits.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#E4DFD7] bg-white text-xs font-semibold text-[#14532D]">
                  3
                </span>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#1B1917]">Pick Template & Bulk Export</h2>
                  <p className="text-xs text-[#6B655E]">
                    Every card stays strictly 1 page across A4, A5, and 2-up cut sheets plus ranked CSV merit lists.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4DFD7] pt-3 text-xs text-[#6B655E]">
              <span>Founding School Plan: <strong className="text-[#1B1917]">PKR 3,000/mo</strong></span>
              <span>Per-Term Pass: <strong className="text-[#1B1917]">PKR 4,500/term</strong></span>
            </div>
          </div>
        </section>

        {/* Recent Batches */}
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#1B1917]">Recent Result Batches</h2>
              <p className="text-sm text-[#6B655E]">Resume editing marks, swap a template, or re-export corrected cards.</p>
            </div>
            <Link
              href="/studio/upload"
              className="text-sm font-semibold text-[#14532D] hover:underline"
            >
              + Upload another sheet
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 animate-pulse rounded-[8px] border border-[#E4DFD7] bg-white" />
              ))}
            </div>
          ) : batches.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-[#D6D0C4] bg-white px-6 py-12 text-center">
              <FileSpreadsheet className="h-9 w-9 text-[#6B655E]" />
              <h3 className="font-display mt-3 text-xl font-semibold text-[#1B1917]">No result batches yet</h3>
              <p className="mt-1 max-w-md text-sm text-[#6B655E]">
                Upload your first marks register or load the 40-student sample class to explore all six templates.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/studio/upload"
                  className="rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22]"
                >
                  Upload Marks Sheet
                </Link>
                <button
                  type="button"
                  onClick={handleTrySample}
                  disabled={demoLoading}
                  className="cursor-pointer rounded-md border border-[#E4DFD7] bg-[#FAF8F5] px-4 py-2 text-sm font-semibold text-[#1B1917] hover:border-[#14532D]"
                >
                  Try With 40 Sample Students
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#E4DFD7] rounded-[10px] border border-[#E4DFD7] bg-white">
              {batches.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-lg font-semibold text-[#1B1917]">{b.class_name}</h3>
                      <span className="text-sm text-[#6B655E]">· {b.title}</span>
                      {b.session_label && (
                        <span className="tabular-nums rounded border border-[#E4DFD7] bg-[#FAF8F5] px-2 py-0.5 text-xs text-[#6B655E]">
                          {b.session_label}
                        </span>
                      )}
                    </div>
                    <div className="tabular-nums mt-1.5 flex flex-wrap items-center gap-4 text-xs text-[#6B655E]">
                      <span>{b.student_count} students</span>
                      <span>{b.subjects.length} subjects</span>
                      <span className="inline-flex items-center gap-1 text-[#15803D]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {b.matched_photo_count} photos matched
                      </span>
                      <span>
                        Template: <strong className="text-[#1B1917]">{b.template_id}</strong> ({b.paper_size})
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/studio/students?batch=${encodeURIComponent(b.id)}`}
                      onClick={() => setActiveBatchId(b.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E4DFD7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B1917] hover:border-[#14532D]"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>Edit Marks & Photos</span>
                    </Link>
                    <Link
                      href={`/studio/design?batch=${encodeURIComponent(b.id)}`}
                      onClick={() => setActiveBatchId(b.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E4DFD7] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B1917] hover:border-[#14532D]"
                    >
                      <span>Templates</span>
                    </Link>
                    <Link
                      href={`/studio/export?batch=${encodeURIComponent(b.id)}`}
                      onClick={() => setActiveBatchId(b.id)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3F22]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Export PDFs</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteBatch(b.id)}
                      aria-label={`Delete batch ${b.class_name}`}
                      className="cursor-pointer rounded-md border border-transparent p-1.5 text-[#6B655E] hover:border-[#B91C1C]/30 hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
