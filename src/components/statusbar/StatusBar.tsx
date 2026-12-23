import {
  AlignCenterHorizontal,
  AlignLeft,
  AlignRight,
  Eye,
  Film,
  Grid3x3,
  Maximize2,
  Minus,
  Plus,
  Ruler,
  Terminal,
  ZoomIn,
} from 'lucide-react';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';

export function StatusBar() {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const selectedIds = useStudioStore((s) => s.selectedNodeIds);
  const bpId = useStudioStore((s) => s.activeBreakpointId);
  const zoom = useStudioStore((s) => s.zoom);
  const pan = useStudioStore((s) => s.pan);
  const layout = useStudioStore((s) => s.layout);
  const consoleCount = useStudioStore((s) => s.consoleEntries.length);

  const setZoom = useStudioStore((s) => s.setZoom);
  const setPan = useStudioStore((s) => s.setPan);
  const updateLayout = useStudioStore((s) => s.updateLayout);
  const alignSelected = useStudioStore((s) => s.alignSelected);
  const setMode = useStudioStore((s) => s.setMode);

  if (!project || !page) return null;
  const bp = project.settings.breakpoints.find((b) => b.id === bpId) || project.settings.breakpoints[0];
  const nodeCount = Object.keys(page.nodes).length;
  const selNode = selectedIds[0] ? page.nodes[selectedIds[0]] : null;

  return (
    <footer
      className="h-[28px] shrink-0 px-2.5 flex items-center justify-between gap-3 border-t text-[10.5px] select-none z-30"
      style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)', color: 'var(--k-text-muted)' }}
    >
      {/* Gauche : Zoom + Résolution + Pan coords */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom(zoom - 0.1)}
            className="w-4 h-4 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer"
            title="Dézoomer"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="font-mono-num w-9 text-center" style={{ color: 'var(--k-text-secondary)' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom(zoom + 0.1)}
            className="w-4 h-4 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer"
            title="Zoomer"
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => { setZoom(0.8); setPan({ x: 0, y: 0 }); }}
            className="px-1 rounded hover:bg-[var(--k-bg-hover)] flex items-center gap-0.5 cursor-pointer"
            title="Ajuster le canvas"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
        </div>

        <span className="h-3 w-px" style={{ background: 'var(--k-border)' }} />
        <span className="font-mono-num" style={{ color: 'var(--k-text-secondary)' }}>
          {bp.name} • {bp.width}×{bp.height}
        </span>
        <span className="hidden md:inline font-mono-num">
          X:{Math.round(pan.x)} Y:{Math.round(pan.y)}
        </span>
      </div>

      {/* Centre : Sélection + alignement rapide */}
      <div className="hidden sm:flex items-center gap-2 truncate">
        <span>
          {selNode ? (
            <>
              Sélection : <strong style={{ color: 'var(--k-text)' }}>{selNode.name}</strong>
              {selectedIds.length > 1 && ` (+${selectedIds.length - 1})`}
            </>
          ) : (
            'Aucune sélection'
          )}
        </span>
        <span className="h-3 w-px" style={{ background: 'var(--k-border)' }} />
        <span className="font-mono-num">{nodeCount} éléments</span>

        {selNode && (
          <>
            <span className="h-3 w-px" style={{ background: 'var(--k-border)' }} />
            <div className="flex items-center gap-0.5">
              <button type="button" onClick={() => alignSelected('left')} className="p-0.5 rounded hover:bg-[var(--k-bg-hover)] cursor-pointer" title="Aligner à gauche">
                <AlignLeft className="w-3 h-3" />
              </button>
              <button type="button" onClick={() => alignSelected('center-x')} className="p-0.5 rounded hover:bg-[var(--k-bg-hover)] cursor-pointer" title="Centrer horizontalement">
                <AlignCenterHorizontal className="w-3 h-3" />
              </button>
              <button type="button" onClick={() => alignSelected('right')} className="p-0.5 rounded hover:bg-[var(--k-bg-hover)] cursor-pointer" title="Aligner à droite">
                <AlignRight className="w-3 h-3" />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Droite : Aides + Timeline + Console + Aperçu */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => updateLayout({ showGrid: !layout.showGrid })}
          className="px-1.5 h-5 rounded flex items-center gap-1 cursor-pointer"
          style={{
            background: layout.showGrid ? 'var(--k-accent-soft)' : 'transparent',
            color: layout.showGrid ? 'var(--k-accent)' : 'var(--k-text-muted)',
          }}
          title="Afficher la grille"
        >
          <Grid3x3 className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => updateLayout({ showRulers: !layout.showRulers })}
          className="px-1.5 h-5 rounded flex items-center gap-1 cursor-pointer"
          style={{
            background: layout.showRulers ? 'var(--k-accent-soft)' : 'transparent',
            color: layout.showRulers ? 'var(--k-accent)' : 'var(--k-text-muted)',
          }}
          title="Afficher les règles"
        >
          <Ruler className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={() => updateLayout({ leftVisible: !layout.leftVisible, rightVisible: !layout.rightVisible })}
          className="px-1.5 h-5 rounded flex items-center gap-1 hover:bg-[var(--k-bg-hover)] cursor-pointer"
          title="Masquer/Afficher les panneaux (Focus)"
        >
          <Maximize2 className="w-3 h-3" />
        </button>

        <span className="h-3 w-px mx-0.5" style={{ background: 'var(--k-border)' }} />

        <button
          type="button"
          onClick={() => updateLayout({ timelineVisible: !layout.timelineVisible })}
          className="px-2 h-5 rounded flex items-center gap-1 cursor-pointer"
          style={{
            background: layout.timelineVisible ? 'var(--k-accent-soft)' : 'transparent',
            color: layout.timelineVisible ? 'var(--k-accent)' : 'var(--k-text-secondary)',
          }}
          title="Ouvrir la Timeline d’animation"
        >
          <Film className="w-3 h-3" />
          <span className="hidden md:inline">Timeline</span>
        </button>

        <button
          type="button"
          onClick={() => updateLayout({ consoleVisible: !layout.consoleVisible })}
          className="px-2 h-5 rounded flex items-center gap-1 cursor-pointer"
          style={{
            background: layout.consoleVisible ? 'var(--k-accent-soft)' : 'transparent',
            color: layout.consoleVisible ? 'var(--k-accent)' : 'var(--k-text-secondary)',
          }}
          title="Ouvrir la console"
        >
          <Terminal className="w-3 h-3" />
          <span className="hidden md:inline">Console</span>
          <span className="font-mono-num text-[9px] opacity-70">{consoleCount}</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('preview')}
          className="px-2 h-5 rounded flex items-center gap-1 hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ color: 'var(--k-cyan)' }}
          title="Prévisualiser"
        >
          <Eye className="w-3 h-3" />
          <span className="hidden md:inline">Aperçu</span>
        </button>
      </div>
    </footer>
  );
}
