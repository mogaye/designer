import { useState } from 'react';
import * as LucideIcons from 'lucide-react';
import { ICON_NAMES } from '../../core/constants';
import { ELEMENT_CATALOG, type ElementCatalogItem } from '../../core/elementFactory';
import { useStudioStore, type VectorTool } from '../../store/useStudioStore';
import type { LeftToolId } from '../../types/studio';

const GROUP_LABELS: Record<string, string> = {
  structure: 'Structures & Conteneurs',
  text: 'Textes & Typographie',
  content: 'Contenu & Badges',
  buttons: 'Boutons & Liens',
  images: 'Images & Galeries',
  videos: 'Vidéos, Audio & Lottie',
  icons: 'Icônes',
  shapes: 'Formes & Vecteurs',
  interactive: 'Éléments interactifs',
  commerce: 'Commerce',
  forms: 'Formulaires',
};

const TOOL_FILTER: Partial<Record<LeftToolId, string[]>> = {
  layout: ['structure'],
  text: ['text', 'content'],
  images: ['images'],
  videos: ['videos'],
  icons: ['icons'],
  shapes: ['shapes'],
  buttons: ['buttons'],
  forms: ['forms'],
};

const VECTOR_DRAW_TOOLS: Array<{ id: VectorTool; label: string; icon: string }> = [
  { id: 'rect', label: 'Rectangle', icon: 'Square' },
  { id: 'circle', label: 'Cercle', icon: 'Circle' },
  { id: 'ellipse', label: 'Ellipse', icon: 'Ellipsis' },
  { id: 'line', label: 'Ligne', icon: 'Minus' },
  { id: 'arrow', label: 'Flèche', icon: 'ArrowRight' },
  { id: 'polygon', label: 'Hexagone', icon: 'Hexagon' },
  { id: 'star', label: 'Étoile', icon: 'Star' },
  { id: 'freehand', label: 'Tracé libre', icon: 'Pencil' },
  { id: 'pen', label: 'Plume Bézier', icon: 'PenTool' },
];

export function ElementsPanel({ mode }: { mode: LeftToolId }) {
  const addElement = useStudioStore((s) => s.addElement);
  const vectorTool = useStudioStore((s) => s.vectorTool);
  const setVectorTool = useStudioStore((s) => s.setVectorTool);
  const [query, setQuery] = useState('');

  const allowedGroups = TOOL_FILTER[mode];
  const filtered = ELEMENT_CATALOG.filter((item) => {
    if (allowedGroups && !allowedGroups.includes(item.group)) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.label.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
  });

  const grouped = filtered.reduce<Record<string, ElementCatalogItem[]>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {});

  const renderIcon = (name: string) => {
    const Icon = (LucideIcons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name] || LucideIcons.Box;
    return <Icon className="w-3.5 h-3.5" />;
  };

  return (
    <div className="p-2.5 flex flex-col gap-3">
      <div className="relative">
        <LucideIcons.Search className="w-3.5 h-3.5 absolute left-2.5 top-2 opacity-50" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un élément..."
          className="k-input w-full h-7 pl-8 pr-2.5 text-[11px]"
        />
      </div>

      {/* Outils de dessin vectoriel interactif */}
      {mode === 'shapes' && (
        <div className="flex flex-col gap-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider px-0.5" style={{ color: 'var(--k-cyan)' }}>
            Dessiner sur le canvas (Vector)
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {VECTOR_DRAW_TOOLS.map((vt) => (
              <button
                key={vt.id}
                type="button"
                onClick={() => setVectorTool(vectorTool === vt.id ? 'none' : vt.id)}
                className="flex flex-col items-center gap-1 p-2 rounded-lg border text-[10px] transition-all cursor-pointer"
                style={{
                  background: vectorTool === vt.id ? 'var(--k-accent-soft)' : 'var(--k-bg-panel)',
                  borderColor: vectorTool === vt.id ? 'var(--k-accent)' : 'var(--k-border)',
                  color: vectorTool === vt.id ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                }}
              >
                {renderIcon(vt.icon)}
                <span className="truncate w-full text-center">{vt.label}</span>
              </button>
            ))}
          </div>
          {vectorTool !== 'none' && (
            <button
              type="button"
              onClick={() => setVectorTool('none')}
              className="text-[10px] py-1 rounded border text-center cursor-pointer"
              style={{ borderColor: 'var(--k-cyan)', color: 'var(--k-cyan)' }}
            >
              Outil « {vectorTool} » actif — Quitter (Échap)
            </button>
          )}
        </div>
      )}

      {/* Grille d'icônes Lucide complète */}
      {mode === 'icons' && (
        <div className="flex flex-col gap-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
            Bibliothèque d’icônes vectorielles
          </div>
          <div className="grid grid-cols-6 gap-1">
            {ICON_NAMES.filter((n) => !query || n.toLowerCase().includes(query.toLowerCase())).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => addElement('icon', undefined, { name: `Icône ${name}`, content: { iconName: name } })}
                className="h-8 rounded-md border flex items-center justify-center hover:border-indigo-500 hover:bg-[var(--k-accent-soft)] cursor-pointer transition-colors"
                style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
                title={name}
              >
                {renderIcon(name)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Catalogue d'éléments */}
      {Object.entries(grouped).map(([group, items]) => (
        <div key={group} className="flex flex-col gap-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider px-0.5" style={{ color: 'var(--k-text-muted)' }}>
            {GROUP_LABELS[group] || group}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {items.map((item) => (
              <button
                key={item.type}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-kadra-element', item.type);
                }}
                onClick={() => addElement(item.type)}
                className="flex items-start gap-2 p-2 rounded-lg border text-left hover:border-indigo-500/70 hover:bg-[var(--k-bg-hover)] transition-all cursor-pointer group"
                style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
                title={`${item.description} (cliquer ou glisser sur le canvas)`}
              >
                <span
                  className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform"
                  style={{ background: 'var(--k-accent-soft)', color: 'var(--k-accent)' }}
                >
                  {renderIcon(item.icon)}
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium truncate" style={{ color: 'var(--k-text)' }}>
                    {item.label}
                  </div>
                  <div className="text-[9.5px] truncate" style={{ color: 'var(--k-text-muted)' }}>
                    {item.description}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
