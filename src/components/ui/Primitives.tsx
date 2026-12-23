import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Pipette, X } from 'lucide-react';
import { COLOR_PALETTES } from '../../core/constants';
import { hexToRgb, rgbToHsl, rgbToOklchApprox } from '../../core/utils';

export function Accordion({
  title,
  defaultOpen = true,
  badge,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  badge?: string | number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b" style={{ borderColor: 'var(--k-border-subtle)' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-semibold uppercase tracking-wider hover:bg-[var(--k-bg-hover)] transition-colors cursor-pointer"
        style={{ color: 'var(--k-text-secondary)' }}
      >
        <span className="flex items-center gap-1.5">
          {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          {title}
        </span>
        {badge !== undefined && (
          <span
            className="text-[10px] font-mono-num px-1.5 py-0.5 rounded"
            style={{ background: 'var(--k-accent-soft)', color: 'var(--k-accent)' }}
          >
            {badge}
          </span>
        )}
      </button>
      {open && <div className="px-3 pb-3 pt-1 flex flex-col gap-2.5">{children}</div>}
    </div>
  );
}

export function FieldRow({ label, children, badge }: { label: string; children: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 min-h-[26px]">
      <label className="text-[11px] shrink-0 flex items-center gap-1" style={{ color: 'var(--k-text-muted)' }}>
        {label}
        {badge}
      </label>
      <div className="flex-1 max-w-[168px] flex items-center justify-end gap-1">{children}</div>
    </div>
  );
}

export function UnitInput({
  value,
  onChange,
  placeholder = 'auto',
  units = ['px', '%', 'rem', 'em', 'vw', 'vh', 'auto'],
}: {
  value: string | number | undefined;
  onChange: (val: string) => void;
  placeholder?: string;
  units?: string[];
}) {
  const str = value === undefined ? '' : String(value);
  const match = str.match(/^(-?\d*\.?\d+)([a-z%]*)$/i);
  const numPart = match ? match[1] : str === 'auto' || str === 'fit-content' ? '' : str;
  const unitPart = match ? match[2] || 'px' : str === 'auto' ? 'auto' : units[0];

  const handleNum = (nextNum: string) => {
    if (nextNum === '') {
      onChange('');
      return;
    }
    if (/^-?\d*\.?\d+$/.test(nextNum)) {
      onChange(`${nextNum}${unitPart === 'auto' ? 'px' : unitPart}`);
    } else {
      onChange(nextNum);
    }
  };

  return (
    <div className="flex items-center w-full h-[26px] rounded-md border overflow-hidden" style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}>
      <input
        type="text"
        value={numPart}
        onChange={(e) => handleNum(e.target.value)}
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent px-1.5 text-[11px] font-mono-num outline-none"
        style={{ color: 'var(--k-text)' }}
      />
      <select
        value={units.includes(unitPart) ? unitPart : units[0]}
        onChange={(e) => {
          const u = e.target.value;
          if (u === 'auto' || u === 'fit-content') onChange(u);
          else onChange(`${numPart || '0'}${u}`);
        }}
        className="h-full bg-transparent text-[10px] px-1 border-l outline-none cursor-pointer"
        style={{ borderColor: 'var(--k-border-subtle)', color: 'var(--k-text-muted)' }}
      >
        {units.map((u) => (
          <option key={u} value={u} style={{ background: 'var(--k-bg-panel)', color: 'var(--k-text)' }}>
            {u}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ColorPicker({
  value,
  onChange,
  allowGradient = false,
}: {
  value: string | undefined;
  onChange: (val: string) => void;
  allowGradient?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<'hex' | 'rgb' | 'hsl' | 'oklch'>('hex');
  const display = value || 'transparent';
  const rgb = hexToRgb(display);

  const formatted = (() => {
    if (!rgb) return display;
    if (format === 'rgb') return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
    if (format === 'hsl') {
      const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
      return `hsl(${h}, ${s}%, ${l}%)`;
    }
    if (format === 'oklch') return rgbToOklchApprox(rgb[0], rgb[1], rgb[2]);
    return display;
  })();

  const handleEyeDropper = async () => {
    const win = window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } };
    if (win.EyeDropper) {
      try {
        const res = await new win.EyeDropper().open();
        onChange(res.sRGBHex);
      } catch {
        // user cancelled
      }
    }
  };

  return (
    <div className="relative w-full">
      <div className="flex items-center gap-1 h-[26px] px-1.5 rounded-md border" style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="w-4 h-4 rounded-sm shrink-0 border k-checkerboard cursor-pointer"
          style={{ background: display, borderColor: 'var(--k-border-strong)' }}
          title="Ouvrir le sélecteur"
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="transparent"
          className="w-full min-w-0 bg-transparent text-[11px] font-mono-num outline-none"
          style={{ color: 'var(--k-text)' }}
        />
        {typeof window !== 'undefined' && 'EyeDropper' in window && (
          <button
            type="button"
            onClick={handleEyeDropper}
            className="p-0.5 hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--k-text-muted)' }}
            title="Pipette"
          >
            <Pipette className="w-3 h-3" />
          </button>
        )}
      </div>

      {open && (
        <div
          className="absolute right-0 top-[30px] z-50 w-[238px] p-2.5 rounded-lg border shadow-2xl flex flex-col gap-2"
          style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border-strong)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex gap-1">
              {(['hex', 'rgb', 'hsl', 'oklch'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className="text-[10px] px-1.5 py-0.5 rounded uppercase cursor-pointer"
                  style={{
                    background: format === f ? 'var(--k-accent-soft)' : 'transparent',
                    color: format === f ? 'var(--k-accent)' : 'var(--k-text-muted)',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setOpen(false)} className="cursor-pointer" style={{ color: 'var(--k-text-muted)' }}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={display.startsWith('#') && display.length === 7 ? display : '#6366f1'}
              onChange={(e) => onChange(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
            />
            <input
              type="text"
              value={formatted}
              onChange={(e) => onChange(e.target.value)}
              className="k-input flex-1 h-7 px-2 text-[10px] font-mono-num"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            {COLOR_PALETTES.slice(0, 3).map((pal) => (
              <div key={pal.name}>
                <div className="text-[9px] mb-1" style={{ color: 'var(--k-text-muted)' }}>
                  {pal.name}
                </div>
                <div className="grid grid-cols-8 gap-1">
                  {pal.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onChange(c)}
                      className="w-5 h-5 rounded-sm border cursor-pointer hover:scale-110 transition-transform"
                      style={{ background: c, borderColor: 'var(--k-border-strong)' }}
                      title={c}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          {allowGradient && (
            <div className="flex flex-wrap gap-1 pt-1 border-t" style={{ borderColor: 'var(--k-border-subtle)' }}>
              {[
                'linear-gradient(135deg, #6366f1, #22d3ee)',
                'linear-gradient(135deg, #f43f5e, #f97316)',
                'radial-gradient(circle, rgba(99,102,241,0.35), transparent 70%)',
                'conic-gradient(from 0deg, #6366f1, #a855f7, #22d3ee, #6366f1)',
              ].map((g, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onChange(g)}
                  className="w-10 h-5 rounded border cursor-pointer"
                  style={{ background: g, borderColor: 'var(--k-border-strong)' }}
                  title="Appliquer dégradé"
                />
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => { onChange('transparent'); setOpen(false); }}
            className="text-[10px] py-1 rounded border cursor-pointer hover:bg-[var(--k-bg-hover)]"
            style={{ borderColor: 'var(--k-border)', color: 'var(--k-text-secondary)' }}
          >
            Transparent / Effacer
          </button>
        </div>
      )}
    </div>
  );
}

export function SelectInput({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (val: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="k-input w-full h-[26px] px-1.5 text-[11px] cursor-pointer"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} style={{ background: 'var(--k-bg-panel)', color: 'var(--k-text)' }}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function ToggleSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 cursor-pointer"
      role="switch"
      aria-checked={checked}
    >
      <span
        className="w-7 h-4 rounded-full p-0.5 transition-colors flex items-center"
        style={{ background: checked ? 'var(--k-accent)' : 'var(--k-bg-elevated)' }}
      >
        <span
          className="w-3 h-3 rounded-full bg-white shadow transition-transform"
          style={{ transform: checked ? 'translateX(12px)' : 'translateX(0)' }}
        />
      </span>
      {label && <span className="text-[11px]" style={{ color: 'var(--k-text-secondary)' }}>{label}</span>}
    </button>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm k-animate-fade"
      onClick={onClose}
    >
      <div
        className={`w-full ${wide ? 'max-w-5xl' : 'max-w-2xl'} max-h-[88vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden`}
        style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border-strong)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b shrink-0"
          style={{ borderColor: 'var(--k-border)' }}
        >
          <div>
            <h2 className="text-[15px] font-semibold" style={{ color: 'var(--k-text)' }}>
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--k-text-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ color: 'var(--k-text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-auto min-h-0">{children}</div>
      </div>
    </div>
  );
}
