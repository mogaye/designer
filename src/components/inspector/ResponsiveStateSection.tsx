import type { Breakpoint, NodeAccessibility, StudioNode, StyleProperties } from '../../types/studio';
import { getContrastRatio } from '../../core/utils';
import { Accordion, FieldRow, ToggleSwitch } from '../ui/Primitives';

export function ResponsiveStateSection({
  node,
  activeBp,
  onToggleHiddenAtBp,
  onUpdateContent,
  onUpdateAccessibility,
  onUpdateStyles,
}: {
  node: StudioNode;
  activeBp: Breakpoint;
  onToggleHiddenAtBp: () => void;
  onUpdateContent: (p: Partial<StudioNode['content']>) => void;
  onUpdateAccessibility: (p: Partial<NodeAccessibility>) => void;
  onUpdateStyles: (p: Partial<StyleProperties>) => void;
}) {
  const hiddenAtBp = Boolean(node.responsiveHidden[activeBp.id]);
  const contrast =
    node.styles.color && node.styles.backgroundColor
      ? getContrastRatio(node.styles.color, node.styles.backgroundColor)
      : null;

  return (
    <>
      <Accordion title={`Responsive — ${activeBp.name}`} defaultOpen>
        <FieldRow label="Masquer ici">
          <ToggleSwitch checked={hiddenAtBp} onChange={onToggleHiddenAtBp} />
        </FieldRow>
        <div className="text-[10.5px] leading-snug" style={{ color: 'var(--k-text-muted)' }}>
          Les styles modifiés quand un breakpoint autre que <strong>Grand écran (XL)</strong> est actif sont stockés comme surcharges isolées sans altérer les autres écrans.
        </div>
        <FieldRow label="Surcharges actives">
          <span className="font-mono-num text-[11px]" style={{ color: 'var(--k-amber)' }}>
            {Object.keys(node.responsiveStyles[activeBp.id] || {}).length}
          </span>
        </FieldRow>
      </Accordion>

      <Accordion title="Accessibilité (ARIA / WCAG)" defaultOpen>
        <FieldRow label="Rôle ARIA">
          <input value={node.accessibility.role || ''} onChange={(e) => onUpdateAccessibility({ role: e.target.value })} placeholder="ex: button, region" className="k-input h-6 w-full px-2 text-[11px]" />
        </FieldRow>
        <FieldRow label="aria-label">
          <input value={node.accessibility.ariaLabel || ''} onChange={(e) => onUpdateAccessibility({ ariaLabel: e.target.value })} placeholder="Libellé lecteur d'écran" className="k-input h-6 w-full px-2 text-[11px]" />
        </FieldRow>
        <FieldRow label="tabIndex">
          <input type="number" value={node.accessibility.tabIndex ?? ''} onChange={(e) => onUpdateAccessibility({ tabIndex: e.target.value === '' ? undefined : Number(e.target.value) })} placeholder="0" className="k-input h-6 w-full px-2 text-[11px] font-mono-num" />
        </FieldRow>
        <FieldRow label="aria-hidden">
          <ToggleSwitch checked={Boolean(node.accessibility.ariaHidden)} onChange={(v) => onUpdateAccessibility({ ariaHidden: v })} />
        </FieldRow>
        {contrast !== null && (
          <div
            className="p-2 rounded border text-[10.5px] font-mono-num flex items-center justify-between"
            style={{
              borderColor: contrast >= 4.5 ? 'var(--k-emerald)' : 'var(--k-amber)',
              color: contrast >= 4.5 ? 'var(--k-emerald)' : 'var(--k-amber)',
            }}
          >
            <span>Contraste texte/fond</span>
            <strong>{contrast.toFixed(2)}:1 {contrast >= 7 ? 'AAA' : contrast >= 4.5 ? 'AA' : 'Faible'}</strong>
          </div>
        )}
      </Accordion>

      <Accordion title="Code personnalisé" defaultOpen>
        <label className="flex flex-col gap-1 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
          Classes CSS additionnelles
          <input
            value={node.content.customClasses || ''}
            onChange={(e) => onUpdateContent({ customClasses: e.target.value })}
            placeholder="ex: shadow-glow custom-card"
            className="k-input h-6 px-2 text-[11px] font-mono-num"
          />
        </label>
        <label className="flex flex-col gap-1 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
          Déclarations CSS libres (ex: mix-blend-mode: screen;)
          <textarea
            value={node.styles.customCss || ''}
            onChange={(e) => onUpdateStyles({ customCss: e.target.value })}
            rows={4}
            placeholder="writing-mode: vertical-rl;"
            className="k-input p-2 text-[10.5px] font-mono-num resize-y"
          />
        </label>
        <label className="flex flex-col gap-1 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
          Remplacement HTML brut (conservé intact à l’export)
          <textarea
            value={node.content.customHtmlOverride || ''}
            onChange={(e) => onUpdateContent({ customHtmlOverride: e.target.value })}
            rows={3}
            placeholder="Optionnel : HTML personnalisé..."
            className="k-input p-2 text-[10.5px] font-mono-num resize-y"
          />
        </label>
      </Accordion>
    </>
  );
}
