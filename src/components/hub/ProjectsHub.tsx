import { useRef, useState } from 'react';
import {
  Archive,
  Copy,
  Download,
  FolderPlus,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  ArrowLeft,
  LayoutTemplate,
} from 'lucide-react';
import { exportProjectJsonFile } from '../../core/exporter';
import { useStudioStore } from '../../store/useStudioStore';

export function ProjectsHub() {
  const projects = useStudioStore((s) => s.projects);
  const activeProject = useStudioStore((s) => s.project);
  const openProject = useStudioStore((s) => s.openProject);
  const createProject = useStudioStore((s) => s.createProject);
  const duplicateProject = useStudioStore((s) => s.duplicateProject);
  const deleteProject = useStudioStore((s) => s.deleteProject);
  const toggleFavorite = useStudioStore((s) => s.toggleFavoriteProject);
  const toggleArchive = useStudioStore((s) => s.toggleArchiveProject);
  const importProjectJson = useStudioStore((s) => s.importProjectJson);
  const setAppView = useStudioStore((s) => s.setAppView);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'favorites' | 'archived'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  const [newName, setNewName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const visible = projects
    .filter((p) => {
      if (filter === 'archived') return p.archived;
      if (p.archived) return false;
      if (filter === 'favorites') return p.favorite;
      return true;
    })
    .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (sortBy === 'name' ? a.name.localeCompare(b.name) : b.updatedAt - a.updatedAt));

  const templates: Array<{ id: 'saas' | 'portfolio' | 'ecommerce' | 'blank'; name: string; desc: string; grad: string }> = [
    { id: 'saas', name: 'Landing SaaS', desc: 'Hero, stats, services, tarifs, FAQ & contact', grad: 'linear-gradient(135deg,#312e81,#0891b2)' },
    { id: 'portfolio', name: 'Portfolio Créatif', desc: 'Split hero, réalisations & contact', grad: 'linear-gradient(135deg,#7c3aed,#db2777)' },
    { id: 'ecommerce', name: 'Boutique E-Commerce', desc: 'Catalogue produits, prix promo & panier', grad: 'linear-gradient(135deg,#0f766e,#2563eb)' },
    { id: 'blank', name: 'Page Vierge', desc: 'Partez d’un canvas totalement libre', grad: 'linear-gradient(135deg,#1e293b,#475569)' },
  ];

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await importProjectJson(text);
    e.target.value = '';
  };

  return (
    <div className="h-full w-full overflow-auto flex flex-col" style={{ background: 'var(--k-bg-app)' }}>
      {/* En-tête */}
      <div
        className="px-8 py-4 border-b flex items-center justify-between gap-4 shrink-0"
        style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
      >
        <div className="flex items-center gap-3">
          {activeProject && (
            <button
              type="button"
              onClick={() => setAppView('studio')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] hover:bg-[var(--k-bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--k-border)', color: 'var(--k-text-secondary)' }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Retour au studio
            </button>
          )}
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-black text-[15px]"
              style={{ background: 'linear-gradient(135deg, #6366f1 0%, #22d3ee 100%)' }}
            >
              K
            </span>
            <div>
              <h1 className="text-[16px] font-bold tracking-tight">Kadra Studio — Mes Projets</h1>
              <p className="text-[11px]" style={{ color: 'var(--k-text-muted)' }}>
                Sauvegarde locale hors-ligne (IndexedDB) • Aucune IA requise
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept=".json,.kadra.json" className="hidden" onChange={(e) => void handleImport(e)} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] hover:bg-[var(--k-bg-hover)] cursor-pointer"
            style={{ borderColor: 'var(--k-border-strong)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            Importer (.kadra.json)
          </button>
          <button
            type="button"
            onClick={() => void createProject('demo', newName.trim() || undefined)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-[12px] font-semibold text-white cursor-pointer"
            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
          >
            <Plus className="w-4 h-4" />
            Nouveau projet
          </button>
        </div>
      </div>

      <div className="max-w-6xl w-full mx-auto px-8 py-8 flex flex-col gap-10">
        {/* Modèles */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-[13px] font-semibold flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4" style={{ color: 'var(--k-accent)' }} />
              Démarrer à partir d’un modèle
            </h2>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nom du nouveau projet (optionnel)"
              className="k-input h-7 px-2.5 text-[11px] w-60"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => void createProject(t.id, newName.trim() || undefined)}
                className="group text-left rounded-2xl border overflow-hidden transition-all hover:-translate-y-0.5 hover:border-indigo-500/60 cursor-pointer"
                style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
              >
                <div className="h-24 p-3 flex items-end justify-between" style={{ background: t.grad }}>
                  <Sparkles className="w-5 h-5 text-white/80 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/30 text-white font-medium">Créer →</span>
                </div>
                <div className="p-3">
                  <div className="text-[13px] font-semibold">{t.name}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--k-text-muted)' }}>
                    {t.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Liste des projets */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-1 p-0.5 rounded-lg border" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
              {([
                { id: 'all', label: `Actifs (${projects.filter((p) => !p.archived).length})` },
                { id: 'favorites', label: 'Favoris' },
                { id: 'archived', label: 'Archivés' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className="px-3 py-1 rounded-md text-[11px] font-medium cursor-pointer"
                  style={{
                    background: filter === tab.id ? 'var(--k-accent-soft)' : 'transparent',
                    color: filter === tab.id ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 opacity-50" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un projet..."
                  className="k-input h-7 pl-8 pr-3 text-[11px] w-56"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'updated' | 'name')}
                className="k-input h-7 px-2 text-[11px] cursor-pointer"
              >
                <option value="updated">Modifié récemment</option>
                <option value="name">Nom (A-Z)</option>
              </select>
            </div>
          </div>

          {visible.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed py-14 text-center flex flex-col items-center gap-2"
              style={{ borderColor: 'var(--k-border-strong)', color: 'var(--k-text-muted)' }}
            >
              <FolderPlus className="w-8 h-8 opacity-40" />
              <div className="text-[13px]">Aucun projet dans cette vue.</div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visible.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border overflow-hidden flex flex-col group transition-colors hover:border-indigo-500/50"
                  style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => openProject(p.id)}
                    className="h-28 w-full p-4 flex flex-col justify-between text-left cursor-pointer"
                    style={{ background: p.thumbnailColor }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/30 text-white font-mono-num">
                        {p.pages.length} page{p.pages.length > 1 ? 's' : ''} • {p.components.length} comp.
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/15 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        Ouvrir
                      </span>
                    </div>
                    <div className="text-[16px] font-bold text-white drop-shadow truncate">{p.name}</div>
                  </button>

                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-mono-num" style={{ color: 'var(--k-text-muted)' }}>
                      Mis à jour {new Date(p.updatedAt).toLocaleDateString('fr-FR')}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(p.id)}
                        className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
                        title="Favori"
                      >
                        <Star className="w-3.5 h-3.5" fill={p.favorite ? '#f59e0b' : 'none'} style={{ color: p.favorite ? '#f59e0b' : 'var(--k-text-muted)' }} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void duplicateProject(p.id)}
                        className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
                        title="Dupliquer"
                      >
                        <Copy className="w-3.5 h-3.5" style={{ color: 'var(--k-text-muted)' }} />
                      </button>
                      <button
                        type="button"
                        onClick={() => exportProjectJsonFile(p)}
                        className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
                        title="Exporter JSON"
                      >
                        <Download className="w-3.5 h-3.5" style={{ color: 'var(--k-text-muted)' }} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchive(p.id)}
                        className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
                        title={p.archived ? 'Restaurer' : 'Archiver'}
                      >
                        <Archive className="w-3.5 h-3.5" style={{ color: 'var(--k-text-muted)' }} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Supprimer définitivement « ${p.name} » ?`)) {
                            void deleteProject(p.id);
                          }
                        }}
                        className="w-6 h-6 rounded flex items-center justify-center hover:bg-rose-500/20 cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
