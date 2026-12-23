import { Plus, Trash2 } from 'lucide-react';
import { CLIP_PATH_PRESETS, GOOGLE_FONTS_CATALOG } from '../../core/constants';
import { uid } from '../../core/utils';
import type { CustomFont, DesignToken, StudioNode, StyleProperties } from '../../types/studio';
import { Accordion, ColorPicker, FieldRow, SelectInput, UnitInput } from '../ui/Primitives';

export function StyleSection({
  node,
  styles,
  onChange,
  onUpdateNode,
  customFonts,
  tokens,
}: {
  node: StudioNode;
  styles: StyleProperties;
  onChange: (patch: Partial<StyleProperties>) => void;
  onUpdateNode: (patch: Partial<StudioNode>) => void;
  customFonts: CustomFont[];
  tokens: DesignToken[];
}) {
  const fontOptions = [
    ...customFonts.map((f) => ({ value: f.family, label: `★ ${f.family}` })),
    ...GOOGLE_FONTS_CATALOG.map((f) => ({ value: f.family, label: f.family })),
  ];

  const addShadowLayer = () => {
    const existing = node.shadowLayers || [];
    onUpdateNode({
      shadowLayers: [...existing, { id: uid('sh'), x: 0, y: 12, blur: 28, spread: -4, color: 'rgba(0,0,0,0.45)' }],
    });
  };

  return (
    <>
      <Accordion title="Typographie" defaultOpen>
        <FieldRow label="Police">
          <SelectInput
            value={styles.fontFamily?.split(',')[0]?.replace(/['"]/g, '').trim() || 'Inter'}
            options={fontOptions}
            onChange={(v) => onChange({ fontFamily: `"${v}", sans-serif` })}
          />
        </FieldRow>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Taille
            <UnitInput value={styles.fontSize} onChange={(v) => onChange({ fontSize: v })} />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Graisse
            <SelectInput
              value={String(styles.fontWeight || '400')}
              options={['300', '400', '500', '600', '700', '800', '900'].map((w) => ({ value: w, label: w }))}
              onChange={(v) => onChange({ fontWeight: v })}
            />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Interligne
            <input value={styles.lineHeight || ''} onChange={(e) => onChange({ lineHeight: e.target.value })} placeholder="1.5" className="k-input h-[26px] px-2 text-[11px] font-mono-num" />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Interlettrage
            <UnitInput value={styles.letterSpacing} onChange={(v) => onChange({ letterSpacing: v })} units={['px', 'em', 'rem']} />
          </label>
        </div>
        <FieldRow label="Alignement">
          <div className="grid grid-cols-4 gap-0.5 w-full">
            {(['left', 'center', 'right', 'justify'] as const).map((al) => (
              <button
                key={al}
                type="button"
                onClick={() => onChange({ textAlign: al })}
                className="h-6 rounded border text-[10px] cursor-pointer capitalize"
                style={{
                  background: styles.textAlign === al ? 'var(--k-accent-soft)' : 'var(--k-bg-input)',
                  borderColor: styles.textAlign === al ? 'var(--k-accent)' : 'var(--k-border)',
                  color: styles.textAlign === al ? 'var(--k-accent)' : 'var(--k-text-muted)',
                }}
              >
                {al[0].toUpperCase()}
              </button>
            ))}
          </div>
        </FieldRow>
        <FieldRow label="Couleur">
          <ColorPicker value={styles.color} onChange={(v) => onChange({ color: v })} />
        </FieldRow>
        <FieldRow label="Casse">
          <SelectInput
            value={styles.textTransform || 'none'}
            options={[
              { value: 'none', label: 'Normale' },
              { value: 'uppercase', label: 'MAJUSCULES' },
              { value: 'lowercase', label: 'minuscules' },
              { value: 'capitalize', label: 'Capitale' },
            ]}
            onChange={(v) => onChange({ textTransform: v as StyleProperties['textTransform'] })}
          />
        </FieldRow>
        <FieldRow label="Contour texte">
          <input value={styles.webkitTextStroke || ''} onChange={(e) => onChange({ webkitTextStroke: e.target.value })} placeholder="1px #6366f1" className="k-input h-6 w-full px-2 text-[10.5px] font-mono-num" />
        </FieldRow>
        <FieldRow label="Ombre texte">
          <input value={styles.textShadow || ''} onChange={(e) => onChange({ textShadow: e.target.value })} placeholder="0 4px 12px rgba(0,0,0,.4)" className="k-input h-6 w-full px-2 text-[10.5px] font-mono-num" />
        </FieldRow>
        <FieldRow label="Dégradé texte">
          <button
            type="button"
            onClick={() =>
              onChange({
                backgroundImage: 'linear-gradient(135deg,#818cf8 0%,#22d3ee 100%)',
                backgroundClip: 'text',
                webkitTextFillColor: 'transparent',
              })
            }
            className="text-[10px] px-2 py-1 rounded border hover:bg-[var(--k-bg-hover)] cursor-pointer w-full"
            style={{ borderColor: 'var(--k-border)' }}
          >
            Appliquer dégradé
          </button>
        </FieldRow>
      </Accordion>

      <Accordion title="Couleurs & Arrière-plan" defaultOpen>
        <FieldRow label="Fond uni">
          <ColorPicker value={styles.backgroundColor} onChange={(v) => onChange({ backgroundColor: v })} />
        </FieldRow>
        <FieldRow label="Dégradé / Image">
          <ColorPicker value={styles.backgroundImage} onChange={(v) => onChange({ backgroundImage: v })} allowGradient />
        </FieldRow>
        <FieldRow label="Taille fond">
          <SelectInput value={styles.backgroundSize || 'cover'} options={['cover', 'contain', 'auto', '100% 100%'].map((v) => ({ value: v, label: v }))} onChange={(v) => onChange({ backgroundSize: v })} />
        </FieldRow>
        <FieldRow label="Mélange">
          <SelectInput value={styles.mixBlendMode || 'normal'} options={['normal', 'multiply', 'screen', 'overlay', 'lighten', 'darken'].map((v) => ({ value: v, label: v }))} onChange={(v) => onChange({ mixBlendMode: v })} />
        </FieldRow>
        <FieldRow label={`Opacité (${Math.round(Number(styles.opacity ?? 1) * 100)}%)`}>
          <input type="range" min={0} max={1} step={0.02} value={Number(styles.opacity ?? 1)} onChange={(e) => onChange({ opacity: Number(e.target.value) })} className="w-full accent-indigo-500" />
        </FieldRow>
        {/* Tokens rapides */}
        <div className="pt-1 flex flex-wrap gap-1">
          {tokens.filter((t) => t.category === 'color').map((tk) => (
            <button
              key={tk.id}
              type="button"
              onClick={() => onChange({ backgroundColor: `var(${tk.cssVar})` })}
              className="w-5 h-5 rounded border cursor-pointer"
              style={{ background: tk.value, borderColor: 'var(--k-border-strong)' }}
              title={`Appliquer variable ${tk.cssVar}`}
            />
          ))}
        </div>
      </Accordion>

      <Accordion title="Bordures & Arrondis" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Épaisseur
            <UnitInput value={styles.borderWidth} onChange={(v) => onChange({ borderWidth: v })} />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Style
            <SelectInput value={styles.borderStyle || 'solid'} options={['none', 'solid', 'dashed', 'dotted', 'double'].map((v) => ({ value: v, label: v }))} onChange={(v) => onChange({ borderStyle: v })} />
          </label>
        </div>
        <FieldRow label="Couleur">
          <ColorPicker value={styles.borderColor} onChange={(v) => onChange({ borderColor: v })} />
        </FieldRow>
        <FieldRow label="Rayon global">
          <UnitInput value={styles.borderRadius} onChange={(v) => onChange({ borderRadius: v })} />
        </FieldRow>
        <FieldRow label="Outline offset">
          <UnitInput value={styles.outlineOffset} onChange={(v) => onChange({ outlineOffset: v })} />
        </FieldRow>
      </Accordion>

      <Accordion title="Ombres multiples" defaultOpen={false}>
        <button type="button" onClick={addShadowLayer} className="h-6 rounded border text-[10px] flex items-center justify-center gap-1 hover:bg-[var(--k-bg-hover)] cursor-pointer" style={{ borderColor: 'var(--k-border)' }}>
          <Plus className="w-3 h-3" /> Ajouter une ombre
        </button>
        {(node.shadowLayers || []).map((sh) => (
          <div key={sh.id} className="p-2 rounded border flex flex-col gap-1 text-[10px]" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1"><input type="checkbox" checked={Boolean(sh.inset)} onChange={(e) => onUpdateNode({ shadowLayers: (node.shadowLayers || []).map((x) => (x.id === sh.id ? { ...x, inset: e.target.checked } : x)) })} /> Inset</label>
              <button type="button" onClick={() => onUpdateNode({ shadowLayers: (node.shadowLayers || []).filter((x) => x.id !== sh.id) })} className="text-rose-400 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(['x', 'y', 'blur', 'spread'] as const).map((k) => (
                <input key={k} type="number" value={sh[k]} onChange={(e) => onUpdateNode({ shadowLayers: (node.shadowLayers || []).map((x) => (x.id === sh.id ? { ...x, [k]: Number(e.target.value) } : x)) })} className="k-input h-5 px-1 text-[10px] font-mono-num" title={k} />
              ))}
            </div>
            <ColorPicker value={sh.color} onChange={(v) => onUpdateNode({ shadowLayers: (node.shadowLayers || []).map((x) => (x.id === sh.id ? { ...x, color: v } : x)) })} />
          </div>
        ))}
        <FieldRow label="CSS libre">
          <input value={styles.boxShadow || ''} onChange={(e) => onChange({ boxShadow: e.target.value })} placeholder="0 12px 32px rgba(0,0,0,.4)" className="k-input h-6 w-full px-1.5 text-[10px] font-mono-num" />
        </FieldRow>
      </Accordion>

      <Accordion title="Filtres & Masques (Clip-path)" defaultOpen={false}>
        <FieldRow label="Filtre CSS">
          <input value={styles.filter || ''} onChange={(e) => onChange({ filter: e.target.value })} placeholder="blur(4px) saturate(1.2)" className="k-input h-6 w-full px-1.5 text-[10px] font-mono-num" />
        </FieldRow>
        <FieldRow label="Backdrop Blur">
          <input value={styles.backdropFilter || ''} onChange={(e) => onChange({ backdropFilter: e.target.value })} placeholder="blur(16px)" className="k-input h-6 w-full px-1.5 text-[10px] font-mono-num" />
        </FieldRow>
        <FieldRow label="Forme / Masque">
          <SelectInput value={styles.clipPath || ''} options={CLIP_PATH_PRESETS.map((p) => ({ value: p.value, label: p.label }))} onChange={(v) => onChange({ clipPath: v || undefined })} />
        </FieldRow>
      </Accordion>

      <Accordion title="Transformations 2D / 3D" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Rotate (°)
            <input type="number" value={styles.rotate ?? 0} onChange={(e) => onChange({ rotate: Number(e.target.value) })} className="k-input h-6 px-1.5 font-mono-num text-[11px]" />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Scale X/Y
            <input type="number" step="0.05" value={styles.scaleX ?? 1} onChange={(e) => onChange({ scaleX: Number(e.target.value), scaleY: Number(e.target.value) })} className="k-input h-6 px-1.5 font-mono-num text-[11px]" />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Skew X (°)
            <input type="number" value={styles.skewX ?? 0} onChange={(e) => onChange({ skewX: Number(e.target.value) })} className="k-input h-6 px-1.5 font-mono-num text-[11px]" />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Perspective
            <UnitInput value={styles.perspective} onChange={(v) => onChange({ perspective: v })} />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Rotate X (°)
            <input type="number" value={styles.rotateX ?? 0} onChange={(e) => onChange({ rotateX: Number(e.target.value) })} className="k-input h-6 px-1.5 font-mono-num text-[11px]" />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Rotate Y (°)
            <input type="number" value={styles.rotateY ?? 0} onChange={(e) => onChange({ rotateY: Number(e.target.value) })} className="k-input h-6 px-1.5 font-mono-num text-[11px]" />
          </label>
        </div>
        <FieldRow label="Origine">
          <SelectInput value={styles.transformOrigin || 'center'} options={['center', 'top left', 'top right', 'bottom left', 'bottom right', 'top center'].map((v) => ({ value: v, label: v }))} onChange={(v) => onChange({ transformOrigin: v })} />
        </FieldRow>
      </Accordion>
    </>
  );
}
