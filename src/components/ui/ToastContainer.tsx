import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';

export function ToastContainer() {
  const toasts = useStudioStore((s) => s.toasts);
  const dismiss = useStudioStore((s) => s.dismissToast);
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-12 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => {
        const Icon =
          t.type === 'success' ? CheckCircle2 : t.type === 'error' ? XCircle : t.type === 'warning' ? AlertTriangle : Info;
        const color =
          t.type === 'success'
            ? 'var(--k-emerald)'
            : t.type === 'error'
              ? 'var(--k-rose)'
              : t.type === 'warning'
                ? 'var(--k-amber)'
                : 'var(--k-cyan)';
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border shadow-2xl min-w-[260px] max-w-[360px] k-animate-fade"
            style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border-strong)' }}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" style={{ color }} />
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-medium" style={{ color: 'var(--k-text)' }}>
                {t.title}
              </div>
              {t.description && (
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--k-text-muted)' }}>
                  {t.description}
                </div>
              )}
            </div>
            <button type="button" onClick={() => dismiss(t.id)} className="cursor-pointer opacity-60 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
