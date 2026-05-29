import type { Commit } from '../types';
import { Skeleton } from './Skeleton';

interface Props {
  data: Commit[];
  isLoading: boolean;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Extracts the last segment of "owner/repo" → "repo" */
function repoShortName(fullName: string): string {
  return fullName.split('/').pop() ?? fullName;
}

/** Returns only the first line of a multi-line commit message */
function firstLine(message: string): string {
  return message.split('\n')[0];
}

export default function CommitsTable({ data, isLoading }: Props) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
      {/* Card header */}
      <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-white">Últimos Commits</h2>
          <p className="text-xs text-gray-500 mt-0.5">Os {data.length} commits mais recentes</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider bg-gray-800/40">
              <th className="px-5 py-3">Repositório</th>
              <th className="px-5 py-3">Mensagem</th>
              <th className="px-5 py-3 whitespace-nowrap">Data / Hora</th>
              <th className="px-5 py-3 text-right whitespace-nowrap">Impacto</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-800/70">
            {isLoading ? (
              // Skeleton rows
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  <td className="px-5 py-3.5">
                    <Skeleton className="h-4 w-24" />
                  </td>
                  <td className="px-5 py-3.5">
                    <Skeleton className="h-4 w-64" />
                  </td>
                  <td className="px-5 py-3.5">
                    <Skeleton className="h-4 w-32" />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Skeleton className="h-4 w-20 ml-auto" />
                  </td>
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-14 text-center text-gray-600 text-sm">
                  Nenhum commit encontrado.{' '}
                  <span className="text-gray-500">
                    Clique em "Sincronizar Dados" para importar seus commits.
                  </span>
                </td>
              </tr>
            ) : (
              data.map((commit) => (
                <tr
                  key={commit.hash}
                  className="hover:bg-gray-800/40 transition-colors group"
                >
                  {/* Repository */}
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 bg-indigo-950/50 border border-indigo-900/50 px-2.5 py-1 rounded-full font-mono">
                      {repoShortName(commit.repo_name)}
                    </span>
                  </td>

                  {/* Message */}
                  <td className="px-5 py-3.5 text-gray-300 max-w-sm">
                    <span className="block truncate" title={commit.message}>
                      {firstLine(commit.message)}
                    </span>
                    <span className="text-xs text-gray-600 font-mono mt-0.5 block">
                      {commit.hash.slice(0, 7)}
                    </span>
                  </td>

                  {/* Timestamp */}
                  <td className="px-5 py-3.5 text-gray-500 whitespace-nowrap tabular-nums">
                    {formatDate(commit.timestamp)}
                  </td>

                  {/* Impact: +additions / -deletions */}
                  <td className="px-5 py-3.5 text-right whitespace-nowrap tabular-nums font-mono text-xs">
                    <span className="text-emerald-400">+{commit.lines_added}</span>
                    <span className="text-gray-700 mx-1">/</span>
                    <span className="text-red-400">-{commit.lines_removed}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
