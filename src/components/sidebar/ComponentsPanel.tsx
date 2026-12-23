import { useRef, useState } from 'react';
import { Component, Download, Plus, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { downloadBlob, slugify } from '../../core/utils';
import { selectActivePage, useStudioStore } from '../../store/useStudioStore';

export function ComponentsPanel() {
  const project = useStudioStore((s) => s.project);
  const page = useStudioStore(selectActivePage);
  const selectedIds = useStudioStore((s) => s.selectedNodeIds);
  const createComponentFromNode = useStudioStore((s) => s.createComponentFromNode);
  const instantiateComponent = useStudioStore((s) => s.instantiateComponent);
  const deleteComponent = useStudioStore((s) => s.deleteComponent);
  const saveComponentVersion = useStudioStore((s) => s.saveComponentVersion);
  const restoreComponentVersion = useStudioStore((s) => s.restoreComponentVersion);
  const addComponentVariant = useStudioStore((s) => s.addComponentVariant);
  const importComponentJson = useStudioStore((s) => s.importComponentJson);

  const [newCompName, setNewCompName] = useState('');
  const [scope, setScope] = useState<'global' | 'local'>('global');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!project || !page) return null;
  const selNode = selectedIds[0] && selectedIds[0] !== page.rootNodeId ? page.nodes[selectedIds[0]] : null;

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    importComponentJson(await f.text());
    e.target.value = '';
  };

  return (
    <div className="p-2.5 flex flex-col gap-3">
      {/* Créer depuis la sélection */}
      <div className="p-2.5 rounded-xl border flex flex-col gap-2" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
        <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
          Convertir la sélection en composant
        </div>
        {selNode ? (
          <>
            <div className="text-[11px]" style={{ color: 'var(--k-text-secondary)' }}>
              Source : <strong>{selNode.name}</strong>
            </div>
            <input
              value={newCompName}
              onChange={(e) => setNewCompName(e.target.value)}
              placeholder={selNode.name}
              className="k-input h-7 px-2 text-[11px]"
            />
            <div className="flex gap-1">
              <select value={scope} onChange={(e) => setScope(e.target.value as 'global' | 'local')} className="k-input h-7 px-1.5 text-[11px] flex-1">
                <option value="global">Global (toutes pages)</option>
                <option value="local">Local (page)</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  createComponentFromNode(selNode.id, newCompName.trim() || selNode.name, scope);
                  setNewCompName('');
                }}
                className="h-7 px-2.5 rounded-md text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                style={{ background: 'var(--k-accent)' }}
              >
                <Plus className="w-3.5 h-3.5" /> Créer
              </button>
            </div>
          </>
        ) : (
          <div className="text-[10.5px]" style={{ color: 'var(--k-text-muted)' }}>
            Sélectionnez un élément sur le canvas pour l’enregistrer comme composant réutilisable.
          </div>
        )}
      </div>

      {/* Importer */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
          Bibliothèque ({project.components.length})
        </span>
        <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={(e) => void handleImport(e)} />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="text-[10px] flex items-center gap-1 px-2 py-0.5 rounded border hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ borderColor: 'var(--k-border)' }}
        >
          <Upload className="w-3 h-3" /> Importer JSON
        </button>
      </div>

      {project.components.length === 0 ? (
        <div className="text-[11px] py-6 text-center rounded-xl border border-dashed" style={{ borderColor: 'var(--k-border)', color: 'var(--k-text-muted)' }}>
          Aucun composant enregistré pour l’instant.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {project.components.map((c) => {
            const open = expandedId === c.id;
            return (
              <div
                key={c.id}
                className="p-2.5 rounded-xl border flex flex-col gap-2"
                style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId(open ? null : c.id)}
                    className="flex items-center gap-1.5 min-w-0 text-left cursor-pointer"
                  >
                    <Component className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--k-purple)' }} />
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-semibold truncate">{c.name}</div>
                      <div className="text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>
                        {c.scope} • {c.variants.length} var. • {c.versions.length} ver.
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => instantiateComponent(c.id)}
                      className="h-6 px-2 rounded text-[10px] text-white cursor-pointer"
                      style={{ background: 'var(--k-accent)' }}
                    >
                      Insérer
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="pt-2 border-t flex flex-col gap-2 text-[10.5px]" style={{ borderColor: 'var(--k-border-subtle)' }}>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => addComponentVariant(c.id, `Variante ${c.variants.length + 1}`)}
                        className="px-2 py-1 rounded border hover:bg-[var(--k-bg-hover)] cursor-pointer"
                        style={{ borderColor: 'var(--k-border)' }}
                      >
                        + Variante
                      </button>
                      <button
                        type="button"
                        onClick={() => saveComponentVersion(c.id, `v${c.versions.length + 1}.0`)}
                        className="px-2 py-1 rounded border hover:bg-[var(--k-bg-hover)] flex items-center gap-1 cursor-pointer"
                        style={{ borderColor: 'var(--k-border)' }}
                      >
                        <Save className="w-3 h-3" /> Versionner
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadBlob(new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' }), `${slugify(c.name)}.component.json`)}
                        className="px-2 py-1 rounded border hover:bg-[var(--k-bg-hover)] flex items-center gap-1 cursor-pointer"
                        style={{ borderColor: 'var(--k-border)' }}
                      >
                        <Download className="w-3 h-3" /> JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteComponent(c.id)}
                        className="px-2 py-1 rounded border hover:bg-rose-500/20 text-rose-400 flex items-center gap-1 cursor-pointer"
                        style={{ borderColor: 'var(--k-border)' }}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {c.versions.length > 0 && (
                      <div className="flex flex-col gap-1">
                        <div className="text-[9.5px] uppercase" style={{ color: 'var(--k-text-muted)' }}>Versions</div>
                        {c.versions.map((v) => (
                          <div key={v.id} className="flex items-center justify-between text-[10px]">
                            <span>{v.label}</span>
                            <button
                              type="button"
                              onClick={() => restoreComponentVersion(c.id, v.id)}
                              className="flex items-center gap-0.5 text-indigo-400 hover:underline cursor-pointer"
                            >
                              <RotateCcw className="w-2.5 h-2.5" /> Restaurer
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
