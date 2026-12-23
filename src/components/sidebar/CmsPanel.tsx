import { useState } from 'react';
import { Database, Download, Plus, Trash2, Upload } from 'lucide-react';
import { downloadBlob, slugify } from '../../core/utils';
import { useStudioStore } from '../../store/useStudioStore';
import type { CmsFieldType } from '../../types/studio';

export function CmsPanel() {
  const project = useStudioStore((s) => s.project);
  const addCollection = useStudioStore((s) => s.addCollection);
  const deleteCollection = useStudioStore((s) => s.deleteCollection);
  const addCollectionField = useStudioStore((s) => s.addCollectionField);
  const addCollectionItem = useStudioStore((s) => s.addCollectionItem);
  const updateCollectionItem = useStudioStore((s) => s.updateCollectionItem);
  const deleteCollectionItem = useStudioStore((s) => s.deleteCollectionItem);

  const [activeColId, setActiveColId] = useState<string | null>(project?.collections[0]?.id || null);
  const [newColName, setNewColName] = useState('');
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<CmsFieldType>('text');
  const [search, setSearch] = useState('');

  if (!project) return null;
  const col = project.collections.find((c) => c.id === activeColId) || project.collections[0];

  const handleExportCsv = () => {
    if (!col) return;
    const headers = ['slug', 'status', ...col.fields.map((f) => f.key)];
    const rows = col.items.map((it) =>
      headers.map((h) => {
        const val = h === 'slug' ? it.slug : h === 'status' ? it.status : (it.values[h] ?? '');
        return `"${String(val).replace(/"/g, '""')}"`;
      }).join(',')
    );
    downloadBlob(new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' }), `${slugify(col.name)}.csv`);
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !col) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return;
    const headers = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim());
    lines.slice(1).forEach((ln) => {
      const cols = ln.split(',').map((v) => v.replace(/^"|"$/g, '').trim());
      const values: Record<string, string> = {};
      headers.forEach((h, i) => {
        if (h !== 'slug' && h !== 'status') values[h] = cols[i] || '';
      });
      addCollectionItem(col.id, values);
    });
    e.target.value = '';
  };

  const items = (col?.items || []).filter(
    (it) => !search || JSON.stringify(it.values).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-2.5 flex flex-col gap-3">
      {/* Créer collection */}
      <div className="flex gap-1">
        <input
          value={newColName}
          onChange={(e) => setNewColName(e.target.value)}
          placeholder="Nouvelle collection..."
          className="k-input flex-1 h-7 px-2 text-[11px]"
        />
        <button
          type="button"
          onClick={() => {
            if (!newColName.trim()) return;
            addCollection(newColName.trim());
            setNewColName('');
          }}
          className="h-7 px-2 rounded-md text-white text-[11px] cursor-pointer"
          style={{ background: 'var(--k-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Onglets collections */}
      <div className="flex flex-wrap gap-1">
        {project.collections.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setActiveColId(c.id)}
            className="text-[10.5px] px-2 py-1 rounded-md border flex items-center gap-1 cursor-pointer"
            style={{
              background: col?.id === c.id ? 'var(--k-accent-soft)' : 'var(--k-bg-panel)',
              borderColor: col?.id === c.id ? 'var(--k-accent)' : 'var(--k-border)',
              color: col?.id === c.id ? 'var(--k-accent)' : 'var(--k-text-secondary)',
            }}
          >
            <Database className="w-3 h-3" />
            {c.name} ({c.items.length})
          </button>
        ))}
      </div>

      {col && (
        <>
          <div className="flex items-center justify-between gap-1">
            <button type="button" onClick={handleExportCsv} className="flex-1 h-6 rounded border text-[10px] flex items-center justify-center gap-1 hover:bg-[var(--k-bg-hover)] cursor-pointer" style={{ borderColor: 'var(--k-border)' }}>
              <Download className="w-3 h-3" /> CSV
            </button>
            <label className="flex-1 h-6 rounded border text-[10px] flex items-center justify-center gap-1 hover:bg-[var(--k-bg-hover)] cursor-pointer" style={{ borderColor: 'var(--k-border)' }}>
              <Upload className="w-3 h-3" /> Import
              <input type="file" accept=".csv" className="hidden" onChange={(e) => void handleImportCsv(e)} />
            </label>
            <button type="button" onClick={() => deleteCollection(col.id)} className="w-6 h-6 rounded border flex items-center justify-center hover:bg-rose-500/20 text-rose-400 cursor-pointer" style={{ borderColor: 'var(--k-border)' }} title="Supprimer collection">
              <Trash2 className="w-3 h-3" />
            </button>
          </div>

          {/* Ajouter champ */}
          <div className="p-2 rounded-lg border flex flex-col gap-1.5" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
            <div className="text-[9.5px] uppercase font-semibold" style={{ color: 'var(--k-text-muted)' }}>
              Champs ({col.fields.length})
            </div>
            <div className="flex flex-wrap gap-1">
              {col.fields.map((f) => (
                <span key={f.id} className="text-[9.5px] px-1.5 py-0.5 rounded bg-[var(--k-bg-elevated)] font-mono-num">
                  {f.key}:{f.type}
                </span>
              ))}
            </div>
            <div className="flex gap-1 pt-1">
              <input value={newFieldName} onChange={(e) => setNewFieldName(e.target.value)} placeholder="Champ..." className="k-input flex-1 h-6 px-1.5 text-[10px]" />
              <select value={newFieldType} onChange={(e) => setNewFieldType(e.target.value as CmsFieldType)} className="k-input h-6 px-1 text-[10px]">
                <option value="text">Texte</option>
                <option value="richtext">Richtext</option>
                <option value="number">Nombre</option>
                <option value="image">Image</option>
                <option value="date">Date</option>
                <option value="boolean">Bool</option>
                <option value="category">Catégorie</option>
                <option value="url">URL</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!newFieldName.trim()) return;
                  addCollectionField(col.id, newFieldName.trim(), newFieldType);
                  setNewFieldName('');
                }}
                className="h-6 px-2 rounded text-white text-[10px] cursor-pointer"
                style={{ background: 'var(--k-accent)' }}
              >
                +
              </button>
            </div>
          </div>

          {/* Barre items */}
          <div className="flex gap-1">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filtrer entrées..." className="k-input flex-1 h-6 px-2 text-[10.5px]" />
            <button
              type="button"
              onClick={() => {
                const init: Record<string, string> = {};
                col.fields.forEach((f) => { init[f.key] = ''; });
                addCollectionItem(col.id, init);
              }}
              className="h-6 px-2 rounded text-white text-[10px] font-medium cursor-pointer"
              style={{ background: 'var(--k-accent)' }}
            >
              + Entrée
            </button>
          </div>

          {/* Entrées */}
          <div className="flex flex-col gap-2">
            {items.map((it) => (
              <div key={it.id} className="p-2 rounded-lg border flex flex-col gap-1.5" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
                <div className="flex items-center justify-between gap-1">
                  <select
                    value={it.status}
                    onChange={(e) => updateCollectionItem(col.id, it.id, { status: e.target.value as typeof it.status })}
                    className="k-input h-5 px-1 text-[9.5px]"
                  >
                    <option value="draft">Brouillon</option>
                    <option value="published">Publié</option>
                    <option value="archived">Archivé</option>
                  </select>
                  <button type="button" onClick={() => deleteCollectionItem(col.id, it.id)} className="text-rose-400 hover:bg-rose-500/20 p-0.5 rounded cursor-pointer">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                {col.fields.map((f) => (
                  <label key={f.id} className="flex flex-col gap-0.5 text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                    {f.name}
                    <input
                      value={String(it.values[f.key] ?? '')}
                      onChange={(e) => updateCollectionItem(col.id, it.id, { values: { ...it.values, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value } })}
                      className="k-input h-6 px-1.5 text-[10.5px]"
                    />
                  </label>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
