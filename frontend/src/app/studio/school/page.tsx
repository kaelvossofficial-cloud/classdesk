"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, Plus, Trash2, Upload } from "lucide-react";
import { StudioShell } from "@/components/StudioShell";
import { api, getActiveBatchId } from "@/lib/api";
import type { GradingPreset, GradingTier, SchoolProfile } from "@/lib/types";

function SchoolStepInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const batchId = searchParams.get("batch") || getActiveBatchId();

  const [profile, setProfile] = useState<SchoolProfile | null>(null);
  const [presets, setPresets] = useState<GradingPreset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getSchoolProfile(), api.getGradingPresets()])
      .then(([p, g]) => {
        setProfile(p);
        setPresets(g.presets);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load school settings."))
      .finally(() => setLoading(false));
  }, []);

  async function handleAssetUpload(kind: "logo" | "teacher_sig" | "principal_sig", file?: File) {
    if (!file || !profile) return;
    try {
      setUploadingKind(kind);
      setError(null);
      const res = await api.uploadAsset(kind, file);
      setProfile({
        ...profile,
        logo_path: kind === "logo" ? res.url : profile.logo_path,
        teacher_sig_path: kind === "teacher_sig" ? res.url : profile.teacher_sig_path,
        principal_sig_path: kind === "principal_sig" ? res.url : profile.principal_sig_path,
      });
      setNotice("Asset uploaded and saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingKind(null);
    }
  }

  function applyPreset(preset: GradingPreset) {
    if (!profile) return;
    setProfile({ ...profile, grading_scale: preset.scale.map((t) => ({ ...t })) });
    setNotice(`Applied ${preset.name} grading scale.`);
  }

  function updateTier(index: number, field: keyof GradingTier, value: string | number) {
    if (!profile) return;
    const next = profile.grading_scale.map((t, i) => (i === index ? { ...t, [field]: value } : t));
    setProfile({ ...profile, grading_scale: next });
  }

  async function handleSave(goNext: boolean) {
    if (!profile) return;
    if (!profile.name.trim()) {
      setError("School name is required.");
      return;
    }
    try {
      setSaving(true);
      setError(null);
      const saved = await api.updateSchoolProfile(profile);
      setProfile(saved);
      setNotice("School branding and grading scale saved.");
      if (goNext) {
        router.push(batchId ? `/studio/upload?batch=${encodeURIComponent(batchId)}` : "/studio/upload");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save school info.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <StudioShell
      currentStep={1}
      batchId={batchId}
      title="School Info & Official Branding"
      subtitle="Configure your school crest, bilingual Urdu title, teacher & principal signatures, and grading rules once."
      actions={
        <>
          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={saving || !profile}
            className="studio-transition cursor-pointer rounded-md border border-[#D6D0C4] bg-white px-4 py-2 text-sm font-semibold text-[#1B1917] hover:border-[#14532D] disabled:opacity-60"
          >
            {saving ? "Saving…" : "Save Changes"}
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={saving || !profile}
            className="studio-transition inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60"
          >
            <span>Next: Upload Sheet</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </>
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

      {loading || !profile ? (
        <div className="h-80 animate-pulse rounded-[10px] border border-[#E4DFD7] bg-white" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Left Column: School Identity & Signatures */}
          <div className="space-y-6">
            <section className="rounded-[10px] border border-[#E4DFD7] bg-white p-6">
              <h2 className="font-display text-xl font-semibold text-[#1B1917]">School Identity</h2>
              <p className="mt-1 text-xs text-[#6B655E]">Printed at the top of every report card.</p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="school-name" className="block text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
                    School Name *
                  </label>
                  <input
                    id="school-name"
                    type="text"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    placeholder="e.g., Bright Future Grammar School"
                    className="mt-1.5 w-full rounded-md border border-[#D6D0C4] bg-white px-3 py-2 text-sm text-[#1B1917] focus:border-[#14532D] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="school-tagline" className="block text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
                    Campus / Motto Tagline
                  </label>
                  <input
                    id="school-tagline"
                    type="text"
                    value={profile.tagline}
                    onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
                    placeholder="Excellence in Character & Scholarship"
                    className="mt-1.5 w-full rounded-md border border-[#D6D0C4] bg-white px-3 py-2 text-sm text-[#1B1917] focus:border-[#14532D] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="school-phone" className="block text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
                    Phone Number
                  </label>
                  <input
                    id="school-phone"
                    type="text"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="+92 49 2764510"
                    className="mt-1.5 w-full rounded-md border border-[#D6D0C4] bg-white px-3 py-2 text-sm text-[#1B1917] focus:border-[#14532D] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="school-address" className="block text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
                    Campus Address
                  </label>
                  <input
                    id="school-address"
                    type="text"
                    value={profile.address}
                    onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                    placeholder="Circular Road, Model Town, Kasur"
                    className="mt-1.5 w-full rounded-md border border-[#D6D0C4] bg-white px-3 py-2 text-sm text-[#1B1917] focus:border-[#14532D] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="school-urdu" className="block text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
                    Optional Urdu / Bilingual Header
                  </label>
                  <input
                    id="school-urdu"
                    type="text"
                    dir="rtl"
                    value={profile.urdu_title}
                    onChange={(e) => setProfile({ ...profile, urdu_title: e.target.value })}
                    placeholder="برائٹ فیوچر گرامر اسکول — تعلیمی نتیجہ کارڈ"
                    className="font-urdu mt-1.5 w-full rounded-md border border-[#D6D0C4] bg-white px-3 py-2 text-base text-[#1B1917] focus:border-[#14532D] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Logo & Signatures */}
            <section className="rounded-[10px] border border-[#E4DFD7] bg-white p-6">
              <h2 className="font-display text-xl font-semibold text-[#1B1917]">Crest & Signatures</h2>
              <p className="mt-1 text-xs text-[#6B655E]">
                Upload transparent PNG or crisp JPG files. Previewed directly on white print paper.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {(
                  [
                    { kind: "logo", label: "School Crest / Logo", path: profile.logo_path },
                    { kind: "teacher_sig", label: "Class Teacher Sig", path: profile.teacher_sig_path },
                    { kind: "principal_sig", label: "Principal Sig", path: profile.principal_sig_path },
                  ] as const
                ).map((item) => (
                  <div key={item.kind} className="flex flex-col justify-between rounded-[8px] border border-[#E4DFD7] bg-[#FAF8F5] p-3.5">
                    <span className="text-xs font-semibold text-[#1B1917]">{item.label}</span>
                    <div className="my-3 flex h-24 items-center justify-center rounded border border-[#E4DFD7] bg-white p-2">
                      {item.path ? (
                        <img
                          src={item.path}
                          alt={item.label}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-xs text-[#6B655E]">Not uploaded</span>
                      )}
                    </div>
                    <label className="studio-transition inline-flex cursor-pointer items-center justify-center gap-1.5 rounded border border-[#D6D0C4] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B1917] hover:border-[#14532D]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploadingKind === item.kind ? "Uploading…" : "Choose Image"}</span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.svg"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          void handleAssetUpload(item.kind, f);
                        }}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column: Grading Scale & Presets */}
          <section className="rounded-[10px] border border-[#E4DFD7] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1B1917]">Grading Scale & Thresholds</h2>
                <p className="mt-1 text-xs text-[#6B655E]">Choose a board preset or adjust minimum percentages.</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setProfile({
                    ...profile,
                    grading_scale: [
                      ...profile.grading_scale,
                      { grade: "New", min: 50, gpa: 2.0, remark: "Good effort." },
                    ],
                  })
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D6D0C4] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-semibold text-[#1B1917] hover:border-[#14532D]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Tier</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="studio-transition cursor-pointer rounded-md border border-[#E4DFD7] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1B1917] hover:border-[#14532D] hover:bg-white"
                >
                  {preset.name}
                </button>
              ))}
            </div>

            <div className="mt-5 overflow-x-auto rounded-[8px] border border-[#E4DFD7]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4DFD7] bg-[#FAF8F5] text-[#6B655E]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Grade</th>
                    <th className="px-3 py-2 font-semibold">Min %</th>
                    <th className="px-3 py-2 font-semibold">GPA</th>
                    <th className="px-3 py-2 font-semibold">Default Remark</th>
                    <th className="px-2 py-2" aria-label="Remove tier" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4DFD7]">
                  {profile.grading_scale.map((tier, idx) => (
                    <tr key={idx}>
                      <td className="px-2 py-2">
                        <input
                          type="text"
                          value={tier.grade}
                          aria-label={`Grade tier ${idx + 1}`}
                          onChange={(e) => updateTier(idx, "grade", e.target.value)}
                          className="w-14 rounded border border-[#D6D0C4] px-2 py-1 text-xs font-semibold text-[#1B1917]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          value={tier.min}
                          aria-label={`Minimum percentage for ${tier.grade}`}
                          onChange={(e) => updateTier(idx, "min", Number(e.target.value))}
                          className="tabular-nums w-16 rounded border border-[#D6D0C4] px-2 py-1 text-xs text-[#1B1917]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="number"
                          step="0.1"
                          value={tier.gpa}
                          aria-label={`GPA for ${tier.grade}`}
                          onChange={(e) => updateTier(idx, "gpa", Number(e.target.value))}
                          className="tabular-nums w-16 rounded border border-[#D6D0C4] px-2 py-1 text-xs text-[#1B1917]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          type="text"
                          value={tier.remark}
                          aria-label={`Default remark for ${tier.grade}`}
                          onChange={(e) => updateTier(idx, "remark", e.target.value)}
                          className="w-full min-w-[160px] rounded border border-[#D6D0C4] px-2 py-1 text-xs text-[#1B1917]"
                        />
                      </td>
                      <td className="px-2 py-2">
                        <button
                          type="button"
                          onClick={() =>
                            setProfile({
                              ...profile,
                              grading_scale: profile.grading_scale.filter((_, i) => i !== idx),
                            })
                          }
                          aria-label={`Remove ${tier.grade}`}
                          className="cursor-pointer rounded p-1 text-[#6B655E] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </StudioShell>
  );
}

export default function SchoolStepPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F5]" />}>
      <SchoolStepInner />
    </Suspense>
  );
}
