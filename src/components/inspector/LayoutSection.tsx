import { RotateCcw } from 'lucide-react';
import type { StyleProperties } from '../../types/studio';
import { Accordion, FieldRow, SelectInput, UnitInput } from '../ui/Primitives';

export function LayoutSection({
  styles,
  overrides,
  onChange,
  onResetOverride,
}: {
  styles: StyleProperties;
  overrides: Partial<StyleProperties>;
  onChange: (patch: Partial<StyleProperties>) => void;
  onResetOverride: (prop: string) => void;
}) {
  const ovBadge = (prop: string) =>
    prop in overrides ? (
      <button
        type="button"
        onClick={() => onResetOverride(prop)}
        title="Surcharge responsive active — cliquer pour réinitialiser"
        className="text-amber-400 hover:text-amber-300 cursor-pointer"
      >
        <RotateCcw className="w-2.5 h-2.5" />
      </button>
    ) : null;

  const isFlex = styles.display === 'flex' || styles.display === 'inline-flex';
  const isGrid = styles.display === 'grid';

  return (
    <>
      <Accordion title="Dimensions" defaultOpen>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            <span className="flex items-center gap-1">Largeur {ovBadge('width')}</span>
            <UnitInput value={styles.width} onChange={(v) => onChange({ width: v })} />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            <span className="flex items-center gap-1">Hauteur {ovBadge('height')}</span>
            <UnitInput value={styles.height} onChange={(v) => onChange({ height: v })} />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Min W
            <UnitInput value={styles.minWidth} onChange={(v) => onChange({ minWidth: v })} />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Max W
            <UnitInput value={styles.maxWidth} onChange={(v) => onChange({ maxWidth: v })} />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Min H
            <UnitInput value={styles.minHeight} onChange={(v) => onChange({ minHeight: v })} />
          </label>
          <label className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
            Max H
            <UnitInput value={styles.maxHeight} onChange={(v) => onChange({ maxHeight: v })} />
          </label>
        </div>
        <FieldRow label="Overflow">
          <SelectInput
            value={styles.overflow || 'visible'}
            options={[
              { value: 'visible', label: 'visible' },
              { value: 'hidden', label: 'hidden' },
              { value: 'auto', label: 'auto' },
              { value: 'scroll', label: 'scroll' },
            ]}
            onChange={(v) => onChange({ overflow: v })}
          />
        </FieldRow>
      </Accordion>

      <Accordion title="Disposition (Flex / Grid)" defaultOpen>
        <FieldRow label="Display" badge={ovBadge('display')}>
          <SelectInput
            value={styles.display || 'block'}
            options={[
              { value: 'block', label: 'Block' },
              { value: 'flex', label: 'Flexbox' },
              { value: 'grid', label: 'CSS Grid' },
              { value: 'inline-flex', label: 'Inline Flex' },
              { value: 'inline-block', label: 'Inline Block' },
              { value: 'inline', label: 'Inline' },
              { value: 'none', label: 'None (Masqué)' },
            ]}
            onChange={(v) => onChange({ display: v })}
          />
        </FieldRow>

        {isFlex && (
          <>
            <FieldRow label="Direction">
              <SelectInput
                value={styles.flexDirection || 'row'}
                options={[
                  { value: 'row', label: 'Ligne →' },
                  { value: 'column', label: 'Colonne ↓' },
                  { value: 'row-reverse', label: 'Ligne inversée ←' },
                  { value: 'column-reverse', label: 'Colonne inversée ↑' },
                ]}
                onChange={(v) => onChange({ flexDirection: v as StyleProperties['flexDirection'] })}
              />
            </FieldRow>
            <FieldRow label="Aligner">
              <SelectInput
                value={styles.alignItems || 'stretch'}
                options={['stretch', 'flex-start', 'center', 'flex-end', 'baseline'].map((v) => ({ value: v, label: v }))}
                onChange={(v) => onChange({ alignItems: v })}
              />
            </FieldRow>
            <FieldRow label="Justifier">
              <SelectInput
                value={styles.justifyContent || 'flex-start'}
                options={['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'].map((v) => ({ value: v, label: v }))}
                onChange={(v) => onChange({ justifyContent: v })}
              />
            </FieldRow>
            <FieldRow label="Wrap">
              <SelectInput
                value={styles.flexWrap || 'nowrap'}
                options={[{ value: 'nowrap', label: 'Sans retour' }, { value: 'wrap', label: 'Retour ligne' }]}
                onChange={(v) => onChange({ flexWrap: v as StyleProperties['flexWrap'] })}
              />
            </FieldRow>
          </>
        )}

        {isGrid && (
          <>
            <FieldRow label="Colonnes" badge={ovBadge('gridTemplateColumns')}>
              <input
                value={styles.gridTemplateColumns || ''}
                onChange={(e) => onChange({ gridTemplateColumns: e.target.value })}
                placeholder="repeat(3, 1fr)"
                className="k-input h-6 w-full px-1.5 text-[10.5px] font-mono-num"
              />
            </FieldRow>
            <FieldRow label="Lignes">
              <input
                value={styles.gridTemplateRows || ''}
                onChange={(e) => onChange({ gridTemplateRows: e.target.value })}
                placeholder="auto"
                className="k-input h-6 w-full px-1.5 text-[10.5px] font-mono-num"
              />
            </FieldRow>
          </>
        )}

        {(isFlex || isGrid) && (
          <FieldRow label="Gap">
            <UnitInput value={styles.gap} onChange={(v) => onChange({ gap: v })} />
          </FieldRow>
        )}
      </Accordion>

      <Accordion title="Position" defaultOpen={false}>
        <FieldRow label="Position">
          <SelectInput
            value={styles.position || 'relative'}
            options={['static', 'relative', 'absolute', 'fixed', 'sticky'].map((v) => ({ value: v, label: v }))}
            onChange={(v) => onChange({ position: v as StyleProperties['position'] })}
          />
        </FieldRow>
        <div className="grid grid-cols-2 gap-1.5">
          {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
            <label key={side} className="flex flex-col gap-0.5 text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
              {side.toUpperCase()}
              <UnitInput value={styles[side]} onChange={(v) => onChange({ [side]: v })} />
            </label>
          ))}
        </div>
        <FieldRow label="Z-Index">
          <input
            type="number"
            value={styles.zIndex ?? ''}
            onChange={(e) => onChange({ zIndex: e.target.value === '' ? undefined : Number(e.target.value) })}
            placeholder="auto"
            className="k-input h-6 w-full px-2 text-[11px] font-mono-num"
          />
        </FieldRow>
      </Accordion>

      <Accordion title="Espacement (Margin / Padding)" defaultOpen>
        <div className="rounded-lg border p-2 text-[9px] font-mono-num flex flex-col gap-1.5" style={{ borderColor: 'var(--k-border)', background: 'rgba(245,158,11,0.06)' }}>
          <div className="text-center text-amber-400/80 uppercase tracking-wider">Margin</div>
          <div className="flex justify-center">
            <input value={styles.marginTop || ''} onChange={(e) => onChange({ marginTop: e.target.value })} placeholder="0px" className="w-14 text-center bg-transparent border-b border-amber-500/30 outline-none text-[10.5px]" />
          </div>
          <div className="flex items-center gap-1">
            <input value={styles.marginLeft || ''} onChange={(e) => onChange({ marginLeft: e.target.value })} placeholder="0px" className="w-11 text-center bg-transparent outline-none text-[10.5px]" />
            <div className="flex-1 rounded border p-2 flex flex-col gap-1" style={{ borderColor: 'rgba(16,185,129,0.4)', background: 'rgba(16,185,129,0.07)' }}>
              <div className="text-center text-emerald-400/80 uppercase tracking-wider">Padding</div>
              <div className="flex justify-center">
                <input value={styles.paddingTop || ''} onChange={(e) => onChange({ paddingTop: e.target.value })} placeholder="0px" className="w-12 text-center bg-transparent border-b border-emerald-500/30 outline-none text-[10.5px]" />
              </div>
              <div className="flex justify-between items-center">
                <input value={styles.paddingLeft || ''} onChange={(e) => onChange({ paddingLeft: e.target.value })} placeholder="0px" className="w-11 text-center bg-transparent outline-none text-[10.5px]" />
                <span className="text-[8px] opacity-40">BOX</span>
                <input value={styles.paddingRight || ''} onChange={(e) => onChange({ paddingRight: e.target.value })} placeholder="0px" className="w-11 text-center bg-transparent outline-none text-[10.5px]" />
              </div>
              <div className="flex justify-center">
                <input value={styles.paddingBottom || ''} onChange={(e) => onChange({ paddingBottom: e.target.value })} placeholder="0px" className="w-12 text-center bg-transparent border-t border-emerald-500/30 outline-none text-[10.5px]" />
              </div>
            </div>
            <input value={styles.marginRight || ''} onChange={(e) => onChange({ marginRight: e.target.value })} placeholder="0px" className="w-11 text-center bg-transparent outline-none text-[10.5px]" />
          </div>
          <div className="flex justify-center">
            <input value={styles.marginBottom || ''} onChange={(e) => onChange({ marginBottom: e.target.value })} placeholder="0px" className="w-14 text-center bg-transparent border-t border-amber-500/30 outline-none text-[10.5px]" />
          </div>
        </div>
      </Accordion>
    </>
  );
}
