import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Clock,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  FolderInput,
  FolderKanban,
  HardDrive,
  Home,
  Info,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Star,
  Trash2,
  Upload,
  Moon,
  Sun,
} from 'lucide-react';
import { exportProjectJsonFile } from '../../core/exporter';
import { formatBytes } from '../../core/utils';
import { backupService } from '../../services/backupService';
import { projectService } from '../../services/projectService';
import { useStudioStore } from '../../store/useStudioStore';
import type { ProjectType, StudioProject } from '../../types/studio';
import { NewProjectModal } from './NewProjectModal';
import { ProjectDetailsModal } from './ProjectDetailsModal';

type HubSection = 'dashboard' | 'all' | 'favorites' | 'archived' | 'trash' | 'account';

const TYPE_LABELS: Record<ProjectType, string> = {
  'blank-page': 'Page vierge',
  'blank-project': 'Projet vierge',
  saas: 'Modèle SaaS',
  portfolio: 'Portfolio',
  ecommerce: 'E-Commerce',
  demo: 'Vitrine Démo',
  custom: 'Personnalisé',
};

export function ProjectsHub() {
  const projects = useStudioStore((s) => s.projects);
  const activeProject = useStudioStore((s) => s.project);
  const userProfile = useStudioStore((s) => s.userProfile);
  const storageQuota = useStudioStore((s) => s.storageQuota);
  const theme = useStudioStore((s) => s.theme);

  const openProject = useStudioStore((s) => s.openProject);
  const setAppView = useStudioStore((s) => s.setAppView);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const updateUserProfile = useStudioStore((s) => s.updateUserProfile);
  const duplicateProject = useStudioStore((s) => s.duplicateProject);
  const updateProjectMetadata = useStudioStore((s) => s.updateProjectMetadata);
  const toggleFavorite = useStudioStore((s) => s.toggleFavoriteProject);
  const toggleArchive = useStudioStore((s) => s.toggleArchiveProject);
  const trashProject = useStudioStore((s) => s.trashProject);
  const restoreTrashedProject = useStudioStore((s) => s.restoreTrashedProject);
  const deleteProject = useStudioStore((s) => s.deleteProject);
  const importBackupFile = useStudioStore((s) => s.importBackupFile);
  const syncProjectNow = useStudioStore((s) => s.syncProjectNow);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [section, setSection] = useState<HubSection>('dashboard');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'saved' | 'created' | 'name'>('updated');
  const [newProjectOpen, setNewProjectOpen] = useState<'blank-page' | 'blank-project' | 'template' | 'duplicate' | 'import' | null>(null);
  const [detailsProject, setDetailsProject] = useState<StudioProject | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState('');

  const importFileRef = useRef<HTMLInputElement>(null);

  const activeList = useMemo(() => projects.filter((p) => !p.trashed && !p.archived), [projects]);
  const favList = useMemo(() => projects.filter((p) => !p.trashed && p.favorite), [projects]);
  const archivedList = useMemo(() => projects.filter((p) => !p.trashed && p.archived), [projects]);
  const trashedList = useMemo(() => projects.filter((p) => p.trashed), [projects]);
  const folders = useMemo(() => [...new Set(projects.map((p) => p.folder || 'Mes projets'))], [projects]);

  const totalProjectsBytes = useMemo(
    () => projects.reduce((sum, p) => sum + projectService.computeStorageStats(p).totalBytes, 0),
    [projects]
  );

  const lastGlobalSave = useMemo(() => {
    const times = projects.map((p) => p.lastSavedAt || p.updatedAt);
    return times.length ? Math.max(...times) : null;
  }, [projects]);

  const displayedProjects = useMemo(() => {
    const base =
      section === 'trash'
        ? trashedList
        : section === 'archived'
          ? archivedList
          : section === 'favorites'
            ? favList
            : activeList;

    return base
      .filter((p) => (typeFilter === 'all' ? true : (p.projectType || 'custom') === typeFilter))
      .filter((p) => (folderFilter === 'all' ? true : (p.folder || 'Mes projets') === folderFilter))
      .filter(
        (p) =>
          !query.trim() ||
          p.name.toLowerCase().includes(query.toLowerCase()) ||
          p.description.toLowerCase().includes(query.toLowerCase())
      )
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'created') return b.createdAt - a.createdAt;
        if (sortBy === 'saved') return (b.lastSavedAt || b.updatedAt) - (a.lastSavedAt || a.updatedAt);
        return b.updatedAt - a.updatedAt;
      });
  }, [section, trashedList, archivedList, favList, activeList, typeFilter, folderFilter, query, sortBy]);

  const handleQuickImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    await importBackupFile(f, f.name);
    e.target.value = '';
  };

  const handleMoveFolder = (p: StudioProject) => {
    const nextFolder = window.prompt('Déplacer vers le dossier :', p.folder || 'Mes projets');
    if (nextFolder !== null && nextFolder.trim()) {
      void updateProjectMetadata(p.id, { folder: nextFolder.trim() });
    }
  };

  const startRename = (p: StudioProject) => {
    setRenamingId(p.id);
    setRenameVal(p.name);
    setOpenMenuId(null);
  };

  const commitRename = (p: StudioProject) => {
    if (renameVal.trim() && renameVal.trim() !== p.name) {
      void updateProjectMetadata(p.id, { name: renameVal.trim() });
    }
    setRenamingId(null);
  };

  const renderProjectCard = (p: StudioProject) => {
    const stats = projectService.computeStorageStats(p);
    const savedAt = p.lastSavedAt || p.updatedAt;
    const isMenu = openMenuId === p.id;
    const typeLabel = TYPE_LABELS[p.projectType || 'custom'];

    return (
      <div
        key={p.id}
        className="rounded-2xl border overflow-visible flex flex-col group transition-colors hover:border-indigo-500/60 relative"
        style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
      >
        <div
          onClick={() => !p.trashed && void openProject(p.id)}
          className={`h-32 w-full p-4 flex flex-col justify-between rounded-t-2xl ${p.trashed ? 'opacity-65' : 'cursor-pointer'}`}
          style={{ background: p.thumbnailColor }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/40 text-white font-medium backdrop-blur-sm">
              {typeLabel}
            </span>
            <div className="flex items-center gap-1">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/40 text-emerald-200 font-mono-num">
                {p.syncStatus === 'synced' ? 'Synchronisé' : 'Local'}
              </span>
              {!p.trashed && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); void toggleFavorite(p.id); }}
                  className="w-6 h-6 rounded-full bg-black/35 flex items-center justify-center hover:bg-black/55 cursor-pointer"
                  title="Favori"
                >
                  <Star className="w-3.5 h-3.5 text-white" fill={p.favorite ? '#facc15' : 'none'} />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-end justify-between gap-2">
            <span className="text-[10px] px-2 py-0.5 rounded bg-black/35 text-white font-mono-num">
              {stats.pagesCount} p. • {stats.elementsCount} élém. • {formatBytes(stats.totalBytes)}
            </span>
            {!p.trashed && (
              <span className="text-[10.5px] px-2.5 py-1 rounded-lg bg-white text-slate-900 font-semibold opacity-0 group-hover:opacity-100 transition-opacity shadow">
                Ouvrir dans le studio →
              </span>
            )}
          </div>
        </div>

        <div className="p-3.5 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              {renamingId === p.id ? (
                <input
                  autoFocus
                  value={renameVal}
                  onChange={(e) => setRenameVal(e.target.value)}
                  onBlur={() => commitRename(p)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename(p);
                    if (e.key === 'Escape') setRenamingId(null);
                  }}
                  className="k-input h-6 w-full px-2 text-[13px] font-semibold"
                />
              ) : (
                <div className="text-[13.5px] font-semibold truncate" title={p.name}>{p.name}</div>
              )}
              <div className="text-[10.5px] truncate mt-0.5" style={{ color: 'var(--k-text-muted)' }}>
                {p.folder || 'Mes projets'} • {p.description}
              </div>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenuId(isMenu ? null : p.id)}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
                title="Actions"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              {isMenu && (
                <ProjectActionMenu
                  project={p}
                  onClose={() => setOpenMenuId(null)}
                  onOpen={() => void openProject(p.id)}
                  onRename={() => startRename(p)}
                  onDuplicate={() => void duplicateProject(p.id)}
                  onMoveFolder={() => handleMoveFolder(p)}
                  onDetails={() => setDetailsProject(p)}
                  onExportZip={() => void backupService.downloadFullBackupArchive(p).then((f) => pushToast('success', 'Archive ZIP téléchargée', f))}
                  onExportJson={() => exportProjectJsonFile(p)}
                  onArchive={() => void toggleArchive(p.id)}
                  onTrash={() => void trashProject(p.id)}
                  onRestore={() => void restoreTrashedProject(p.id)}
                  onDeletePermanent={() => {
                    if (window.confirm(`Supprimer définitivement « ${p.name} » ? Cette action est irréversible.`)) {
                      void deleteProject(p.id);
                    }
                  }}
                />
              )}
            </div>
          </div>

          <div className="pt-2 border-t flex items-center justify-between text-[10px] font-mono-num" style={{ borderColor: 'var(--k-border-subtle)', color: 'var(--k-text-muted)' }}>
            <span>Modifié : {new Date(p.updatedAt).toLocaleDateString('fr-FR')}</span>
            <span>Sauv. : {new Date(savedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full w-full flex overflow-hidden" style={{ background: 'var(--k-bg-app)' }}>
      {/* Barre latérale indépendante de l'Espace Projets */}
      <aside className="w-[240px] shrink-0 border-r flex flex-col justify-between p-3.5" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-black text-[15px] shadow" style={{ background: 'linear-gradient(135deg,#6366f1,#22d3ee)' }}>
                K
              </span>
              <div>
                <div className="text-[13.5px] font-bold tracking-tight">Kadra Studio</div>
                <div className="text-[10px]" style={{ color: 'var(--k-text-muted)' }}>Espace Projets</div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
              title="Thème clair / sombre"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setNewProjectOpen('blank-page')}
            className="h-9 px-3 rounded-xl text-[12px] font-semibold text-white flex items-center justify-center gap-2 shadow-lg hover:brightness-110 cursor-pointer"
            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
          >
            <Plus className="w-4 h-4" /> Nouveau projet
          </button>

          <nav className="flex flex-col gap-1">
            {([
              { id: 'dashboard', label: 'Tableau de bord', icon: Home, count: activeList.length },
              { id: 'all', label: 'Tous les projets', icon: FolderKanban, count: activeList.length },
              { id: 'favorites', label: 'Favoris', icon: Star, count: favList.length },
              { id: 'archived', label: 'Archivés', icon: Archive, count: archivedList.length },
              { id: 'trash', label: 'Corbeille', icon: Trash2, count: trashedList.length },
              { id: 'account', label: 'Compte & Stockage', icon: Settings },
            ] as Array<{ id: HubSection; label: string; icon: typeof Home; count?: number }>).map((nav) => {
              const Icon = nav.icon;
              const act = section === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setSection(nav.id)}
                  className="h-8 px-2.5 rounded-lg flex items-center justify-between text-[12px] cursor-pointer transition-colors"
                  style={{
                    background: act ? 'var(--k-accent-soft)' : 'transparent',
                    color: act ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                    fontWeight: act ? 600 : 500,
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5" />
                    {nav.label}
                  </span>
                  {nav.count !== undefined && (
                    <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-[var(--k-bg-elevated)]">
                      {nav.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Profil & Stockage résumé */}
        <div className="flex flex-col gap-2.5 pt-3 border-t" style={{ borderColor: 'var(--k-border-subtle)' }}>
          <div className="p-2.5 rounded-xl border flex flex-col gap-1.5" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="flex items-center gap-1" style={{ color: 'var(--k-text-muted)' }}>
                <HardDrive className="w-3 h-3" /> Stockage local
              </span>
              <span className="font-mono-num font-semibold">{formatBytes(totalProjectsBytes)}</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--k-bg-elevated)' }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, Math.max(4, storageQuota?.quota ? (totalProjectsBytes / storageQuota.quota) * 100 : 8))}%`,
                  background: 'linear-gradient(90deg,#6366f1,#22d3ee)',
                }}
              />
            </div>
            <div className="text-[9.5px] font-mono-num" style={{ color: 'var(--k-text-muted)' }}>
              {userProfile.serverSyncEnabled ? 'Synchronisation serveur activée' : 'IndexedDB hors-ligne actif'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSection('account')}
            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-[var(--k-bg-hover)] text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-[12px] shrink-0" style={{ background: userProfile.avatarColor }}>
              {userProfile.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-[11.5px] font-semibold truncate">{userProfile.name}</div>
              <div className="text-[9.5px] truncate" style={{ color: 'var(--k-text-muted)' }}>{userProfile.role}</div>
            </div>
          </button>
        </div>
      </aside>

      {/* Zone principale */}
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Barre supérieure de l'accueil */}
        <header className="h-[58px] shrink-0 px-6 border-b flex items-center justify-between gap-4" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
          <div>
            <h1 className="text-[15px] font-bold">
              {section === 'dashboard'
                ? `Bienvenue, ${userProfile.name}`
                : section === 'all'
                  ? 'Tous les projets'
                  : section === 'favorites'
                    ? 'Projets favoris'
                    : section === 'archived'
                      ? 'Projets archivés'
                      : section === 'trash'
                        ? 'Corbeille (projets supprimés)'
                        : 'Paramètres du compte & Stockage'}
            </h1>
            <div className="text-[10.5px] flex items-center gap-3" style={{ color: 'var(--k-text-muted)' }}>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Dernière sauvegarde : {lastGlobalSave ? new Date(lastGlobalSave).toLocaleString('fr-FR') : 'Aucune'}
              </span>
              <span className="flex items-center gap-1">
                <Cloud className="w-3 h-3" style={{ color: 'var(--k-emerald)' }} />
                {userProfile.serverSyncEnabled ? 'Sync cloud configurée' : 'Stockage local confirmé'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeProject && !activeProject.trashed && (
              <button
                type="button"
                onClick={() => setAppView('studio')}
                className="h-8 px-3 rounded-lg border text-[11.5px] font-medium flex items-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer"
                style={{ borderColor: 'var(--k-cyan)', color: 'var(--k-cyan)' }}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Reprendre « {activeProject.name} »
              </button>
            )}
            <input ref={importFileRef} type="file" accept=".json,.kadra.json,.zip" className="hidden" onChange={(e) => void handleQuickImport(e)} />
            <button
              type="button"
              onClick={() => importFileRef.current?.click()}
              className="h-8 px-3 rounded-lg border text-[11.5px] flex items-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--k-border-strong)' }}
            >
              <Upload className="w-3.5 h-3.5" /> Importer sauvegarde
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6">
          {section === 'account' ? (
            <div className="max-w-3xl flex flex-col gap-5">
              <div className="p-5 rounded-2xl border flex flex-col gap-4" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
                <h2 className="text-[14px] font-semibold">Profil utilisateur</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11.5px]">
                  <label className="flex flex-col gap-1">
                    Nom affiché
                    <input value={userProfile.name} onChange={(e) => updateUserProfile({ name: e.target.value })} className="k-input h-8 px-2.5" />
                  </label>
                  <label className="flex flex-col gap-1">
                    Email
                    <input value={userProfile.email} onChange={(e) => updateUserProfile({ email: e.target.value })} className="k-input h-8 px-2.5" />
                  </label>
                  <label className="flex flex-col gap-1">
                    Rôle
                    <input value={userProfile.role} onChange={(e) => updateUserProfile({ role: e.target.value })} className="k-input h-8 px-2.5" />
                  </label>
                </div>
              </div>

              <div className="p-5 rounded-2xl border flex flex-col gap-4" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
                <h2 className="text-[14px] font-semibold">Sauvegarde automatique & Synchronisation serveur</h2>
                <label className="flex flex-col gap-1 text-[11.5px] max-w-xs">
                  Délai de regroupement auto-save (ms)
                  <select
                    value={userProfile.autoSaveDelayMs}
                    onChange={(e) => updateUserProfile({ autoSaveDelayMs: Number(e.target.value) })}
                    className="k-input h-8 px-2"
                  >
                    <option value={400}>400 ms (très réactif)</option>
                    <option value={900}>900 ms (recommandé)</option>
                    <option value={2000}>2 000 ms (économie disque)</option>
                  </select>
                </label>

                <label className="flex items-center gap-2 text-[12px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={userProfile.serverSyncEnabled}
                    onChange={(e) => updateUserProfile({ serverSyncEnabled: e.target.checked })}
                  />
                  Activer la synchronisation vers un backend API personnel
                </label>

                {userProfile.serverSyncEnabled && (
                  <label className="flex flex-col gap-1 text-[11.5px]">
                    URL Endpoint serveur (PUT JSON)
                    <input
                      value={userProfile.serverEndpoint || ''}
                      onChange={(e) => updateUserProfile({ serverEndpoint: e.target.value })}
                      placeholder="https://mon-serveur.fr/api/projects"
                      className="k-input h-8 px-2.5 font-mono-num"
                    />
                  </label>
                )}
              </div>

              <div className="p-5 rounded-2xl border flex flex-col gap-3" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-semibold">Espace de stockage par projet</h2>
                  <span className="text-[11.5px] font-mono-num" style={{ color: 'var(--k-cyan)' }}>
                    Total : {formatBytes(totalProjectsBytes)}
                    {storageQuota?.quota ? ` / ${formatBytes(storageQuota.quota)} disponibles` : ''}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {projects.map((p) => {
                    const st = projectService.computeStorageStats(p);
                    return (
                      <div key={p.id} className="flex items-center justify-between p-2.5 rounded-xl border text-[11.5px]" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                        <div>
                          <span className="font-semibold">{p.name}</span>{' '}
                          <span className="text-[10px]" style={{ color: 'var(--k-text-muted)' }}>
                            ({st.pagesCount} pages, {st.assetsCount} médias, {st.versionsCount} versions)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num">{formatBytes(st.totalBytes)}</span>
                          <button
                            type="button"
                            onClick={() => void syncProjectNow(p.id)}
                            className="px-2 py-1 rounded border text-[10px] hover:bg-[var(--k-bg-hover)] cursor-pointer"
                            style={{ borderColor: 'var(--k-border)' }}
                          >
                            Tester synchro
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Accès rapides sur le Tableau de bord */}
              {section === 'dashboard' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <QuickCreateCard
                    title="Page vierge blanche"
                    desc="Surface blanche 0 élément, dimensions au choix"
                    color="linear-gradient(135deg,#f8fafc,#94a3b8)"
                    darkText
                    onClick={() => setNewProjectOpen('blank-page')}
                  />
                  <QuickCreateCard
                    title="Projet vierge"
                    desc="Architecture totalement vide sans contenu"
                    color="linear-gradient(135deg,#1e293b,#334155)"
                    onClick={() => setNewProjectOpen('blank-project')}
                  />
                  <QuickCreateCard
                    title="Depuis un modèle"
                    desc="SaaS, Portfolio, E-Commerce ou Vitrine"
                    color="linear-gradient(135deg,#4f46e5,#0891b2)"
                    onClick={() => setNewProjectOpen('template')}
                  />
                  <QuickCreateCard
                    title="Dupliquer / Importer"
                    desc="Cloner un projet ou restaurer un ZIP/JSON"
                    color="linear-gradient(135deg,#7c3aed,#db2777)"
                    onClick={() => setNewProjectOpen('duplicate')}
                  />
                </div>
              )}

              {/* Barre de recherche, filtres, tri, vue grille/liste */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 opacity-50" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Rechercher par nom ou description..."
                      className="k-input h-8 pl-8 pr-3 text-[11.5px] w-64"
                    />
                  </div>
                  <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="k-input h-8 px-2 text-[11px]">
                    <option value="all">Tous les types</option>
                    {Object.entries(TYPE_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>{l}</option>
                    ))}
                  </select>
                  <select value={folderFilter} onChange={(e) => setFolderFilter(e.target.value)} className="k-input h-8 px-2 text-[11px]">
                    <option value="all">Tous les dossiers</option>
                    {folders.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="k-input h-8 px-2 text-[11px]">
                    <option value="updated">Dernière modification</option>
                    <option value="saved">Dernière sauvegarde</option>
                    <option value="created">Date de création</option>
                    <option value="name">Nom (A → Z)</option>
                  </select>
                  <div className="flex p-0.5 rounded-lg border" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      className="w-7 h-7 rounded flex items-center justify-center cursor-pointer"
                      style={{ background: viewMode === 'grid' ? 'var(--k-accent-soft)' : 'transparent', color: viewMode === 'grid' ? 'var(--k-accent)' : 'var(--k-text-muted)' }}
                      title="Vue grille"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className="w-7 h-7 rounded flex items-center justify-center cursor-pointer"
                      style={{ background: viewMode === 'list' ? 'var(--k-accent-soft)' : 'transparent', color: viewMode === 'list' ? 'var(--k-accent)' : 'var(--k-text-muted)' }}
                      title="Vue liste détaillée"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Liste ou grille des projets */}
              {displayedProjects.length === 0 ? (
                <div className="rounded-2xl border border-dashed py-16 text-center flex flex-col items-center gap-2" style={{ borderColor: 'var(--k-border-strong)', color: 'var(--k-text-muted)' }}>
                  <FolderKanban className="w-8 h-8 opacity-40" />
                  <div className="text-[13px]">Aucun projet dans cette section.</div>
                  {section !== 'trash' && section !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => setNewProjectOpen('blank-page')}
                      className="mt-2 h-8 px-4 rounded-xl text-white text-[12px] font-medium cursor-pointer"
                      style={{ background: 'var(--k-accent)' }}
                    >
                      + Créer un projet
                    </button>
                  )}
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {displayedProjects.map(renderProjectCard)}
                </div>
              ) : (
                <div className="rounded-2xl border overflow-visible" style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}>
                  <table className="w-full text-left border-collapse text-[11.5px]">
                    <thead>
                      <tr className="border-b text-[10px] uppercase tracking-wider" style={{ borderColor: 'var(--k-border)', color: 'var(--k-text-muted)' }}>
                        <th className="py-2.5 px-4">Projet</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Création</th>
                        <th className="py-2.5 px-3">Modifié</th>
                        <th className="py-2.5 px-3">Sauvegarde</th>
                        <th className="py-2.5 px-3">Taille</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedProjects.map((p) => {
                        const stats = projectService.computeStorageStats(p);
                        return (
                          <tr key={p.id} className="border-b hover:bg-[var(--k-bg-hover)]/40" style={{ borderColor: 'var(--k-border-subtle)' }}>
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-lg shrink-0 border" style={{ background: p.thumbnailColor, borderColor: 'var(--k-border)' }} />
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => !p.trashed && void openProject(p.id)}
                                    className="font-semibold hover:underline cursor-pointer text-left"
                                  >
                                    {p.name}
                                  </button>
                                  <div className="text-[10px]" style={{ color: 'var(--k-text-muted)' }}>{p.folder}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-3">{TYPE_LABELS[p.projectType || 'custom']}</td>
                            <td className="py-2.5 px-3 font-mono-num text-[10.5px]">{new Date(p.createdAt).toLocaleDateString('fr-FR')}</td>
                            <td className="py-2.5 px-3 font-mono-num text-[10.5px]">{new Date(p.updatedAt).toLocaleString('fr-FR')}</td>
                            <td className="py-2.5 px-3 font-mono-num text-[10.5px]">{new Date(p.lastSavedAt || p.updatedAt).toLocaleTimeString('fr-FR')}</td>
                            <td className="py-2.5 px-3 font-mono-num text-[10.5px]">{formatBytes(stats.totalBytes)}</td>
                            <td className="py-2.5 px-4 text-right">
                              <div className="inline-flex items-center gap-1 relative">
                                {!p.trashed ? (
                                  <button
                                    type="button"
                                    onClick={() => void openProject(p.id)}
                                    className="h-6 px-2.5 rounded text-white text-[10.5px] font-medium cursor-pointer"
                                    style={{ background: 'var(--k-accent)' }}
                                  >
                                    Ouvrir
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => void restoreTrashedProject(p.id)}
                                    className="h-6 px-2.5 rounded border text-[10.5px] cursor-pointer"
                                    style={{ borderColor: 'var(--k-emerald)', color: 'var(--k-emerald)' }}
                                  >
                                    Restaurer
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setDetailsProject(p)}
                                  className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer"
                                  title="Infos & Versions"
                                >
                                  <Info className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOpenMenuId(openMenuId === p.id ? null : p.id)}
                                  className="w-6 h-6 rounded hover:bg-[var(--k-bg-hover)] flex items-center justify-center cursor-pointer"
                                >
                                  <MoreVertical className="w-3.5 h-3.5" />
                                </button>
                                {openMenuId === p.id && (
                                  <ProjectActionMenu
                                    project={p}
                                    onClose={() => setOpenMenuId(null)}
                                    onOpen={() => void openProject(p.id)}
                                    onRename={() => startRename(p)}
                                    onDuplicate={() => void duplicateProject(p.id)}
                                    onMoveFolder={() => handleMoveFolder(p)}
                                    onDetails={() => setDetailsProject(p)}
                                    onExportZip={() => void backupService.downloadFullBackupArchive(p).then((f) => pushToast('success', 'Archive ZIP téléchargée', f))}
                                    onExportJson={() => exportProjectJsonFile(p)}
                                    onArchive={() => void toggleArchive(p.id)}
                                    onTrash={() => void trashProject(p.id)}
                                    onRestore={() => void restoreTrashedProject(p.id)}
                                    onDeletePermanent={() => {
                                      if (window.confirm(`Supprimer définitivement « ${p.name} » ?`)) void deleteProject(p.id);
                                    }}
                                  />
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {newProjectOpen && <NewProjectModal initialMode={newProjectOpen} onClose={() => setNewProjectOpen(null)} />}
      {detailsProject && <ProjectDetailsModal project={detailsProject} onClose={() => setDetailsProject(null)} />}
    </div>
  );
}

function QuickCreateCard({
  title,
  desc,
  color,
  darkText = false,
  onClick,
}: {
  title: string;
  desc: string;
  color: string;
  darkText?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-4 rounded-2xl border text-left transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between min-h-[104px]"
      style={{ background: color, borderColor: 'rgba(255,255,255,0.12)', color: darkText ? '#0f172a' : '#ffffff' }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold">{title}</span>
        <Plus className="w-4 h-4 opacity-80" />
      </div>
      <div className="text-[11px] opacity-85 mt-2 leading-snug">{desc}</div>
    </button>
  );
}

function ProjectActionMenu({
  project,
  onClose,
  onOpen,
  onRename,
  onDuplicate,
  onMoveFolder,
  onDetails,
  onExportZip,
  onExportJson,
  onArchive,
  onTrash,
  onRestore,
  onDeletePermanent,
}: {
  project: StudioProject;
  onClose: () => void;
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onMoveFolder: () => void;
  onDetails: () => void;
  onExportZip: () => void;
  onExportJson: () => void;
  onArchive: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDeletePermanent: () => void;
}) {
  return (
    <div
      className="absolute right-0 top-8 w-52 rounded-xl border shadow-2xl p-1.5 z-50 flex flex-col gap-0.5 text-left"
      style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border-strong)' }}
      onMouseLeave={onClose}
    >
      {!project.trashed ? (
        <>
          <ActionItem icon={ExternalLink} label="Ouvrir dans le studio" onClick={() => { onOpen(); onClose(); }} />
          <ActionItem icon={Info} label="Infos, Versions & Médias" onClick={() => { onDetails(); onClose(); }} />
          <ActionItem icon={Settings} label="Renommer" onClick={onRename} />
          <ActionItem icon={Copy} label="Dupliquer / Copier" onClick={() => { onDuplicate(); onClose(); }} />
          <ActionItem icon={FolderInput} label="Déplacer de dossier" onClick={() => { onMoveFolder(); onClose(); }} />
          <ActionItem icon={Download} label="Sauvegarde ZIP complète" onClick={() => { onExportZip(); onClose(); }} />
          <ActionItem icon={Download} label="Exporter .kadra.json" onClick={() => { onExportJson(); onClose(); }} />
          <ActionItem icon={project.archived ? ArchiveRestore : Archive} label={project.archived ? 'Restaurer des archives' : 'Archiver'} onClick={() => { onArchive(); onClose(); }} />
          <ActionItem icon={Trash2} label="Mettre à la corbeille" danger onClick={() => { onTrash(); onClose(); }} />
        </>
      ) : (
        <>
          <ActionItem icon={RotateCcw} label="Restaurer le projet" onClick={() => { onRestore(); onClose(); }} />
          <ActionItem icon={Trash2} label="Supprimer définitivement" danger onClick={() => { onDeletePermanent(); onClose(); }} />
        </>
      )}
    </div>
  );
}

function ActionItem({
  icon: Icon,
  label,
  danger = false,
  onClick,
}: {
  icon: typeof Info;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] hover:bg-[var(--k-bg-hover)] cursor-pointer w-full text-left"
      style={{ color: danger ? 'var(--k-rose)' : 'var(--k-text)' }}
    >
      <Icon className="w-3.5 h-3.5 opacity-80" />
      <span>{label}</span>
    </button>
  );
}
