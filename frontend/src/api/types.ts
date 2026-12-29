// Mirrors API.md at the repository root. Keep the two in sync.

export type Stem = { id: string };

export type Quality = "medium" | "high" | "highest";

export type Model = {
  id: string;               // "v1-Small" | "v1-Large"
  label: string;
  params: string;
  size_gb: number;          // download size of the weights
  min_vram_gb: number;
  default_quality: Quality;
  speed: number;            // processing time / song length at default_quality, all stems
  recommended: boolean;     // the best choice for this PC
  available: boolean;       // weights downloaded (otherwise the first job downloads them)
};

export type Qualities = { ids: Quality[]; cost: Record<string, Record<Quality, number>> };

export type Settings = { input_dir: string; output_dir: string };

export type JobStatus = "queued" | "running" | "done" | "stopped" | "error" | "cancelled";
export type JobPhase =
  "waiting" | "downloading" | "loading_model" | "decoding" | "separating" | "writing" | "finished";

export type FsEntry = {
  name: string;
  path: string;
  type: "dir" | "audio";
  size: number | null;
  duration: number | null;
  format: string | null;
  job: { id: string; status: JobStatus; progress: number; queue_position: number | null } | null;
  result_dir: string | null;
  result_partial: boolean;
  openable: boolean;
};

export type FsListing = { path: string; parent: string | null; entries: FsEntry[] };

export type Result = {
  path: string;
  name: string;
  source: string;
  model: string;
  stems: string[];
  duration: number;
  created_at: number;
  partial: boolean;
  progress: number;
};

export type Job = {
  id: string;
  filename: string;
  source_path: string | null;
  output_dir: string;
  model: string;
  stems: string[];
  stem_labels: Record<string, string>;
  has_original: boolean;
  quality: Quality | "";
  status: JobStatus;
  phase: JobPhase;
  queue_position: number | null;
  sample_rate: number;
  channels: number;
  total_samples: number;
  done_samples: number;
  elapsed_sec: number;
  error: string | null;
  created_at: number;
  stem_rms_db: Record<string, number>;
  download_done: number;   // bytes, while phase is "downloading"
  download_total: number;
};

export type SystemInfo = { device: string; vram_gb: number | null; kind: "cuda" | "mps" | "cpu" };

export const isActive = (j: Job) => j.status === "queued" || j.status === "running";
/** Stem files exist on disk (fully, or the finished part of a stopped job). */
export const hasFiles = (j: Job) => j.status === "done" || j.status === "stopped";
