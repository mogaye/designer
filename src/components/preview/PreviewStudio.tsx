import { useMemo, useState } from 'react';
import { Laptop, Maximize2, Monitor, RefreshCw, Smartphone, Tablet } from 'lucide-react';
import { generateStandalonePageHtml } from '../../core/codeGenerator';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';

export function PreviewStudio() {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const setActivePage = useStudioStore((s) => s.setActivePage);

  const [width, setWidth] = useState<'100%' | '1280px' | '768px' | '390px'>('100%');
  const [reloadKey, setReloadKey] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const srcDoc = useMemo(() => {
    if (!project || !page) return '';
    return generateStandalonePageHtml(page, project, { inlineAssets: true, minify: false });
  }, [project, page]);

  if (!project || !page) return null;

  return (
    <div className={`flex-1 min-w-0 min-h-0 flex flex-col ${fullscreen ? 'fixed inset-0 z-[120]' : ''}`} style={{ background: 'var(--k-bg-canvas-well)' }}>
      {/* Barre de test */}
      <div
        className="h-[40px] shrink-0 px-3 border-b flex items-center justify-between gap-2"
        style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
      >
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold" style={{ color: 'var(--k-cyan)' }}>
            Prévisualisation fidèle (iframe isolée)
          </span>
          <select
            value={page.id}
            onChange={(e) => setActivePage(e.target.value)}
            className="k-input h-6 px-2 text-[11px]"
          >
            {project.pages.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          {([
            { w: '100%', label: 'Plein', icon: Monitor },
            { w: '1280px', label: 'Laptop', icon: Laptop },
            { w: '768px', label: 'Tablette', icon: Tablet },
            { w: '390px', label: 'Mobile', icon: Smartphone },
          ] as const).map((d) => {
            const Icon = d.icon;
            return (
              <button
                key={d.w}
                type="button"
                onClick={() => setWidth(d.w)}
                className="h-6 px-2 rounded flex items-center gap-1 text-[10.5px] cursor-pointer"
                style={{
                  background: width === d.w ? 'var(--k-accent-soft)' : 'transparent',
                  color: width === d.w ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{d.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="h-6 px-2 rounded border text-[10.5px] flex items-center gap-1 hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--k-border)' }}
          >
            <RefreshCw className="w-3 h-3" /> Rejouer
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="h-6 px-2 rounded border text-[10.5px] flex items-center gap-1 hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--k-border)' }}
          >
            <Maximize2 className="w-3 h-3" /> {fullscreen ? 'Réduire' : 'Plein écran'}
          </button>
        </div>
      </div>

      {/* Iframe fidèle */}
      <div className="flex-1 min-h-0 flex justify-center overflow-auto p-3">
        <iframe
          key={`${page.id}-${reloadKey}`}
          title="Prévisualisation Kadra Studio"
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-forms allow-modals"
          className="h-full bg-white rounded-lg shadow-2xl border transition-all"
          style={{ width, maxWidth: '100%', borderColor: 'var(--k-border-strong)' }}
        />
      </div>
    </div>
  );
}
