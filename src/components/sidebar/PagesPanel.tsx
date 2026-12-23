import { useState } from 'react';
import { Copy, FileText, Home, Plus, Trash2, ArrowUp, ArrowDown, Globe } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';

export function PagesPanel() {
  const project = useStudioStore((s) => s.project);
  const setActivePage = useStudioStore((s) => s.setActivePage);
  const addPage = useStudioStore((s) => s.addPage);
  const duplicatePage = useStudioStore((s) => s.duplicatePage);
  const deletePage = useStudioStore((s) => s.deletePage);
  const updatePage = useStudioStore((s) => s.updatePage);
  const setHomePage = useStudioStore((s) => s.setHomePage);
  const reorderPages = useStudioStore((s) => s.reorderPages);

  const [newName, setNewName] = useState('');
  const [editingSeoId, setEditingSeoId] = useState<string | null>(null);

  if (!project) return null;
  const activePage = project.pages.find((p) => p.id === project.activePageId);
  const seoPage = editingSeoId ? project.pages.find((p) => p.id === editingSeoId) : activePage;

  return (
    <div className="p-2.5 flex flex-col gap-3">
      {/* Ajouter */}
      <div className="flex gap-1.5">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && newName.trim()) {
              addPage(newName.trim());
              setNewName('');
            }
          }}
          placeholder="Nom de la nouvelle page..."
          className="k-input flex-1 h-7 px-2 text-[11px]"
        />
        <button
          type="button"
          onClick={() => {
            addPage(newName.trim() || `Page ${project.pages.length + 1}`);
            setNewName('');
          }}
          className="h-7 px-2.5 rounded-md text-white text-[11px] font-medium flex items-center gap-1 cursor-pointer"
          style={{ background: 'var(--k-accent)' }}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => addPage('Page 404', { is404: true })}
          className="flex-1 h-6 rounded border text-[10px] hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ borderColor: 'var(--k-border)', color: 'var(--k-text-secondary)' }}
        >
          + Page 404
        </button>
        <button
          type="button"
          disabled={!project.collections.length}
          onClick={() => addPage('Modèle Dynamique', { isDynamic: true, dynamicCollectionId: project.collections[0]?.id })}
          className="flex-1 h-6 rounded border text-[10px] hover:bg-[var(--k-bg-hover)] disabled:opacity-40 cursor-pointer"
          style={{ borderColor: 'var(--k-border)', color: 'var(--k-text-secondary)' }}
        >
          + Page CMS
        </button>
      </div>

      {/* Liste des pages */}
      <div className="flex flex-col gap-1">
        {project.pages.map((p, idx) => {
          const isActive = p.id === project.activePageId;
          return (
            <div
              key={p.id}
              onClick={() => setActivePage(p.id)}
              className="p-2 rounded-lg border cursor-pointer flex items-center justify-between gap-2 group"
              style={{
                background: isActive ? 'var(--k-accent-soft)' : 'var(--k-bg-panel)',
                borderColor: isActive ? 'var(--k-accent)' : 'var(--k-border)',
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                {p.isHome ? (
                  <Home className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--k-cyan)' }} />
                ) : (
                  <FileText className="w-3.5 h-3.5 shrink-0 opacity-60" />
                )}
                <div className="min-w-0">
                  <div className="text-[11.5px] font-medium truncate">{p.name}</div>
                  <div className="text-[9.5px] font-mono-num truncate" style={{ color: 'var(--k-text-muted)' }}>
                    /{p.isHome ? '' : `${p.seo.slug}.html`} {p.isDynamic ? '• CMS' : ''} {p.is404 ? '• 404' : ''}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                {idx > 0 && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); reorderPages(idx, idx - 1); }} className="p-0.5 hover:bg-[var(--k-bg-hover)] rounded" title="Monter">
                    <ArrowUp className="w-3 h-3" />
                  </button>
                )}
                {idx < project.pages.length - 1 && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); reorderPages(idx, idx + 1); }} className="p-0.5 hover:bg-[var(--k-bg-hover)] rounded" title="Descendre">
                    <ArrowDown className="w-3 h-3" />
                  </button>
                )}
                {!p.isHome && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); setHomePage(p.id); }} className="p-0.5 hover:bg-[var(--k-bg-hover)] rounded" title="Définir comme accueil">
                    <Home className="w-3 h-3" />
                  </button>
                )}
                <button type="button" onClick={(e) => { e.stopPropagation(); duplicatePage(p.id); }} className="p-0.5 hover:bg-[var(--k-bg-hover)] rounded" title="Dupliquer">
                  <Copy className="w-3 h-3" />
                </button>
                <button type="button" onClick={(e) => { e.stopPropagation(); setEditingSeoId(p.id); }} className="p-0.5 hover:bg-[var(--k-bg-hover)] rounded" title="SEO & Paramètres">
                  <Globe className="w-3 h-3" />
                </button>
                {project.pages.length > 1 && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); deletePage(p.id); }} className="p-0.5 hover:bg-rose-500/20 text-rose-400 rounded" title="Supprimer">
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Paramètres SEO & transition de la page active */}
      {seoPage && (
        <div className="pt-2 border-t flex flex-col gap-2" style={{ borderColor: 'var(--k-border)' }}>
          <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--k-text-muted)' }}>
            Paramètres & SEO — {seoPage.name}
          </div>
          <label className="flex flex-col gap-1 text-[10.5px]" style={{ color: 'var(--k-text-muted)' }}>
            Nom affiché
            <input
              value={seoPage.name}
              onChange={(e) => updatePage(seoPage.id, { name: e.target.value })}
              className="k-input h-6 px-2 text-[11px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10.5px]" style={{ color: 'var(--k-text-muted)' }}>
            Slug / URL
            <input
              value={seoPage.seo.slug}
              onChange={(e) => updatePage(seoPage.id, { seo: { ...seoPage.seo, slug: e.target.value } })}
              className="k-input h-6 px-2 text-[11px] font-mono-num"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10.5px]" style={{ color: 'var(--k-text-muted)' }}>
            Titre SEO (&lt;title&gt;)
            <input
              value={seoPage.seo.title}
              onChange={(e) => updatePage(seoPage.id, { seo: { ...seoPage.seo, title: e.target.value } })}
              className="k-input h-6 px-2 text-[11px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10.5px]" style={{ color: 'var(--k-text-muted)' }}>
            Meta description
            <textarea
              value={seoPage.seo.description}
              onChange={(e) => updatePage(seoPage.id, { seo: { ...seoPage.seo, description: e.target.value } })}
              rows={2}
              className="k-input p-2 text-[11px] resize-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-[10.5px]" style={{ color: 'var(--k-text-muted)' }}>
            Transition d’entrée
            <select
              value={seoPage.transition}
              onChange={(e) => updatePage(seoPage.id, { transition: e.target.value as typeof seoPage.transition })}
              className="k-input h-6 px-1.5 text-[11px]"
            >
              <option value="none">Aucune</option>
              <option value="fade">Fondu (Fade)</option>
              <option value="slide-left">Glissement gauche</option>
              <option value="slide-up">Glissement haut</option>
              <option value="zoom">Zoom</option>
            </select>
          </label>
          {/* Aperçu Google SERP */}
          <div className="p-2 rounded-lg border text-[10px]" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
            <div className="text-[9px] uppercase tracking-wider mb-1" style={{ color: 'var(--k-text-muted)' }}>
              Aperçu résultat recherche
            </div>
            <div className="text-indigo-400 font-medium truncate">{seoPage.seo.title || seoPage.name}</div>
            <div className="text-emerald-400 font-mono-num text-[9.5px] truncate">
              {project.settings.baseUrl}/{seoPage.isHome ? '' : `pages/${seoPage.seo.slug}.html`}
            </div>
            <div className="text-[10px] line-clamp-2 mt-0.5" style={{ color: 'var(--k-text-muted)' }}>
              {seoPage.seo.description}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
