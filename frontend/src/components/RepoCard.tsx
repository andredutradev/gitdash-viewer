import type { Commit } from '../types';

interface Props {
  repoName: string;
  commits: Commit[];
  newCommitsCount: number;
  onDismiss: () => void;
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso + 'Z').getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'agora';
  if (minutes < 60) return `${minutes}min atrás`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h atrás`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'ontem';
  if (days < 30) return `${days}d atrás`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}m atrás`;
  return `${Math.floor(months / 12)}a atrás`;
}

export default function RepoCard({ repoName, commits, newCommitsCount, onDismiss }: Props) {
  const hasUpdate = newCommitsCount > 0;
  const latest = commits[0];
  const slashIdx = repoName.indexOf('/');
  const owner = slashIdx >= 0 ? repoName.slice(0, slashIdx) : '';
  const shortName = slashIdx >= 0 ? repoName.slice(slashIdx + 1) : repoName;
  const firstLine = latest.message.split('\n')[0];

  return (
    <button
      onClick={onDismiss}
      className={[
        'relative w-full text-left rounded-xl p-4 transition-all duration-150',
        'focus:outline-none focus:ring-2 focus:ring-indigo-500',
        hasUpdate
          ? 'bg-gray-900 border border-orange-500/40 hover:border-orange-400/60 shadow-[0_0_12px_rgba(249,115,22,0.12)]'
          : 'bg-gray-900 border border-gray-800 hover:border-gray-700',
      ].join(' ')}
      aria-label={
        hasUpdate
          ? `${repoName} — ${newCommitsCount} commit${newCommitsCount > 1 ? 's' : ''} novos`
          : repoName
      }
    >
      {/* Update indicator */}
      {hasUpdate && (
        <span className="absolute top-3 right-3 inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-orange-500/40 bg-orange-500/15 px-2 text-xs font-semibold leading-none text-orange-300">
          +{newCommitsCount}
        </span>
      )}

      {/* Repo name */}
      <div className={hasUpdate ? 'pr-16' : 'pr-2'}>
        {owner && (
          <p className="text-xs text-gray-600 font-mono leading-none mb-0.5 truncate">
            {owner}/
          </p>
        )}
        <h3 className="text-sm font-semibold text-white truncate">{shortName}</h3>
      </div>

      {/* Latest commit message */}
      <p className="mt-2 text-xs text-gray-500 line-clamp-2 leading-relaxed">
        {firstLine}
      </p>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-gray-600">
          {commits.length} commit{commits.length !== 1 ? 's' : ''}
        </span>
        <span className="text-xs text-gray-600">{relativeTime(latest.timestamp)}</span>
      </div>
    </button>
  );
}
