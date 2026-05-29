import axios from 'axios';
import type {
  HeatmapData,
  HourlyData,
  PaginatedCommits,
  SyncResponse,
} from '../types';

// Base URL is read from the Vite environment variable VITE_API_BASE_URL.
// Copy .env.example → .env and set the value if the default port differs.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
    // API key is baked in at build time (VITE_API_KEY env var).
    // In Docker the nginx proxy forwards it to the FastAPI backend.
    'X-API-Key': import.meta.env.VITE_API_KEY ?? '',
  },
});

/** Triggers a full commit sync using server-side GitHub credentials. */
export const syncCommits = async (): Promise<SyncResponse> => {
  const { data } = await apiClient.post<SyncResponse>('/sync');
  return data;
};

/** Returns a paginated list of stored commits, newest first. */
export const getCommits = async (
  page = 1,
  perPage = 30
): Promise<PaginatedCommits> => {
  const { data } = await apiClient.get<PaginatedCommits>('/commits', {
    params: { page, per_page: perPage },
  });
  return data;
};

/** Returns daily commit counts for the contribution heatmap. */
export const getHeatmap = async (): Promise<HeatmapData[]> => {
  const { data } = await apiClient.get<HeatmapData[]>('/reports/heatmap');
  return data;
};

/** Returns commit counts grouped by hour of the day (0–23 UTC). */
export const getHourly = async (): Promise<HourlyData[]> => {
  const { data } = await apiClient.get<HourlyData[]>('/reports/hourly');
  return data;
};
