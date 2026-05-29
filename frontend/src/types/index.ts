// ─── Domain types — mirror the FastAPI response schemas ──────────────────────

export interface Commit {
  id: number;
  /** Full 40-char SHA-1 hash */
  hash: string;
  /** ISO-8601 UTC timestamp, e.g. "2024-03-15T14:22:00" */
  timestamp: string;
  repo_name: string;
  message: string;
  lines_added: number;
  lines_removed: number;
  author: string;
}

export interface PaginatedCommits {
  total: number;
  page: number;
  per_page: number;
  items: Commit[];
}

export interface HeatmapData {
  /** Calendar date string: "YYYY-MM-DD" */
  date: string;
  count: number;
}

export interface HourlyData {
  /** Hour of the day 0–23 (UTC) */
  hour: number;
  count: number;
}

export interface SyncResponse {
  message: string;
  commits_added: number;
}
