import { useState } from 'react';
import {
  Box,
  Code2,
  Copy,
  Layers,
  Paintbrush,
  Sparkles,
  Trash2,
  X,
  Database,
} from 'lucide-react';
import { ELEMENT_STATES } from '../../core/constants';
import { resolveResponsiveStyles } from '../../core/styleCompiler';
import { selectActivePage, selectPrimaryNode, useStudioStore } from '../../store/useStudioStore';
import { Accordion, FieldRow, SelectInput, ToggleSwitch } from '../ui/Primitives';
import { LayoutSection } from './LayoutSection';
import { StyleSection } from './StyleSection';
import { ResponsiveStateSection } from './ResponsiveStateSection';

export function RightInspector() {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const node = useStudioStore(selectPrimaryNode);
  const selectedIds = useStudioStore((s) => s.selectedNodeIds);
  const activeBpId = useStudioStore((s) => s.activeBreakpointId);
  const activeStateId = useStudioStore((s) => s.activeStateId);
  const layout = useStudioStore((s) => s.layout);

  const setActiveState = useStudioStore((s) => s.setActiveState);
  const updateLayout = useStudioStore((s) => s.updateLayout);
  const updateNode = useStudioStore((s) => s.updateNode);
  const updateNodeContent = useStudioStore((s) => s.updateNodeContent);
  const updateNodeStyles = useStudioStore((s) => s.updateNodeStyles);
  const resetResponsiveOverride = useStudioStore((s) => s.resetResponsiveOverride);
  const toggleNodeHiddenAtBreakpoint = useStudioStore((s) => s.toggleNodeHiddenAtBreakpoint);
  const duplicateNodes = useStudioStore((s) => s.duplicateNodes);
  const deleteNodes = useStudioStore((s) => s.deleteNodes);
  const copyStyles = useStudioStore((s) => s.copyStyles);
  const pasteStyles = useStudioStore((s) => s.pasteStyles);
  const setActiveLeftTool = useStudioStore((s) => s.setActiveLeftTool);
  const updateNodeAccessibility = useStudioStore((s) => s.updateNodeAccessibility);
  const createComponent = useStudioStore((s) => s.createComponentFromNode);

  const [tab, setTab] = useState<'design' | 'style' | 'content' | 'advanced'>('design');

  if (!project || !page || !layout.rightVisible) return null;

  const activeBp = project.settings.breakpoints.find((b) => b.id === activeBpId) || project.settings.breakpoints[0];

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = layout.rightWidth;
    const onMove = (ev: MouseEvent) => {
      updateLayout({ rightWidth: Math.max(250, Math.min(480, startW - (ev.clientX - startX))) });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  if (!node) {
    return (
      <aside
        className="h-full border-l flex flex-col shrink-0 relative"
        style={{ width: layout.rightWidth, background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}
      >
        <div onMouseDown={startResize} className="w-1 h-full absolute left-[-2px] top-0 cursor-col-resize hover:bg-indigo-500/60 z-30" />
        <div className="h-[36px] px-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--k-border-subtle)' }}>
          <span className="text-[11px] font-semibold uppercase tracking-wider">Inspecteur</span>
          <button type="button" onClick={() => updateLayout({ rightVisible: false })} className="p-0.5 rounded hover:bg-[var(--k-bg-hover)] cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-2" style={{ color: 'var(--k-text-muted)' }}>
          <Box className="w-8 h-8 opacity-30" />
          <div className="text-[12px] font-medium">Aucun élément sélectionné</div>
          <div className="text-[11px]">Cliquez sur un élément du canvas ou dans l’arbre des calques pour éditer ses propriétés.</div>
        </div>
      </aside>
    );
  }

  const effectiveStyles = resolveResponsiveStyles(node, project.settings.breakpoints, activeBpId, activeStateId);
  const bpOverrides = !activeBp.isBase ? node.responsiveStyles[activeBpId] || {} : {};
  const setStyle = (patch: Record<string, string | number | undefined>) => updateNodeStyles(node.id, patch);

  return (
    <aside
      className="h-full border-l flex flex-col shrink-0 relative"
      style={{ width: layout.rightWidth, background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}
    >
      <div onMouseDown={startResize} className="w-1 h-full absolute left-[-2px] top-0 cursor-col-resize hover:bg-indigo-500/60 z-30" />

      {/* Header sélection */}
      <div className="px-3 py-2 border-b flex flex-col gap-1.5" style={{ borderColor: 'var(--k-border-subtle)', background: 'var(--k-bg-panel)' }}>
        <div className="flex items-center justify-between gap-2">
          <input
            value={node.name}
            onChange={(e) => updateNode(node.id, { name: e.target.value }, 'Renommer élément', true)}
            className="bg-transparent font-semibold text-[12px] outline-none flex-1 min-w-0 truncate"
          />
          <div className="flex items-center gap-0.5 shrink-0">
            <button type="button" onClick={() => copyStyles(node.id)} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Copier styles">
              <Paintbrush className="w-3 h-3" />
            </button>
            <button type="button" onClick={() => pasteStyles(selectedIds)} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Coller styles">
              <Layers className="w-3 h-3" />
            </button>
            {node.id !== page.rootNodeId && (
              <>
                <button type="button" onClick={() => duplicateNodes(selectedIds)} className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer" title="Dupliquer">
                  <Copy className="w-3 h-3" />
                </button>
                <button type="button" onClick={() => deleteNodes(selectedIds)} className="w-6 h-6 rounded hover:bg-rose-500/20 text-rose-400 flex items-center justify-center cursor-pointer" title="Supprimer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Sélecteur Breakpoint actif + État */}
        <div className="flex items-center gap-1.5">
          <span
            className="text-[9.5px] px-1.5 py-0.5 rounded font-mono-num font-semibold shrink-0"
            style={{
              background: activeBp.isBase ? 'var(--k-bg-elevated)' : 'rgba(245,158,11,0.18)',
              color: activeBp.isBase ? 'var(--k-text-secondary)' : 'var(--k-amber)',
            }}
            title="Toutes les modifications s'appliquent au breakpoint actif"
          >
            {activeBp.shortLabel} {activeBp.width}px
          </span>
          <select
            value={activeStateId}
            onChange={(e) => setActiveState(e.target.value)}
            className="k-input h-5 px-1.5 text-[10px] flex-1"
            title="État CSS édité"
          >
            {ELEMENT_STATES.map((st) => (
              <option key={st.id} value={st.id}>État : {st.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Onglets */}
      <div className="grid grid-cols-4 border-b shrink-0 text-[10.5px]" style={{ borderColor: 'var(--k-border)', background: 'var(--k-bg-panel)' }}>
        {([
          { id: 'design', label: 'Layout', icon: Box },
          { id: 'style', label: 'Style', icon: Paintbrush },
          { id: 'content', label: 'Contenu', icon: Database },
          { id: 'advanced', label: 'Avancé', icon: Code2 },
        ] as const).map((t) => {
          const Icon = t.icon;
          const act = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="py-2 flex items-center justify-center gap-1 border-b-2 cursor-pointer transition-colors"
              style={{
                borderBottomColor: act ? 'var(--k-accent)' : 'transparent',
                color: act ? 'var(--k-accent)' : 'var(--k-text-muted)',
                fontWeight: act ? 600 : 500,
              }}
            >
              <Icon className="w-3 h-3" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenu scrollable */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'design' && (
          <LayoutSection
            styles={effectiveStyles}
            overrides={bpOverrides}
            onChange={setStyle}
            onResetOverride={(prop) => resetResponsiveOverride(node.id, prop)}
          />
        )}

        {tab === 'style' && (
          <StyleSection
            node={node}
            styles={effectiveStyles}
            onChange={setStyle}
            onUpdateNode={(patch) => updateNode(node.id, patch)}
            customFonts={project.settings.customFonts}
            tokens={project.settings.designTokens}
          />
        )}

        {tab === 'content' && (
          <>
            <Accordion title="Général" defaultOpen>
              <FieldRow label="Type">
                <span className="text-[11px] font-mono-num" style={{ color: 'var(--k-cyan)' }}>{node.type}</span>
              </FieldRow>
              <FieldRow label="ID HTML">
                <input
                  value={node.accessibility.htmlId || ''}
                  onChange={(e) => updateNodeAccessibility(node.id, { htmlId: e.target.value })}
                  placeholder="ex: hero"
                  className="k-input h-6 w-full px-2 text-[11px] font-mono-num"
                />
              </FieldRow>
              {['heading', 'paragraph', 'text', 'blockquote', 'div', 'section', 'header', 'footer', 'nav'].includes(node.type) && (
                <FieldRow label="Balise HTML">
                  <SelectInput
                    value={node.content.tag || 'div'}
                    options={['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'div', 'section', 'header', 'footer', 'nav', 'article', 'aside', 'blockquote'].map((t) => ({ value: t, label: `<${t}>` }))}
                    onChange={(v) => updateNodeContent(node.id, { tag: v as typeof node.content.tag })}
                  />
                </FieldRow>
              )}
              <FieldRow label="Verrouillé">
                <ToggleSwitch checked={node.locked} onChange={(v) => updateNode(node.id, { locked: v })} />
              </FieldRow>
              <FieldRow label="Masqué">
                <ToggleSwitch checked={node.hidden} onChange={(v) => updateNode(node.id, { hidden: v })} />
              </FieldRow>
            </Accordion>

            {node.content.text !== undefined && (
              <Accordion title="Contenu texte" defaultOpen>
                <textarea
                  value={node.content.text}
                  onChange={(e) => updateNodeContent(node.id, { text: e.target.value }, true)}
                  rows={3}
                  className="k-input w-full p-2 text-[11px] resize-y"
                />
                <FieldRow label="Effet typo">
                  <SelectInput
                    value={node.content.textEffect || 'none'}
                    options={[
                      { value: 'none', label: 'Aucun' },
                      { value: 'char-reveal', label: 'Lettre par lettre' },
                      { value: 'wave', label: 'Vague de lettres' },
                      { value: 'blur-reveal', label: 'Flou progressif' },
                      { value: 'gradient-flow', label: 'Dégradé animé' },
                    ]}
                    onChange={(v) => updateNodeContent(node.id, { textEffect: v as typeof node.content.textEffect })}
                  />
                </FieldRow>
              </Accordion>
            )}

            {node.type === 'link' && (
              <Accordion title="Lien" defaultOpen>
                <FieldRow label="URL / Ancre">
                  <input value={node.content.href || ''} onChange={(e) => updateNodeContent(node.id, { href: e.target.value })} className="k-input h-6 w-full px-2 text-[11px]" />
                </FieldRow>
                <FieldRow label="Cible">
                  <SelectInput value={node.content.target || '_self'} options={[{ value: '_self', label: 'Même onglet' }, { value: '_blank', label: 'Nouvel onglet' }]} onChange={(v) => updateNodeContent(node.id, { target: v as '_self' | '_blank' })} />
                </FieldRow>
              </Accordion>
            )}

            {['image', 'masked-image', 'overlay-image', 'video', 'bg-video', 'audio', 'product-card'].includes(node.type) && (
              <Accordion title="Média & Source" defaultOpen>
                <FieldRow label="URL Source">
                  <input value={node.content.src || ''} onChange={(e) => updateNodeContent(node.id, { src: e.target.value })} placeholder="https://..." className="k-input h-6 w-full px-2 text-[11px]" />
                </FieldRow>
                <FieldRow label="Texte Alt">
                  <input value={node.accessibility.alt || ''} onChange={(e) => updateNodeAccessibility(node.id, { alt: e.target.value })} placeholder="Description..." className="k-input h-6 w-full px-2 text-[11px]" />
                </FieldRow>
                <FieldRow label="Ajustement">
                  <SelectInput value={effectiveStyles.objectFit || 'cover'} options={['cover', 'contain', 'fill', 'none', 'scale-down'].map((v) => ({ value: v, label: v }))} onChange={(v) => setStyle({ objectFit: v as 'cover' })} />
                </FieldRow>
              </Accordion>
            )}

            {['contact-form', 'signup-form', 'login-box', 'form'].includes(node.type) && (
              <Accordion title="Configuration Formulaire" defaultOpen>
                <FieldRow label="Endpoint API">
                  <input value={node.content.formEndpoint || ''} onChange={(e) => updateNodeContent(node.id, { formEndpoint: e.target.value })} placeholder="https://api..." className="k-input h-6 w-full px-2 text-[11px]" />
                </FieldRow>
                <FieldRow label="Msg succès">
                  <input value={node.content.formSuccessMsg || ''} onChange={(e) => updateNodeContent(node.id, { formSuccessMsg: e.target.value })} className="k-input h-6 w-full px-2 text-[11px]" />
                </FieldRow>
                <div className="text-[10px] p-2 rounded border" style={{ borderColor: 'var(--k-amber)', color: 'var(--k-amber)', background: 'rgba(245,158,11,0.08)' }}>
                  La validation client est intégrée. L’envoi serveur/email nécessite un endpoint backend.
                </div>
              </Accordion>
            )}

            {node.type === 'progress' && (
              <Accordion title="Progression" defaultOpen>
                <FieldRow label={`Valeur (${node.content.progressValue ?? 0}%)`}>
                  <input type="range" min={0} max={100} value={node.content.progressValue ?? 0} onChange={(e) => updateNodeContent(node.id, { progressValue: Number(e.target.value) })} className="w-full accent-indigo-500" />
                </FieldRow>
              </Accordion>
            )}

            {/* Liaison CMS */}
            {project.collections.length > 0 && (
              <Accordion title="Liaison CMS dynamique" defaultOpen={false}>
                <FieldRow label="Collection">
                  <SelectInput
                    value={node.content.cmsCollectionId || ''}
                    options={[{ value: '', label: 'Aucune' }, ...project.collections.map((c) => ({ value: c.id, label: c.name }))]}
                    onChange={(v) => updateNodeContent(node.id, { cmsCollectionId: v || undefined })}
                  />
                </FieldRow>
              </Accordion>
            )}

            {/* Raccourcis rapides Animations / Interactions / Composant */}
            <Accordion title="Actions rapides" defaultOpen>
              <div className="flex flex-col gap-1.5">
                <button type="button" onClick={() => setActiveLeftTool('animations')} className="h-7 rounded-md border text-[11px] flex items-center justify-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer" style={{ borderColor: 'var(--k-border-strong)', color: 'var(--k-cyan)' }}>
                  <Sparkles className="w-3.5 h-3.5" /> Animations ({node.animations.length})
                </button>
                <button type="button" onClick={() => setActiveLeftTool('interactions')} className="h-7 rounded-md border text-[11px] flex items-center justify-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer" style={{ borderColor: 'var(--k-border-strong)' }}>
                  Interactions visuelles
                </button>
                {node.id !== page.rootNodeId && (
                  <button type="button" onClick={() => createComponent(node.id, node.name, 'global')} className="h-7 rounded-md border text-[11px] flex items-center justify-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer" style={{ borderColor: 'var(--k-border-strong)', color: 'var(--k-purple)' }}>
                    Convertir en composant
                  </button>
                )}
              </div>
            </Accordion>
          </>
        )}

        {tab === 'advanced' && (
          <ResponsiveStateSection
            node={node}
            activeBp={activeBp}
            onToggleHiddenAtBp={() => toggleNodeHiddenAtBreakpoint(node.id)}
            onUpdateContent={(p) => updateNodeContent(node.id, p)}
            onUpdateAccessibility={(p) => updateNodeAccessibility(node.id, p)}
            onUpdateStyles={setStyle}
          />
        )}
      </div>
    </aside>
  );
}
