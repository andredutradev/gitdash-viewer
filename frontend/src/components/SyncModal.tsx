import { useState } from 'react';
import { syncCommits } from '../api';

interface Props {
  onClose: () => void;
  onSuccess: () => void;
}

export default function SyncModal({ onClose, onSuccess }: Props) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const handleSync = async () => {
    if (isSyncing) return;

    setIsSyncing(true);
    setError(null);
    setResult(null);

    try {
      const res = await syncCommits();
      setResult(`✓ ${res.commits_added} novos commits adicionados.`);
      // Brief pause so the user sees the success message before the modal closes.
      setTimeout(() => onSuccess(), 1200);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Erro ao conectar com a API. Verifique se o backend está rodando.';
      setError(message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSync();
    if (e.key === 'Escape') onClose();
  };

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-md p-6"
        onKeyDown={handleKeyDown}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Sincronizar com GitHub</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              Busca commits de todos os seus repositórios configurados no servidor.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-300 transition-colors"
            aria-label="Fechar"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Confirmation message */}
        <p className="text-sm text-gray-400">
          Isso irá buscar e armazenar todos os commits do usuário configurado no servidor.
          A operação pode levar alguns minutos dependendo do número de repositórios.
        </p>

        {/* Feedback */}
        {error && (
          <div className="mt-4 p-3 bg-red-950/60 border border-red-800/50 rounded-lg">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}
        {result && (
          <div className="mt-4 p-3 bg-green-950/60 border border-green-800/50 rounded-lg">
            <p className="text-sm text-green-400">{result}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            disabled={isSyncing}
            className="px-4 py-2 text-sm text-gray-400 hover:text-white disabled:opacity-40 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg text-sm font-medium text-white transition-colors"
          >
            {isSyncing ? (
              <>
                <svg
                  className="w-4 h-4 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                Sincronizando…
              </>
            ) : (
              'Confirmar sincronização'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
