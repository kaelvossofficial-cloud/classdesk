export interface GradingTier {
  grade: string;
  min: number;
  gpa: number;
  remark: string;
}

export interface GradingPreset {
  id: string;
  name: string;
  description: string;
  scale: GradingTier[];
}

export interface SchoolProfile {
  id: string;
  name: string;
  tagline: string;
  urdu_title: string;
  address: string;
  phone: string;
  logo_path: string | null;
  teacher_sig_path: string | null;
  principal_sig_path: string | null;
  grading_scale: GradingTier[];
  updated_at?: string | null;
}

export interface SubjectDef {
  key: string;
  label: string;
  max_marks: number;
  pass_marks: number;
  has_practical?: boolean;
  theory_max?: number | null;
  practical_max?: number | null;
}

export interface SubjectResult {
  key: string;
  label: string;
  kind: "NUMERIC" | "ABSENT" | "MEDICAL" | "ELECTIVE" | "PARTIAL_ABS";
  obtained: number | null;
  max: number | null;
  display_obtained: string;
  display_theory: string;
  display_practical: string;
  display_max: string;
  passed: boolean;
  grade: string;
}

export interface StudentRecord {
  id: string;
  roll_no: string;
  student_name: string;
  father_name: string;
  attendance: string;
  photo_path: string | null;
  photo_position_y: number;
  marks: Record<string, string | number | { theory?: string | number; practical?: string | number }>;
  subject_results: SubjectResult[];
  total_obtained: number;
  total_max: number;
  percentage: number;
  grade: string;
  gpa: number;
  position: number | null;
  position_label: string;
  status: "Pass" | "Fail" | "Absent";
  remarks: string;
}

export interface BatchOptions {
  typography: "classic" | "modern" | "friendly";
  show_photo: boolean;
  show_rank: boolean;
  show_grading_key: boolean;
  show_attendance: boolean;
  show_remarks: boolean;
  show_urdu_header: boolean;
  show_signatures: boolean;
  ink_saver: boolean;
}

export interface BatchBenchmarks {
  class_highest: number;
  class_average: number;
  subject_highest: Record<string, number>;
  total_students: number;
  passed_count: number;
  failed_count: number;
  absent_count: number;
}

export interface BatchRecord {
  id: string;
  school_id: string;
  title: string;
  class_name: string;
  session_label: string;
  template_id: string;
  paper_size: "A4" | "A5" | "A5_2UP";
  accent_hex: string;
  options: BatchOptions;
  subjects: SubjectDef[];
  benchmarks: BatchBenchmarks;
  student_count: number;
  matched_photo_count: number;
  missing_photo_count: number;
  created_at?: string | null;
  students?: StudentRecord[];
}

export interface ColumnMapping {
  column: string;
  role: "roll_no" | "student_name" | "father_name" | "attendance" | "remarks" | "subject" | "subject_theory" | "subject_practical" | "ignore";
  subject_key: string;
  label: string;
  max_marks: number;
  pass_marks: number;
}

export interface ParsedSheetResponse {
  filename: string;
  columns: string[];
  proposed_mapping: ColumnMapping[];
  proposed_subjects: SubjectDef[];
  rows: Record<string, string>[];
  warnings: string[];
  duplicate_rolls: { roll_no: string; row_indices: number[] }[];
  stats: {
    row_count: number;
    subject_count: number;
    absent_markers_detected: number;
  };
}

export interface TemplateMeta {
  id: string;
  name: string;
  audience: string;
  description: string;
  frame_file: string | null;
  strip_file?: string;
  default_accent: string;
  secondary: string;
  band_bg: string;
  palettes: { name: string; hex: string }[];
}

export interface PreflightReport {
  checks: {
    id: string;
    label: string;
    status: "pass" | "warn" | "fail";
    detail: string;
  }[];
  spotlights: {
    top: string;
    average: string;
    longest_name: string;
    missing_photo: string;
  };
  student_count: number;
}

export interface ExportJobStatus {
  job_id: string;
  batch_id: string;
  export_type: "COMBINED_PDF" | "INDIVIDUAL_ZIP" | "SINGLE_PDF" | "CSV";
  status: "PENDING" | "RUNNING" | "DONE" | "FAILED";
  progress_current: number;
  progress_total: number;
  error_message?: string | null;
  download_url?: string | null;
}
