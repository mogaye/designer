import { Trash2, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';

export function ConsoleDrawer() {
  const layout = useStudioStore((s) => s.layout);
  const entries = useStudioStore((s) => s.consoleEntries);
  const clearLogs = useStudioStore((s) => s.clearLogs);
  const updateLayout = useStudioStore((s) => s.updateLayout);

  if (!layout.consoleVisible) return null;

  return (
    <div
      className="shrink-0 border-t flex flex-col z-20"
      style={{ height: layout.consoleHeight, background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}
    >
      <div className="h-[28px] px-3 border-b flex items-center justify-between text-[10.5px]" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border-subtle)' }}>
        <span className="font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-secondary)' }}>
          Console & Journal ({entries.length})
        </span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={clearLogs} className="p-1 hover:bg-[var(--k-bg-hover)] rounded cursor-pointer" title="Vider">
            <Trash2 className="w-3 h-3" />
          </button>
          <button type="button" onClick={() => updateLayout({ consoleVisible: false })} className="p-1 hover:bg-[var(--k-bg-hover)] rounded cursor-pointer" title="Fermer">
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2 font-mono-num text-[11px] flex flex-col gap-1">
        {entries.length === 0 ? (
          <div style={{ color: 'var(--k-text-muted)' }}>Aucun événement dans la console.</div>
        ) : (
          entries.map((e) => (
            <div key={e.id} className="flex items-start gap-2 border-b pb-0.5" style={{ borderColor: 'var(--k-border-subtle)' }}>
              <span className="opacity-45 shrink-0">{new Date(e.timestamp).toLocaleTimeString('fr-FR')}</span>
              <span
                className="shrink-0 font-semibold"
                style={{
                  color: e.level === 'error' ? 'var(--k-rose)' : e.level === 'warn' ? 'var(--k-amber)' : 'var(--k-cyan)',
                }}
              >
                [{e.source}]
              </span>
              <span style={{ color: 'var(--k-text)' }}>{e.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
