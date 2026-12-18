import type {
  BatchRecord,
  ExportJobStatus,
  GradingPreset,
  ParsedSheetResponse,
  PreflightReport,
  SchoolProfile,
  TemplateMeta,
} from "./types";

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) {
        message = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
      }
    } catch {
      // ignore non-json body
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export function getActiveBatchId(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("batch");
  if (fromQuery) {
    window.localStorage.setItem("classdesk_active_batch", fromQuery);
    return fromQuery;
  }
  return window.localStorage.getItem("classdesk_active_batch");
}

export function setActiveBatchId(batchId: string | null): void {
  if (typeof window === "undefined") return;
  if (batchId) {
    window.localStorage.setItem("classdesk_active_batch", batchId);
  } else {
    window.localStorage.removeItem("classdesk_active_batch");
  }
}

export const api = {
  getSchoolProfile: () => apiFetch<SchoolProfile>("/api/school-profile"),
  updateSchoolProfile: (payload: Partial<SchoolProfile>) =>
    apiFetch<SchoolProfile>("/api/school-profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  getGradingPresets: () => apiFetch<{ presets: GradingPreset[] }>("/api/grading-presets"),
  getTemplates: () => apiFetch<{ templates: TemplateMeta[] }>("/api/templates"),

  uploadAsset: async (
    kind: "logo" | "teacher_sig" | "principal_sig" | "student_photo",
    file: File,
    opts?: { batch_id?: string; student_id?: string }
  ): Promise<{ url: string }> => {
    const fd = new FormData();
    fd.append("kind", kind);
    if (opts?.batch_id) fd.append("batch_id", opts.batch_id);
    if (opts?.student_id) fd.append("student_id", opts.student_id);
    fd.append("file", file);
    return apiFetch<{ url: string }>("/api/assets/upload", { method: "POST", body: fd });
  },

  listBatches: () => apiFetch<{ batches: BatchRecord[] }>("/api/batches"),
  getBatch: (batchId: string) => apiFetch<BatchRecord>(`/api/batches/${batchId}`),
  deleteBatch: (batchId: string) => apiFetch<{ deleted: boolean }>(`/api/batches/${batchId}`, { method: "DELETE" }),

  parseSheet: async (file: File): Promise<ParsedSheetResponse> => {
    const fd = new FormData();
    fd.append("file", file);
    return apiFetch<ParsedSheetResponse>("/api/batches/parse-sheet", { method: "POST", body: fd });
  },

  createBatch: (payload: {
    title: string;
    class_name: string;
    session_label: string;
    mapping: ParsedSheetResponse["proposed_mapping"];
    rows: Record<string, string>[];
  }) =>
    apiFetch<BatchRecord>("/api/batches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  updateBatch: (batchId: string, payload: Record<string, unknown>) =>
    apiFetch<BatchRecord>(`/api/batches/${batchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  matchPhotos: async (batchId: string, files: File[]) => {
    const fd = new FormData();
    for (const f of files) {
      fd.append("files", f);
    }
    return apiFetch<{
      newly_matched: number;
      matched_count: number;
      missing_count: number;
      unused_count: number;
      unmatched_files: { filename: string; original_name: string; url: string }[];
    }>(`/api/batches/${batchId}/match-photos`, { method: "POST", body: fd });
  },

  assignUnmatchedPhoto: (studentId: string, unmatchedFilename: string) =>
    apiFetch<{ student_id: string; photo_path: string }>(`/api/students/${studentId}/assign-photo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unmatched_filename: unmatchedFilename }),
    }),

  updateStudent: (studentId: string, payload: Record<string, unknown>) =>
    apiFetch<BatchRecord>(`/api/students/${studentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  autoRemarks: (batchId: string) =>
    apiFetch<BatchRecord>(`/api/batches/${batchId}/auto-remarks`, { method: "POST" }),

  getPreflight: (batchId: string) => apiFetch<PreflightReport>(`/api/batches/${batchId}/preflight`),

  fetchPreviewHtml: async (batchId: string, studentId: string, query?: Record<string, string | boolean>) => {
    const qs = new URLSearchParams();
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null) qs.set(k, String(v));
      }
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    const res = await fetch(`/api/batches/${batchId}/preview/${studentId}${suffix}`);
    if (!res.ok) throw new Error("Failed to render card preview");
    return res.text();
  },

  startExport: (batchId: string, exportType: ExportJobStatus["export_type"], studentId?: string) =>
    apiFetch<ExportJobStatus>(`/api/batches/${batchId}/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ export_type: exportType, student_id: studentId ?? null }),
    }),

  getExportStatus: (jobId: string) => apiFetch<ExportJobStatus>(`/api/exports/${jobId}`),

  createDemoBatch: () => apiFetch<BatchRecord>("/api/demo/create-sample-batch", { method: "POST" }),
};
