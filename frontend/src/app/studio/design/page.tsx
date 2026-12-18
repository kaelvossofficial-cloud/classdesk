"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { CardIframePreview } from "@/components/CardIframePreview";
import { StudioShell } from "@/components/StudioShell";
import { api, getActiveBatchId } from "@/lib/api";
import type { BatchOptions, BatchRecord, TemplateMeta } from "@/lib/types";

function DesignStepInner() {
  const searchParams = useSearchParams();
  const batchId = searchParams.get("batch") || getActiveBatchId();

  const [batch, setBatch] = useState<BatchRecord | null>(null);
  const [templates, setTemplates] = useState<TemplateMeta[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [autoRemarking, setAutoRemarking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!batchId) {
      setLoading(false);
      return;
    }
    Promise.all([api.getBatch(batchId), api.getTemplates()])
      .then(([b, t]) => {
        setBatch(b);
        setTemplates(t.templates);
        if (b.students && b.students.length > 0) {
          setSelectedStudentId(b.students[0].id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load template studio."))
      .finally(() => setLoading(false));
  }, [batchId]);

  useEffect(() => {
    if (!batch || !selectedStudentId) return;
    let cancelled = false;
    setPreviewLoading(true);
    api
      .fetchPreviewHtml(batch.id, selectedStudentId)
      .then((html) => {
        if (!cancelled) setPreviewHtml(html);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to render preview.");
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [batch, selectedStudentId]);

  async function patchBatch(payload: Record<string, unknown>) {
    if (!batch) return;
    try {
      setSaving(true);
      setError(null);
      const updated = await api.updateBatch(batch.id, payload);
      setBatch(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save design changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAutoRemarks() {
    if (!batch) return;
    try {
      setAutoRemarking(true);
      const updated = await api.autoRemarks(batch.id);
      setBatch(updated);
      setNotice("Generated tier-based remarks for every student in this class.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate remarks.");
    } finally {
      setAutoRemarking(false);
    }
  }

  const activeTemplate = templates.find((t) => t.id === batch?.template_id) || templates[0];

  function toggleOption(key: keyof BatchOptions) {
    if (!batch) return;
    void patchBatch({ options: { ...batch.options, [key]: !batch.options[key] } });
  }

  return (
    <StudioShell
      currentStep={4}
      batchId={batchId}
      batchLabel={batch ? `${batch.class_name} · ${batch.title}` : null}
      title="Pick a Template & Customize"
      subtitle="Live preview powered by your real student #1 data. Choose paper size, school accent palette, and print visibility."
      actions={
        batch && (
          <Link
            href={`/studio/export?batch=${encodeURIComponent(batch.id)}`}
            className="studio-transition inline-flex items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22]"
          >
            <span>Next: Preview & Bulk Export</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        )
      }
    >
      {error && (
        <div role="alert" className="mb-5 rounded-md border border-[#B91C1C]/25 bg-[#B91C1C]/[0.06] px-4 py-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="mb-5 flex items-center gap-2 rounded-md border border-[#15803D]/25 bg-[#15803D]/[0.07] px-4 py-2.5 text-sm text-[#15803D]">
          <Check className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {!batchId ? (
        <div className="rounded-[10px] border border-[#E4DFD7] bg-white p-8 text-center">
          <p className="text-sm text-[#6B655E]">Select or upload a class batch before designing cards.</p>
          <Link href="/studio/upload" className="mt-4 inline-block rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white">
            Upload Sheet
          </Link>
        </div>
      ) : loading || !batch ? (
        <div className="h-96 animate-pulse rounded-[10px] border border-[#E4DFD7] bg-white" />
      ) : (
        <div className="space-y-6">
          {/* 6 Template Gallery */}
          <section>
            <h2 className="font-display text-lg font-semibold text-[#1B1917]">Select Result Card Template</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((tpl) => {
                const selected = batch.template_id === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => void patchBatch({ template_id: tpl.id, accent_hex: tpl.default_accent })}
                    className={`studio-transition flex cursor-pointer items-start gap-3.5 rounded-[10px] border p-3.5 text-left ${
                      selected
                        ? "border-[#14532D] bg-white ring-1 ring-[#14532D]"
                        : "border-[#E4DFD7] bg-white hover:border-[#14532D]"
                    }`}
                  >
                    <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded border border-[#E4DFD7] bg-white">
                      {tpl.frame_file ? (
                        <img
                          src={`/templates/${tpl.frame_file}`}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : tpl.strip_file ? (
                        <div className="flex h-full w-full flex-col bg-white p-1.5">
                          <img src={`/templates/${tpl.strip_file}`} alt="" className="h-2.5 w-full object-cover" />
                          <div className="mt-1.5 h-1 w-3/4 bg-[#2C3539]" />
                          <div className="mt-1 h-px w-full bg-[#E4DFD7]" />
                          <div className="mt-1 h-px w-full bg-[#E4DFD7]" />
                        </div>
                      ) : (
                        <div className="flex h-full w-full flex-col justify-between border border-[#1B1917] bg-white p-1.5">
                          <div className="h-1.5 w-full border-b border-[#1B1917]" />
                          <div className="h-6 border border-[#1B1917]/40" />
                          <div className="h-1 w-1/2 bg-[#1B1917]" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-[#1B1917]">{tpl.name}</h3>
                        {selected && (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#14532D] text-white">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-[#B48420]">{tpl.audience}</p>
                      <p className="mt-1 text-xs leading-snug text-[#6B655E]">{tpl.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Live Preview + Controls */}
          <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            <section className="rounded-[10px] border border-[#E4DFD7] bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E4DFD7] pb-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#1B1917]">Live Paper Preview</h2>
                  <p className="text-xs text-[#6B655E]">Exact print layout with bundled fonts and student marks.</p>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="preview-student-select" className="text-xs font-semibold text-[#6B655E]">
                    Student:
                  </label>
                  <select
                    id="preview-student-select"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="rounded border border-[#D6D0C4] bg-white px-2.5 py-1 text-xs font-medium text-[#1B1917]"
                  >
                    {(batch.students || []).map((s) => (
                      <option key={s.id} value={s.id}>
                        Roll {s.roll_no} — {s.student_name} ({s.percentage.toFixed(1)}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-center overflow-x-auto py-2">
                <CardIframePreview
                  html={previewHtml}
                  paperSize={batch.paper_size}
                  loading={previewLoading || saving}
                  scale={batch.paper_size === "A4" ? 0.65 : 0.84}
                />
              </div>
            </section>

            {/* Right Customization Controls */}
            <aside className="space-y-5 rounded-[10px] border border-[#E4DFD7] bg-white p-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B655E]">Paper Size</h3>
                <div className="mt-2 grid grid-cols-1 gap-2">
                  {(
                    [
                      { id: "A4", label: "A4 Portrait (Full Page)" },
                      { id: "A5", label: "A5 / Half-A4 Portrait" },
                      { id: "A5_2UP", label: "2-Up A5 on A4 (Cut Guide)" },
                    ] as const
                  ).map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => void patchBatch({ paper_size: sz.id })}
                      className={`studio-transition flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-xs font-semibold ${
                        batch.paper_size === sz.id
                          ? "border-[#14532D] bg-[#14532D] text-white"
                          : "border-[#E4DFD7] bg-[#FAF8F5] text-[#1B1917] hover:border-[#14532D]"
                      }`}
                    >
                      <span>{sz.label}</span>
                      {batch.paper_size === sz.id && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              </div>

              {activeTemplate && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B655E]">Accent Color Palette</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {activeTemplate.palettes.map((pal) => (
                      <button
                        key={pal.hex}
                        type="button"
                        onClick={() => void patchBatch({ accent_hex: pal.hex })}
                        title={pal.name}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                          batch.accent_hex.toLowerCase() === pal.hex.toLowerCase()
                            ? "border-[#1B1917] bg-[#FAF8F5] font-semibold"
                            : "border-[#E4DFD7] bg-white"
                        }`}
                      >
                        <span className="h-3.5 w-3.5 rounded-sm border border-black/15" style={{ background: pal.hex }} />
                        <span>{pal.name}</span>
                      </button>
                    ))}
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#E4DFD7] px-2 py-1 text-xs">
                      <span>Custom</span>
                      <input
                        type="color"
                        value={batch.accent_hex}
                        onChange={(e) => void patchBatch({ accent_hex: e.target.value })}
                        className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                      />
                    </label>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B655E]">Typography Preset</h3>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "classic", label: "Classic" },
                      { id: "modern", label: "Modern" },
                      { id: "friendly", label: "Friendly" },
                    ] as const
                  ).map((tp) => (
                    <button
                      key={tp.id}
                      type="button"
                      onClick={() => void patchBatch({ options: { ...batch.options, typography: tp.id } })}
                      className={`cursor-pointer rounded-md border py-1.5 text-xs font-semibold ${
                        batch.options.typography === tp.id
                          ? "border-[#14532D] bg-[#14532D] text-white"
                          : "border-[#E4DFD7] bg-[#FAF8F5] text-[#1B1917]"
                      }`}
                    >
                      {tp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B655E]">Card Elements & Ink Mode</h3>
                <div className="mt-2 space-y-2">
                  {(
                    [
                      { key: "show_photo", label: "Show Student Photo" },
                      { key: "show_rank", label: "Show Class Position / Rank" },
                      { key: "show_attendance", label: "Show Attendance" },
                      { key: "show_remarks", label: "Show Teacher Remarks" },
                      { key: "show_grading_key", label: "Show Grading Key Strip" },
                      { key: "show_urdu_header", label: "Show Bilingual Urdu Title" },
                      { key: "show_signatures", label: "Show Teacher & Principal Signatures" },
                      { key: "ink_saver", label: "Ink-Saver Print Mode (80% less toner)" },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between rounded border border-[#E4DFD7] bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#1B1917]"
                    >
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(batch.options[item.key])}
                        onChange={() => toggleOption(item.key)}
                        className="h-4 w-4 accent-[#14532D]"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E4DFD7] pt-4">
                <button
                  type="button"
                  onClick={() => void handleAutoRemarks()}
                  disabled={autoRemarking}
                  className="studio-transition flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[#D6D0C4] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1B1917] hover:border-[#14532D] disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#B48420]" />
                  <span>{autoRemarking ? "Generating Remarks…" : "Auto-Fill Teacher Remarks by Tier"}</span>
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}
    </StudioShell>
  );
}

export default function DesignStepPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F5]" />}>
      <DesignStepInner />
    </Suspense>
  );
}
