import { useState } from 'react';
import { BookmarkPlus, Clock, Copy, GitCompare, RotateCcw } from 'lucide-react';
import { backupService } from '../../services/backupService';
import { useStudioStore } from '../../store/useStudioStore';

export function HistoryPanel() {
  const project = useStudioStore((s) => s.project);
  const history = useStudioStore((s) => s.history);
  const historyIndex = useStudioStore((s) => s.historyIndex);
  const jumpToHistory = useStudioStore((s) => s.jumpToHistory);
  const createSnapshot = useStudioStore((s) => s.createSnapshot);
  const restoreSnapshot = useStudioStore((s) => s.restoreSnapshot);
  const duplicateSnapshotAsProject = useStudioStore((s) => s.duplicateSnapshotAsProject);

  const [snapName, setSnapName] = useState('');
  const [compareSnapId, setCompareSnapId] = useState<string | null>(null);

  if (!project) return null;
  const snapshots = project.snapshots;
  const comparedSnap = compareSnapId ? snapshots.find((s) => s.id === compareSnapId) : null;
  const diff = comparedSnap ? backupService.compareSnapshots(comparedSnap, project) : null;

  return (
    <div className="p-2.5 flex flex-col gap-4">
      {/* Points de restauration & Versions */}
      <div className="flex flex-col gap-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
          Versions & Sauvegardes ({snapshots.length})
        </div>
        <div className="flex gap-1">
          <input
            value={snapName}
            onChange={(e) => setSnapName(e.target.value)}
            placeholder="Nommer une version..."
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
            title="Enregistrer une version nommée"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
          </button>
        </div>

        {diff && (
          <div className="p-2 rounded-lg border text-[10px] flex flex-col gap-1" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-cyan)' }}>
            <div className="flex items-center justify-between font-semibold" style={{ color: 'var(--k-cyan)' }}>
              <span>Diff : {diff.versionA} → Actuel</span>
              <button type="button" onClick={() => setCompareSnapId(null)} className="cursor-pointer">×</button>
            </div>
            <div>Pages +: {diff.pagesAdded.length} / -: {diff.pagesRemoved.length} / Modif: {diff.pagesModified.length}</div>
            <div>Δ Composants: {diff.componentsDelta} • Δ Médias: {diff.assetsDelta}</div>
          </div>
        )}

        {snapshots.length === 0 ? (
          <div className="text-[10.5px] py-2" style={{ color: 'var(--k-text-muted)' }}>
            Aucune version enregistrée. Restaurer une version crée automatiquement une sauvegarde de sécurité préalable.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {snapshots.map((sn) => (
              <div
                key={sn.id}
                className="p-2 rounded-lg border flex flex-col gap-1.5"
                style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium truncate">{sn.label}</span>
                  {sn.isAutoSafety && (
                    <span className="text-[8.5px] px-1 rounded bg-amber-500/20 text-amber-300 shrink-0">Sécurité</span>
                  )}
                </div>
                <div className="text-[9.5px] font-mono-num" style={{ color: 'var(--k-text-muted)' }}>
                  {new Date(sn.timestamp).toLocaleString('fr-FR')} • {sn.summary}
                </div>
                <div className="flex items-center gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setCompareSnapId(sn.id === compareSnapId ? null : sn.id)}
                    className="px-1.5 py-0.5 rounded text-[9.5px] border hover:bg-[var(--k-bg-hover)] flex items-center gap-1 cursor-pointer"
                    style={{ borderColor: 'var(--k-border)' }}
                    title="Comparer avec l'état actuel"
                  >
                    <GitCompare className="w-2.5 h-2.5" /> Diff
                  </button>
                  <button
                    type="button"
                    onClick={() => void duplicateSnapshotAsProject(project.id, sn.id)}
                    className="px-1.5 py-0.5 rounded text-[9.5px] border hover:bg-[var(--k-bg-hover)] flex items-center gap-1 cursor-pointer"
                    style={{ borderColor: 'var(--k-border)' }}
                    title="Dupliquer cette version en nouveau projet"
                  >
                    <Copy className="w-2.5 h-2.5" /> Copier
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Restaurer « ${sn.label} » ? Une sauvegarde de sécurité de votre travail actuel sera créée avant restauration.`)) {
                        restoreSnapshot(sn.id);
                      }
                    }}
                    className="ml-auto px-2 py-0.5 rounded text-[9.5px] text-white flex items-center gap-1 cursor-pointer"
                    style={{ background: 'var(--k-accent)' }}
                  >
                    <RotateCcw className="w-2.5 h-2.5" /> Restaurer
                  </button>
                </div>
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
        <div className="flex flex-col gap-0.5 max-h-[380px] overflow-y-auto">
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
