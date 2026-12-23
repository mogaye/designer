import { useState } from 'react';
import { BookmarkPlus, Clock, RotateCcw } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';

export function HistoryPanel() {
  const history = useStudioStore((s) => s.history);
  const historyIndex = useStudioStore((s) => s.historyIndex);
  const jumpToHistory = useStudioStore((s) => s.jumpToHistory);
  const snapshots = useStudioStore((s) => s.project?.snapshots || []);
  const createSnapshot = useStudioStore((s) => s.createSnapshot);
  const restoreSnapshot = useStudioStore((s) => s.restoreSnapshot);

  const [snapName, setSnapName] = useState('');

  return (
    <div className="p-2.5 flex flex-col gap-4">
      {/* Points de restauration */}
      <div className="flex flex-col gap-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
          Versions & Points de restauration
        </div>
        <div className="flex gap-1">
          <input
            value={snapName}
            onChange={(e) => setSnapName(e.target.value)}
            placeholder="Nom de la version..."
            className="k-input flex-1 h-7 px-2 text-[11px]"
          />
          <button
            type="button"
            onClick={() => {
              createSnapshot(snapName.trim() || `Version ${snapshots.length + 1}`);
              setSnapName('');
            }}
            className="h-7 px-2.5 rounded-md text-white text-[11px] flex items-center gap-1 cursor-pointer"
            style={{ background: 'var(--k-accent)' }}
            title="Enregistrer un snapshot"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
          </button>
        </div>

        {snapshots.length === 0 ? (
          <div className="text-[10.5px] py-2" style={{ color: 'var(--k-text-muted)' }}>
            Aucune version enregistrée. Créez un point de restauration avant une refonte importante.
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {snapshots.map((sn) => (
              <div
                key={sn.id}
                className="p-2 rounded-lg border flex items-center justify-between gap-2"
                style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-medium truncate">{sn.label}</div>
                  <div className="text-[9.5px] font-mono-num" style={{ color: 'var(--k-text-muted)' }}>
                    {new Date(sn.timestamp).toLocaleTimeString('fr-FR')} • {sn.summary}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => restoreSnapshot(sn.id)}
                  className="px-2 py-1 rounded text-[10px] border hover:bg-[var(--k-bg-hover)] flex items-center gap-1 cursor-pointer shrink-0"
                  style={{ borderColor: 'var(--k-border-strong)' }}
                >
                  <RotateCcw className="w-3 h-3" /> Restaurer
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pile Undo/Redo */}
      <div className="flex flex-col gap-1.5">
        <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
          Historique des actions ({history.length})
        </div>
        <div className="flex flex-col gap-0.5 max-h-[420px] overflow-y-auto">
          {[...history].reverse().map((h, revIdx) => {
            const realIdx = history.length - 1 - revIdx;
            const current = realIdx === historyIndex;
            const undone = realIdx > historyIndex;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => jumpToHistory(realIdx)}
                className="px-2 py-1.5 rounded-md text-left flex items-center justify-between gap-2 text-[11px] cursor-pointer hover:bg-[var(--k-bg-hover)]"
                style={{
                  background: current ? 'var(--k-accent-soft)' : 'transparent',
                  color: current ? 'var(--k-accent)' : undone ? 'var(--k-text-muted)' : 'var(--k-text-secondary)',
                  opacity: undone ? 0.55 : 1,
                }}
              >
                <span className="truncate flex items-center gap-1.5">
                  <Clock className="w-3 h-3 shrink-0" />
                  {h.label}
                </span>
                <span className="text-[9.5px] font-mono-num shrink-0 opacity-70">
                  {new Date(h.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
