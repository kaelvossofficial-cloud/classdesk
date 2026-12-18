"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Edit3,
  Image as ImageIcon,
  Search,
  Upload,
  User,
  X,
} from "lucide-react";
import { StudioShell } from "@/components/StudioShell";
import { api, getActiveBatchId } from "@/lib/api";
import type { BatchRecord, StudentRecord } from "@/lib/types";

function StudentsStepInner() {
  const searchParams = useSearchParams();
  const batchId = searchParams.get("batch") || getActiveBatchId();

  const [batch, setBatch] = useState<BatchRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "missing_photo" | "absent_fail" | "top">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [matching, setMatching] = useState(false);
  const [matchResult, setMatchResult] = useState<{
    newly_matched: number;
    matched_count: number;
    missing_count: number;
    unused_count: number;
    unmatched_files: { filename: string; original_name: string; url: string }[];
  } | null>(null);
  const [assignStudentByFile, setAssignStudentByFile] = useState<Record<string, string>>({});

  // Native <dialog> Editor State
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [editRoll, setEditRoll] = useState("");
  const [editName, setEditName] = useState("");
  const [editFather, setEditFather] = useState("");
  const [editAtt, setEditAtt] = useState("");
  const [editRemarks, setEditRemarks] = useState("");
  const [editPosY, setEditPosY] = useState(15);
  const [editMarks, setEditMarks] = useState<Record<string, string | { theory?: string; practical?: string }>>({});
  const [savingStudent, setSavingStudent] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!batchId) {
      setLoading(false);
      return;
    }
    api
      .getBatch(batchId)
      .then((res) => setBatch(res))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load batch."))
      .finally(() => setLoading(false));
  }, [batchId]);

  const students = useMemo(() => batch?.students || [], [batch]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (filter === "missing_photo" && s.photo_path) return false;
      if (filter === "absent_fail" && s.status === "Pass") return false;
      if (filter === "top" && (!s.position || s.position > 5)) return false;
      if (q) {
        return (
          s.student_name.toLowerCase().includes(q) ||
          s.roll_no.toLowerCase().includes(q) ||
          (s.father_name || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, filter, searchQuery]);

  async function handleBulkPhotoUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !batchId) return;
    try {
      setMatching(true);
      setError(null);
      const res = await api.matchPhotos(batchId, Array.from(fileList));
      setMatchResult(res);
      const updated = await api.getBatch(batchId);
      setBatch(updated);
      setNotice(`Matched ${res.newly_matched} photo(s). ${res.missing_count} student(s) still without photos.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo matching failed.");
    } finally {
      setMatching(false);
    }
  }

  async function handleManualAssign(unmatchedFilename: string) {
    const targetStudentId = assignStudentByFile[unmatchedFilename];
    if (!targetStudentId || !batchId) return;
    try {
      await api.assignUnmatchedPhoto(targetStudentId, unmatchedFilename);
      const updated = await api.getBatch(batchId);
      setBatch(updated);
      setMatchResult((prev) =>
        prev
          ? {
              ...prev,
              matched_count: updated.matched_photo_count,
              missing_count: updated.missing_photo_count,
              unused_count: Math.max(0, prev.unused_count - 1),
              unmatched_files: prev.unmatched_files.filter((u) => u.filename !== unmatchedFilename),
            }
          : null
      );
      setNotice("Assigned photo to student.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign photo.");
    }
  }

  function openStudentModal(stu: StudentRecord) {
    setEditing(stu);
    setEditRoll(stu.roll_no);
    setEditName(stu.student_name);
    setEditFather(stu.father_name || "");
    setEditAtt(stu.attendance || "");
    setEditRemarks(stu.remarks || "");
    setEditPosY(stu.photo_position_y ?? 15);

    const normalizedMarks: Record<string, string | { theory?: string; practical?: string }> = {};
    for (const subj of batch?.subjects || []) {
      const val = stu.marks?.[subj.key];
      if (subj.has_practical) {
        const obj = typeof val === "object" && val !== null ? val : { theory: val ?? "", practical: "" };
        normalizedMarks[subj.key] = {
          theory: obj.theory !== undefined && obj.theory !== null ? String(obj.theory) : "",
          practical: obj.practical !== undefined && obj.practical !== null ? String(obj.practical) : "",
        };
      } else {
        normalizedMarks[subj.key] = val !== undefined && val !== null ? String(val) : "";
      }
    }
    setEditMarks(normalizedMarks);
    dialogRef.current?.showModal();
  }

  async function handleSinglePhotoUpload(file?: File) {
    if (!file || !editing || !batchId) return;
    try {
      setUploadingPhoto(true);
      const res = await api.uploadAsset("student_photo", file, { batch_id: batchId, student_id: editing.id });
      setEditing({ ...editing, photo_path: res.url });
      const refreshed = await api.getBatch(batchId);
      setBatch(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSaveStudent() {
    if (!editing) return;
    try {
      setSavingStudent(true);
      setError(null);
      const updated = await api.updateStudent(editing.id, {
        roll_no: editRoll,
        student_name: editName,
        father_name: editFather,
        attendance: editAtt,
        remarks: editRemarks,
        photo_position_y: editPosY,
        marks: editMarks,
      });
      setBatch(updated);
      dialogRef.current?.close();
      setNotice(`Saved changes for ${editName} and recalculated class positions.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update student.");
    } finally {
      setSavingStudent(false);
    }
  }

  return (
    <StudioShell
      currentStep={3}
      batchId={batchId}
      batchLabel={batch ? `${batch.class_name} · ${batch.title}` : null}
      title="Student Photos & Inline Marks Editor"
      subtitle="Upload a photo folder or ZIP to auto-match by Roll No or Name. Click any student row to fix marks, typos, or framing."
      actions={
        batch && (
          <Link
            href={`/studio/design?batch=${encodeURIComponent(batch.id)}`}
            className="studio-transition inline-flex items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F3F22]"
          >
            <span>Next: Pick Template</span>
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
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      {!batchId ? (
        <div className="rounded-[10px] border border-[#E4DFD7] bg-white p-8 text-center">
          <p className="text-sm text-[#6B655E]">No active batch selected. Upload a marks sheet first.</p>
          <Link href="/studio/upload" className="mt-4 inline-block rounded-md bg-[#14532D] px-4 py-2 text-sm font-semibold text-white">
            Go to Upload Sheet
          </Link>
        </div>
      ) : loading || !batch ? (
        <div className="h-80 animate-pulse rounded-[10px] border border-[#E4DFD7] bg-white" />
      ) : (
        <div className="space-y-6">
          {/* Bulk Photo Matcher Bar */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-[#E4DFD7] bg-white p-5">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E4DFD7] bg-[#FAF8F5] text-[#14532D]">
                <ImageIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1B1917]">Student Photo Auto-Matcher (Optional)</h2>
                <p className="mt-0.5 text-xs text-[#6B655E]">
                  Name files by Roll No (<code className="text-[#1B1917]">101.jpg</code>) or Student Name (
                  <code className="text-[#1B1917]">ali_raza.png</code>). Unmatched students receive a crisp initials box.
                </p>
                <div className="tabular-nums mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <span className="text-[#15803D]">Matched ({batch.matched_photo_count})</span>
                  <span className="text-[#B45309]">Missing ({batch.missing_photo_count})</span>
                  {matchResult && <span className="text-[#6B655E]">Unused Photos ({matchResult.unused_count})</span>}
                </div>
              </div>
            </div>

            <label className="studio-transition inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#14532D] bg-[#FAF8F5] px-4 py-2 text-sm font-semibold text-[#14532D] hover:bg-[#14532D] hover:text-white">
              <Upload className="h-4 w-4" />
              <span>{matching ? "Matching Photos…" : "Upload .ZIP or Multiple Photos"}</span>
              <input
                type="file"
                multiple
                accept=".zip,.jpg,.jpeg,.png,.webp"
                className="sr-only"
                onChange={(e) => void handleBulkPhotoUpload(e.target.files)}
              />
            </label>
          </section>

          {/* Unmatched Photos Manual Assign Drawer */}
          {matchResult && matchResult.unmatched_files.length > 0 && (
            <section className="rounded-[10px] border border-[#B45309]/30 bg-[#B45309]/[0.04] p-4">
              <h3 className="font-display text-base font-semibold text-[#1B1917]">
                Unmatched Photos ({matchResult.unmatched_files.length}) — Assign Manually
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {matchResult.unmatched_files.map((item) => (
                  <div key={item.filename} className="flex items-center gap-3 rounded-md border border-[#E4DFD7] bg-white p-2.5">
                    <img src={item.url} alt={item.original_name} className="h-12 w-10 rounded object-cover object-top" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#1B1917]">{item.original_name}</p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <select
                          aria-label={`Assign ${item.original_name} to student`}
                          value={assignStudentByFile[item.filename] || ""}
                          onChange={(e) =>
                            setAssignStudentByFile((prev) => ({ ...prev, [item.filename]: e.target.value }))
                          }
                          className="w-full rounded border border-[#D6D0C4] px-1.5 py-1 text-xs"
                        >
                          <option value="">Select student…</option>
                          {students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.roll_no} — {s.student_name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => void handleManualAssign(item.filename)}
                          className="shrink-0 cursor-pointer rounded bg-[#14532D] px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Link
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `All (${students.length})` },
                  { id: "missing_photo", label: `Missing Photo (${batch.missing_photo_count})` },
                  { id: "absent_fail", label: "Absent / Fail" },
                  { id: "top", label: "Top 5 Ranks" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold ${
                    filter === tab.id
                      ? "border-[#14532D] bg-[#14532D] text-white"
                      : "border-[#E4DFD7] bg-white text-[#6B655E] hover:border-[#14532D] hover:text-[#1B1917]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6B655E]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roll no or name…"
                aria-label="Search students"
                className="w-full rounded-md border border-[#D6D0C4] bg-white py-1.5 pl-9 pr-3 text-sm text-[#1B1917] focus:border-[#14532D] focus:outline-none"
              />
            </div>
          </div>

          {/* Sticky Scrollable Student Marks Table */}
          <div tabIndex={0} role="region" aria-labelledby="students-table-caption" className="table-scroll-region">
            <table>
              <caption id="students-table-caption" className="sr-only">
                Class student marks, computed ranks, and photo status
              </caption>
              <thead className="text-left text-[11px] text-[#6B655E]">
                <tr>
                  <th className="px-2 py-2.5 font-semibold">Photo</th>
                  <th className="px-2 py-2.5 font-semibold">Roll</th>
                  <th className="px-2 py-2.5 font-semibold">Student Name</th>
                  {batch.subjects.map((subj) => {
                    const shortMap: Record<string, string> = {
                      English: "Eng",
                      Urdu: "Urdu",
                      Mathematics: "Math",
                      Islamiyat: "Isl",
                      "Pakistan Studies": "Pak St",
                      Physics: "Phy",
                      Chemistry: "Chem",
                      "Computer Science": "Comp",
                      "General Science": "G.Sci",
                      "General Knowledge": "GK",
                    };
                    const shortLabel =
                      shortMap[subj.label] ||
                      (subj.label.length > 8 ? subj.label.slice(0, 7) + "…" : subj.label);
                    return (
                      <th key={subj.key} title={subj.label} className="whitespace-nowrap px-2 py-2.5 text-center font-semibold">
                        {shortLabel}
                      </th>
                    );
                  })}
                  <th className="px-2 py-2.5 text-right font-semibold">Total</th>
                  <th className="px-2 py-2.5 text-right font-semibold">%</th>
                  <th className="px-2 py-2.5 text-center font-semibold">Grade</th>
                  <th className="px-2 py-2.5 text-center font-semibold">Rank</th>
                  <th className="sticky right-0 z-10 border-l border-[#E4DFD7] bg-[#F4F1EA] px-2.5 py-2.5 text-right font-semibold">
                    Edit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD7] text-xs">
                {filteredStudents.map((stu) => (
                  <tr
                    key={stu.id}
                    onClick={() => openStudentModal(stu)}
                    className="cursor-pointer hover:bg-[#FAF8F5]"
                  >
                    <td className="px-2 py-2">
                      {stu.photo_path ? (
                        <img
                          src={stu.photo_path}
                          alt={stu.student_name}
                          style={{ objectPosition: `center ${stu.photo_position_y ?? 15}%` }}
                          className="h-8 w-6 rounded border border-[#E4DFD7] object-cover"
                        />
                      ) : (
                        <div className="flex h-8 w-6 items-center justify-center rounded border border-[#E4DFD7] bg-[#FAF8F5] text-[#6B655E]">
                          <User className="h-3 w-3" />
                        </div>
                      )}
                    </td>
                    <td className="tabular-nums px-2 py-2 font-semibold text-[#1B1917]">{stu.roll_no}</td>
                    <th scope="row" className="sticky-col px-2 py-2 text-left font-semibold text-[#1B1917]">
                      <div className="max-w-[145px] truncate">{stu.student_name}</div>
                      {stu.father_name && (
                        <div className="max-w-[145px] truncate text-[11px] font-normal text-[#6B655E]">
                          {stu.father_name}
                        </div>
                      )}
                    </th>
                    {stu.subject_results.map((sr) => (
                      <td key={sr.key} className="tabular-nums px-2 py-2 text-center">
                        {sr.kind === "ABSENT" ? (
                          <span className="rounded bg-[#B91C1C]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#B91C1C]">
                            ABS
                          </span>
                        ) : sr.kind === "MEDICAL" ? (
                          <span className="rounded bg-[#B45309]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                            MED
                          </span>
                        ) : (
                          <span className={sr.passed ? "text-[#1B1917]" : "font-semibold text-[#B91C1C]"}>
                            {sr.display_obtained}
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="tabular-nums px-2 py-2 text-right font-semibold text-[#1B1917]">
                      {stu.total_obtained}/{stu.total_max}
                    </td>
                    <td className="tabular-nums px-2 py-2 text-right font-semibold text-[#14532D]">
                      {stu.percentage.toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-center font-semibold">{stu.grade}</td>
                    <td className="tabular-nums px-2 py-2 text-center font-semibold text-[#B48420]">
                      {stu.position_label}
                    </td>
                    <td className="sticky right-0 border-l border-[#E4DFD7] bg-white px-2.5 py-2 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openStudentModal(stu);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#E4DFD7] bg-white px-2 py-1 text-[11px] font-semibold text-[#1B1917] hover:border-[#14532D]"
                      >
                        <Edit3 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Native <dialog> Inline Student Editor */}
      <dialog ref={dialogRef} className="editorial-dialog" aria-labelledby="edit-student-title" closedby="any">
        {editing && batch && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between border-b border-[#E4DFD7] px-6 py-4">
              <div>
                <h2 id="edit-student-title" className="font-display text-xl font-semibold text-[#1B1917]">
                  Edit Student — Roll #{editing.roll_no}
                </h2>
                <p className="text-xs text-[#6B655E]">Totals, percentage, grade, and class ranks update automatically on save.</p>
              </div>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close editor"
                className="cursor-pointer rounded p-1.5 text-[#6B655E] hover:bg-[#FAF8F5] hover:text-[#1B1917]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
              {/* Photo + Core Identity */}
              <div className="flex flex-wrap gap-5">
                <div className="flex flex-col items-center gap-2">
                  <div className="h-28 w-22 overflow-hidden rounded border border-[#D6D0C4] bg-[#FAF8F5]">
                    {editing.photo_path ? (
                      <img
                        src={editing.photo_path}
                        alt={editName}
                        style={{ objectPosition: `center ${editPosY}%` }}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#6B655E]">No Photo</div>
                    )}
                  </div>
                  <label className="cursor-pointer rounded border border-[#D6D0C4] bg-white px-2.5 py-1 text-xs font-semibold hover:border-[#14532D]">
                    {uploadingPhoto ? "Uploading…" : "Swap Photo"}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp"
                      className="sr-only"
                      onChange={(e) => void handleSinglePhotoUpload(e.target.files?.[0])}
                    />
                  </label>
                  {editing.photo_path && (
                    <label className="w-28 text-center text-[11px] text-[#6B655E]">
                      Face Crop Y: {editPosY}%
                      <input
                        type="range"
                        min={0}
                        max={80}
                        value={editPosY}
                        onChange={(e) => setEditPosY(Number(e.target.value))}
                        className="mt-1 w-full accent-[#14532D]"
                      />
                    </label>
                  )}
                </div>

                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#6B655E]">Student Name</label>
                    <input
                      type="text"
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="mt-1 w-full rounded border border-[#D6D0C4] px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B655E]">Father / Guardian Name</label>
                    <input
                      type="text"
                      value={editFather}
                      onChange={(e) => setEditFather(e.target.value)}
                      className="mt-1 w-full rounded border border-[#D6D0C4] px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B655E]">Roll No</label>
                    <input
                      type="text"
                      value={editRoll}
                      onChange={(e) => setEditRoll(e.target.value)}
                      className="tabular-nums mt-1 w-full rounded border border-[#D6D0C4] px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#6B655E]">Attendance</label>
                    <input
                      type="text"
                      value={editAtt}
                      onChange={(e) => setEditAtt(e.target.value)}
                      placeholder="175/180"
                      className="tabular-nums mt-1 w-full rounded border border-[#D6D0C4] px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Marks Grid */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B655E]">
                  Subject Marks (type A for Absent, M for Medical, blank for Elective)
                </h3>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  {batch.subjects.map((subj) => {
                    const val = editMarks[subj.key];
                    return (
                      <div key={subj.key} className="rounded border border-[#E4DFD7] bg-[#FAF8F5] p-2.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#1B1917]">
                          <span>{subj.label}</span>
                          <span className="tabular-nums text-[#6B655E]">Max {subj.max_marks}</span>
                        </div>
                        {subj.has_practical && typeof val === "object" ? (
                          <div className="mt-1.5 grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={val.theory ?? ""}
                              placeholder={`Theory (${subj.theory_max || ""})`}
                              onChange={(e) =>
                                setEditMarks((prev) => ({
                                  ...prev,
                                  [subj.key]: { ...(prev[subj.key] as object), theory: e.target.value },
                                }))
                              }
                              className="tabular-nums w-full rounded border border-[#D6D0C4] bg-white px-2 py-1 text-xs"
                            />
                            <input
                              type="text"
                              value={val.practical ?? ""}
                              placeholder={`Prac (${subj.practical_max || ""})`}
                              onChange={(e) =>
                                setEditMarks((prev) => ({
                                  ...prev,
                                  [subj.key]: { ...(prev[subj.key] as object), practical: e.target.value },
                                }))
                              }
                              className="tabular-nums w-full rounded border border-[#D6D0C4] bg-white px-2 py-1 text-xs"
                            />
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={typeof val === "string" ? val : ""}
                            onChange={(e) => setEditMarks((prev) => ({ ...prev, [subj.key]: e.target.value }))}
                            className="tabular-nums mt-1.5 w-full rounded border border-[#D6D0C4] bg-white px-2.5 py-1 text-xs"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B655E]">Class Teacher Remarks</label>
                <textarea
                  rows={2}
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  className="mt-1 w-full rounded border border-[#D6D0C4] px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#E4DFD7] bg-[#FAF8F5] px-6 py-3.5">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="cursor-pointer rounded-md border border-[#D6D0C4] bg-white px-4 py-2 text-xs font-semibold text-[#1B1917]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSaveStudent()}
                disabled={savingStudent}
                className="cursor-pointer rounded-md bg-[#14532D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F3F22] disabled:opacity-60"
              >
                {savingStudent ? "Saving…" : "Save & Recalculate"}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </StudioShell>
  );
}

export default function StudentsStepPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F5]" />}>
      <StudentsStepInner />
    </Suspense>
  );
}
