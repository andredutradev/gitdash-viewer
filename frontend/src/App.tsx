import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { getCommits, getHeatmap, getHourly, syncCommits } from './api';
import type { Commit, HeatmapData, HourlyData } from './types';

import Header from './components/Header';
import SyncModal from './components/SyncModal';
import HourlyChart from './components/HourlyChart';
import HeatmapChart from './components/HeatmapChart';
import CommitsTable from './components/CommitsTable';
import RepoCard from './components/RepoCard';

const DEFAULT_REFRESH_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes
const parsedRefreshInterval = Number(import.meta.env.VITE_REFRESH_INTERVAL_MS);
const REFRESH_INTERVAL =
  Number.isFinite(parsedRefreshInterval) && parsedRefreshInterval > 0
    ? parsedRefreshInterval
    : DEFAULT_REFRESH_INTERVAL_MS;

export default function App() {
  const [commits, setCommits] = useState<Commit[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapData[]>([]);
  const [hourlyData, setHourlyData] = useState<HourlyData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSyncModal, setShowSyncModal] = useState(false);

  // New commit counters by repo since the last user dismissal.
  const [updatedRepoCounts, setUpdatedRepoCounts] = useState<Map<string, number>>(
    () => new Map()
  );

  // IDs of commits already shown — used to detect new arrivals on subsequent refreshes.
  const knownCommitIds = useRef<Set<number>>(new Set());
  // Skip new-commit detection on the very first load.
  const isFirstLoad = useRef(true);
  // Avoid running overlapping sync cycles when one takes longer than the interval.
  const isAutoSyncRunning = useRef(false);

  const loadDashboard = useCallback(async (showLoader = true) => {
    if (showLoader) setIsLoading(true);
    setError(null);
    try {
      const [commitsRes, heatmap, hourly] = await Promise.all([
        getCommits(1, 100),
        getHeatmap(),
        getHourly(),
      ]);
      const incoming = commitsRes.items;

      if (!isFirstLoad.current) {
        // Count newly-seen commits by repository.
        const cycleCounts = new Map<string, number>();
        for (const c of incoming) {
          if (!knownCommitIds.current.has(c.id)) {
            cycleCounts.set(c.repo_name, (cycleCounts.get(c.repo_name) ?? 0) + 1);
          }
        }

        if (cycleCounts.size > 0) {
          setUpdatedRepoCounts(prev => {
            const next = new Map(prev);
            for (const [repo, count] of cycleCounts) {
              next.set(repo, (next.get(repo) ?? 0) + count);
            }
            return next;
          });
        }
      }

      knownCommitIds.current = new Set(incoming.map(c => c.id));
      isFirstLoad.current = false;

      setCommits(incoming);
      setHeatmapData(heatmap);
      setHourlyData(hourly);
    } catch {
      setError('Não foi possível carregar os dados. Verifique se a API está rodando.');
    } finally {
      if (showLoader) setIsLoading(false);
    }
  }, []);

  const runAutoSyncCycle = useCallback(async () => {
    if (isAutoSyncRunning.current) return;

    isAutoSyncRunning.current = true;
    try {
      try {
        await syncCommits();
      } catch (err) {
        // Keep UI data refresh running even if GitHub sync fails temporarily.
        console.warn('Falha na sincronização automática.', err);
      }
      await loadDashboard(false);
    } finally {
      isAutoSyncRunning.current = false;
    }
  }, [loadDashboard]);

  useEffect(() => {
    loadDashboard();
    const id = setInterval(() => {
      void runAutoSyncCycle();
    }, REFRESH_INTERVAL);
    return () => clearInterval(id);
  }, [loadDashboard, runAutoSyncCycle]);

  const handleSyncSuccess = useCallback(async () => {
    setShowSyncModal(false);
    await loadDashboard(false);
  }, [loadDashboard]);

  // Dismiss the update indicator for a specific repo.
  const dismissRepo = useCallback((repoName: string) => {
    setUpdatedRepoCounts(prev => {
      const next = new Map(prev);
      next.delete(repoName);
      return next;
    });
  }, []);

  // Group commits by repo, preserving newest-first order (API returns desc).
  const repoGroups = useMemo(() => {
    const map = new Map<string, Commit[]>();
    for (const c of commits) {
      const group = map.get(c.repo_name) ?? [];
      group.push(c);
      map.set(c.repo_name, group);
    }
    // Sort groups so repos with updates bubble to the top.
    return Array.from(map.entries())
      .map(([repo, list]) => ({ repo, commits: list }))
      .sort((a, b) => {
        const aCount = updatedRepoCounts.get(a.repo) ?? 0;
        const bCount = updatedRepoCounts.get(b.repo) ?? 0;
        if (aCount !== bCount) return bCount - aCount;
        return a.repo.localeCompare(b.repo);
      });
  }, [commits, updatedRepoCounts]);

  return (
    <div className="min-h-screen bg-gray-950">
      <Header onSyncClick={() => setShowSyncModal(true)} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* API error banner */}
        {error && !isLoading && (
          <div className="flex items-start gap-3 p-4 bg-red-950/50 border border-red-800/50 rounded-xl text-sm text-red-400">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4 mt-0.5 flex-shrink-0">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            {error}
          </div>
        )}

        {/* Repository cards */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wider">
              Repositórios
            </h2>
            {updatedRepoCounts.size > 0 && (
              <span className="text-xs font-medium text-orange-400 bg-orange-500/10 border border-orange-500/20 rounded-full px-2 py-0.5">
                {updatedRepoCounts.size} com atualização
              </span>
            )}
          </div>

          {isLoading && repoGroups.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-28 bg-gray-900 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {repoGroups.map(({ repo, commits: rc }) => (
                <RepoCard
                  key={repo}
                  repoName={repo}
                  commits={rc}
                  newCommitsCount={updatedRepoCounts.get(repo) ?? 0}
                  onDismiss={() => dismissRepo(repo)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Charts — side by side on large screens */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <HourlyChart data={hourlyData} isLoading={isLoading} />
          <HeatmapChart data={heatmapData} isLoading={isLoading} />
        </div>

        {/* Commits table — full width */}
        <CommitsTable data={commits} isLoading={isLoading} />
      </main>

      {showSyncModal && (
        <SyncModal
          onClose={() => setShowSyncModal(false)}
          onSuccess={handleSyncSuccess}
        />
      )}
    </div>
  );
}
