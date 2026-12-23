import {
  Box,
  Database,
  FileCode2,
  Film,
  FormInput,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  MousePointerClick,
  Plus,
  Shapes,
  Sparkles,
  Star,
  Type,
  Video,
  Workflow,
  X,
  Component,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import type { LeftToolId } from '../../types/studio';
import { ElementsPanel } from './ElementsPanel';
import { SectionsPanel } from './SectionsPanel';
import { LayersPanel } from './LayersPanel';
import { PagesPanel } from './PagesPanel';
import { ComponentsPanel } from './ComponentsPanel';
import { MediaPanel } from './MediaPanel';
import { CmsPanel } from './CmsPanel';
import { InteractionsPanel } from './InteractionsPanel';
import { AnimationsPanel } from './AnimationsPanel';
import { HistoryPanel } from './HistoryPanel';

const TOOLS: Array<{ id: LeftToolId; label: string; icon: typeof Plus }> = [
  { id: 'add', label: 'Ajouter', icon: Plus },
  { id: 'layout', label: 'Structures', icon: LayoutGrid },
  { id: 'text', label: 'Textes', icon: Type },
  { id: 'images', label: 'Images', icon: ImageIcon },
  { id: 'videos', label: 'Vidéos', icon: Video },
  { id: 'icons', label: 'Icônes', icon: Star },
  { id: 'shapes', label: 'Formes', icon: Shapes },
  { id: 'buttons', label: 'Boutons', icon: MousePointerClick },
  { id: 'forms', label: 'Formulaires', icon: FormInput },
  { id: 'components', label: 'Composants', icon: Component },
  { id: 'sections', label: 'Sections', icon: LayoutTemplate },
  { id: 'media', label: 'Médias', icon: Box },
  { id: 'layers', label: 'Calques', icon: Layers },
  { id: 'pages', label: 'Pages', icon: FileCode2 },
  { id: 'interactions', label: 'Logique', icon: Workflow },
  { id: 'animations', label: 'Animations', icon: Sparkles },
  { id: 'cms', label: 'CMS', icon: Database },
  { id: 'history', label: 'Historique', icon: History },
];

export function LeftSidebar() {
  const activeTool = useStudioStore((s) => s.activeLeftTool);
  const setActiveLeftTool = useStudioStore((s) => s.setActiveLeftTool);
  const layout = useStudioStore((s) => s.layout);
  const updateLayout = useStudioStore((s) => s.updateLayout);
  const setMode = useStudioStore((s) => s.setMode);

  const activeMeta = TOOLS.find((t) => t.id === activeTool);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = layout.leftWidth;
    const onMove = (ev: MouseEvent) => {
      updateLayout({ leftWidth: Math.max(220, Math.min(480, startW + (ev.clientX - startX))) });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="flex h-full shrink-0 z-20 relative">
      {/* Rail d'icônes */}
      <aside
        className="w-[46px] shrink-0 h-full border-r flex flex-col items-center py-1.5 gap-0.5 overflow-y-auto overflow-x-hidden"
        style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
      >
        {TOOLS.map((t) => {
          const Icon = t.icon;
          const active = layout.leftVisible && activeTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveLeftTool(t.id)}
              title={t.label}
              className="w-[34px] h-[30px] shrink-0 rounded-lg flex items-center justify-center transition-colors cursor-pointer relative"
              style={{
                background: active ? 'var(--k-accent-soft)' : 'transparent',
                color: active ? 'var(--k-accent)' : 'var(--k-text-muted)',
              }}
            >
              {active && (
                <span
                  className="absolute left-[-6px] top-1.5 bottom-1.5 w-[3px] rounded-r"
                  style={{ background: 'var(--k-accent)' }}
                />
              )}
              <Icon className="w-[15px] h-[15px]" />
            </button>
          );
        })}

        <div className="mt-auto pt-2 border-t w-6" style={{ borderColor: 'var(--k-border)' }} />
        <button
          type="button"
          onClick={() => { setMode('animation'); updateLayout({ timelineVisible: true }); }}
          title="Ouvrir Studio Timeline"
          className="w-[34px] h-[30px] shrink-0 rounded-lg flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ color: 'var(--k-cyan)' }}
        >
          <Film className="w-[15px] h-[15px]" />
        </button>
      </aside>

      {/* Tiroir du panneau actif */}
      {layout.leftVisible && activeTool && (
        <div
          className="h-full border-r flex flex-col shrink-0 relative"
          style={{ width: layout.leftWidth, background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}
        >
          <div
            className="h-[36px] shrink-0 px-3 flex items-center justify-between border-b"
            style={{ borderColor: 'var(--k-border-subtle)' }}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text)' }}>
              {activeMeta?.label}
            </span>
            <button
              type="button"
              onClick={() => updateLayout({ leftVisible: false })}
              className="w-5 h-5 rounded flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
              style={{ color: 'var(--k-text-muted)' }}
              title="Masquer le panneau"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
            {(activeTool === 'add' ||
              activeTool === 'layout' ||
              activeTool === 'text' ||
              activeTool === 'images' ||
              activeTool === 'videos' ||
              activeTool === 'icons' ||
              activeTool === 'shapes' ||
              activeTool === 'buttons' ||
              activeTool === 'forms') && <ElementsPanel mode={activeTool} />}
            {activeTool === 'sections' && <SectionsPanel />}
            {activeTool === 'layers' && <LayersPanel />}
            {activeTool === 'pages' && <PagesPanel />}
            {activeTool === 'components' && <ComponentsPanel />}
            {activeTool === 'media' && <MediaPanel />}
            {activeTool === 'cms' && <CmsPanel />}
            {activeTool === 'interactions' && <InteractionsPanel />}
            {activeTool === 'animations' && <AnimationsPanel />}
            {activeTool === 'history' && <HistoryPanel />}
          </div>

          {/* Poignée de redimensionnement */}
          <div
            onMouseDown={startResize}
            className="w-1 h-full absolute right-[-2px] top-0 cursor-col-resize hover:bg-indigo-500/60 transition-colors z-30"
          />
        </div>
      )}
    </div>
  );
}
