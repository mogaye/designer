import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Cloud,
  Code2,
  Download,
  Eye,
  Film,
  FolderOpen,
  History,
  Layers,
  Menu,
  Moon,
  Palette,
  Redo2,
  Rocket,
  Save,
  Settings,
  Sun,
  Undo2,
  FileCode2,
  RotateCcw,
  Bookmark,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import type { StudioMode } from '../../types/studio';

export function TopBar() {
  const project = useStudioStore((s) => s.project);
  const mode = useStudioStore((s) => s.mode);
  const theme = useStudioStore((s) => s.theme);
  const saveStatus = useStudioStore((s) => s.saveStatus);
  const saveError = useStudioStore((s) => s.saveError);
  const lastSavedAt = useStudioStore((s) => s.lastSavedAt);
  const historyIndex = useStudioStore((s) => s.historyIndex);
  const historyLen = useStudioStore((s) => s.history.length);

  const returnToHub = useStudioStore((s) => s.returnToHub);
  const setMode = useStudioStore((s) => s.setMode);
  const toggleTheme = useStudioStore((s) => s.toggleTheme);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const renameProject = useStudioStore((s) => s.renameProject);
  const forceSave = useStudioStore((s) => s.forceSave);
  const setActiveLeftTool = useStudioStore((s) => s.setActiveLeftTool);
  const setActiveModal = useStudioStore((s) => s.setActiveModal);
  const createSnapshot = useStudioStore((s) => s.createSnapshot);
  const resetLayout = useStudioStore((s) => s.resetLayout);
  const saveNamedLayout = useStudioStore((s) => s.saveNamedLayout);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  if (!project) return null;

  const modes: Array<{ id: StudioMode; label: string; icon: typeof Palette }> = [
    { id: 'design', label: 'Conception', icon: Palette },
    { id: 'animation', label: 'Animation', icon: Film },
    { id: 'code', label: 'Code', icon: Code2 },
    { id: 'preview', label: 'Aperçu', icon: Eye },
  ];

  const startRename = () => {
    setNameDraft(project.name);
    setEditingName(true);
  };
  const commitRename = () => {
    if (nameDraft.trim()) renameProject(project.id, nameDraft.trim());
    setEditingName(false);
  };

  return (
    <header
      className="h-[46px] shrink-0 px-2.5 flex items-center justify-between gap-2 border-b select-none z-40"
      style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border)' }}
    >
      {/* Gauche : Retour aux projets + Nom + Sauvegarde + Historique */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => void returnToHub()}
          className="flex items-center gap-1.5 px-2 py-1 rounded-lg border hover:bg-[var(--k-bg-hover)] transition-colors cursor-pointer shrink-0 text-[11px] font-medium"
          style={{ borderColor: 'var(--k-border)', color: 'var(--k-text-secondary)' }}
          title="Sauvegarder et retourner à l'Espace Projets"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Projets</span>
        </button>

        <span className="h-4 w-px" style={{ background: 'var(--k-border)' }} />

        {editingName ? (
          <input
            autoFocus
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitRename();
              if (e.key === 'Escape') setEditingName(false);
            }}
            className="k-input h-6 px-2 text-[12px] font-medium w-[160px]"
          />
        ) : (
          <button
            type="button"
            onClick={startRename}
            className="text-[12px] font-semibold truncate max-w-[160px] px-1.5 py-0.5 rounded hover:bg-[var(--k-bg-hover)] cursor-pointer"
            title="Cliquer pour renommer le projet"
          >
            {project.name}
          </button>
        )}

        <div className="hidden md:flex items-center gap-1">
          <span
            className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium"
            style={{
              background:
                saveStatus === 'error'
                  ? 'rgba(244,63,94,0.16)'
                  : saveStatus === 'saved'
                    ? 'rgba(16,185,129,0.12)'
                    : saveStatus === 'saving'
                      ? 'rgba(34,211,238,0.14)'
                      : 'rgba(245,158,11,0.14)',
              color:
                saveStatus === 'error'
                  ? 'var(--k-rose)'
                  : saveStatus === 'saved'
                    ? 'var(--k-emerald)'
                    : saveStatus === 'saving'
                      ? 'var(--k-cyan)'
                      : 'var(--k-amber)',
            }}
            title={
              saveError
                ? `Erreur : ${saveError}`
                : lastSavedAt
                  ? `Dernière sauvegarde confirmée : ${new Date(lastSavedAt).toLocaleTimeString('fr-FR')}`
                  : 'Sauvegarde automatique locale'
            }
          >
            {saveStatus === 'error' ? (
              <AlertCircle className="w-3 h-3" />
            ) : saveStatus === 'saved' ? (
              <Check className="w-3 h-3" />
            ) : (
              <Cloud className="w-3 h-3" />
            )}
            <span>
              {saveStatus === 'error'
                ? 'Erreur sauvegarde'
                : saveStatus === 'saving'
                  ? 'Sauvegarde...'
                  : saveStatus === 'dirty'
                    ? 'Non sauvegardé'
                    : lastSavedAt
                      ? `Sauvegardé ${new Date(lastSavedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
                      : 'Sauvegardé'}
            </span>
          </span>
          <button
            type="button"
            onClick={() => void forceSave()}
            className="w-6 h-6 rounded-md flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
            title="Sauvegarder immédiatement (Ctrl+S)"
          >
            <Save className="w-3.5 h-3.5" style={{ color: saveStatus === 'dirty' ? 'var(--k-amber)' : 'var(--k-text-muted)' }} />
          </button>
        </div>

        <div className="flex items-center gap-0.5 ml-1">
          <button
            type="button"
            onClick={undo}
            disabled={historyIndex <= 0}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[var(--k-bg-hover)] disabled:opacity-30 cursor-pointer disabled:cursor-default"
            title="Annuler (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={historyIndex >= historyLen - 1}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[var(--k-bg-hover)] disabled:opacity-30 cursor-pointer disabled:cursor-default"
            title="Rétablir (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setActiveLeftTool('history')}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
            title="Historique & Points de restauration"
          >
            <History className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Centre : Modes */}
      <div
        className="flex items-center p-0.5 rounded-lg border shrink-0"
        style={{ background: 'var(--k-bg-input)', borderColor: 'var(--k-border)' }}
      >
        {modes.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer"
              style={{
                background: active ? 'var(--k-accent)' : 'transparent',
                color: active ? '#ffffff' : 'var(--k-text-secondary)',
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Droite : Actions */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setActiveLeftTool('pages')}
          className="hidden xl:flex items-center gap-1 h-7 px-2 rounded-md text-[11px] hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ color: 'var(--k-text-secondary)' }}
          title="Gestion des pages"
        >
          <FileCode2 className="w-3.5 h-3.5" />
          <span>Pages</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveLeftTool('components')}
          className="hidden xl:flex items-center gap-1 h-7 px-2 rounded-md text-[11px] hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ color: 'var(--k-text-secondary)' }}
          title="Composants réutilisables"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Composants</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('settings')}
          className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ color: 'var(--k-text-secondary)' }}
          title="Paramètres, Tokens, SEO & Diagnostic"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ color: 'var(--k-text-secondary)' }}
          title={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('export')}
          className="flex items-center gap-1.5 h-7 px-2.5 rounded-md border text-[11px] font-medium hover:bg-[var(--k-bg-hover)] cursor-pointer"
          style={{ borderColor: 'var(--k-border-strong)', color: 'var(--k-text)' }}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Exporter</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('publish')}
          className="flex items-center gap-1.5 h-7 px-3 rounded-md text-[11px] font-semibold text-white shadow cursor-pointer hover:brightness-110 transition-all"
          style={{ background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' }}
        >
          <Rocket className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Publier</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-[var(--k-bg-hover)] cursor-pointer"
            title="Menu général"
          >
            <Menu className="w-3.5 h-3.5" />
          </button>
          {menuOpen && (
            <div
              className="absolute right-0 top-9 w-56 rounded-xl border shadow-2xl p-1.5 z-50 flex flex-col gap-0.5"
              style={{ background: 'var(--k-bg-panel)', borderColor: 'var(--k-border-strong)' }}
              onMouseLeave={() => setMenuOpen(false)}
            >
              <MenuBtn icon={FolderOpen} label="Retour aux projets" onClick={() => { void returnToHub(); setMenuOpen(false); }} />
              <MenuBtn icon={Save} label="Créer un point de restauration" onClick={() => { createSnapshot(`Snapshot ${new Date().toLocaleTimeString('fr-FR')}`); setMenuOpen(false); }} />
              <MenuBtn icon={Bookmark} label="Enregistrer la disposition" onClick={() => { saveNamedLayout(); setMenuOpen(false); }} />
              <MenuBtn icon={RotateCcw} label="Restaurer disposition par défaut" onClick={() => { resetLayout(); setMenuOpen(false); }} />
              <MenuBtn icon={Settings} label="Audit SEO & Accessibilité" onClick={() => { setActiveModal('settings'); setMenuOpen(false); }} />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuBtn({ icon: Icon, label, onClick }: { icon: typeof FolderOpen; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] text-left hover:bg-[var(--k-bg-hover)] cursor-pointer"
      style={{ color: 'var(--k-text)' }}
    >
      <Icon className="w-3.5 h-3.5 opacity-75" />
      <span>{label}</span>
    </button>
  );
}
