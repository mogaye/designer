import { useState } from 'react';
import { LayoutTemplate, Plus } from 'lucide-react';
import { SECTION_TEMPLATES } from '../../core/sectionTemplates';
import { useStudioStore } from '../../store/useStudioStore';

export function SectionsPanel() {
  const insertSection = useStudioStore((s) => s.insertSectionTemplate);
  const [cat, setCat] = useState<string>('Toutes');

  const cats = ['Toutes', 'Présentation', 'Commercial', 'Contenu', 'Navigation'];
  const visible = SECTION_TEMPLATES.filter((s) => cat === 'Toutes' || s.category === cat);

  return (
    <div className="p-2.5 flex flex-col gap-3">
      <div className="flex flex-wrap gap-1">
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className="text-[10px] px-2 py-1 rounded-full border cursor-pointer"
            style={{
              background: cat === c ? 'var(--k-accent-soft)' : 'transparent',
              borderColor: cat === c ? 'var(--k-accent)' : 'var(--k-border)',
              color: cat === c ? 'var(--k-accent)' : 'var(--k-text-secondary)',
            }}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {visible.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => insertSection(s.id)}
            className="p-3 rounded-xl border text-left hover:border-indigo-500/70 transition-all group cursor-pointer"
            style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] px-1.5 py-0.5 rounded font-medium" style={{ background: 'var(--k-accent-soft)', color: 'var(--k-accent)' }}>
                {s.category}
              </span>
              <Plus className="w-3.5 h-3.5 opacity-50 group-hover:opacity-100 group-hover:text-indigo-400" />
            </div>
            <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--k-text)' }}>
              <LayoutTemplate className="w-3.5 h-3.5 opacity-60 shrink-0" />
              <span className="truncate">{s.name}</span>
            </div>
            <p className="text-[10.5px] mt-1 leading-snug" style={{ color: 'var(--k-text-muted)' }}>
              {s.description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
