import { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  GitCompare,
  HardDrive,
  History,
  Info,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { formatBytes } from '../../core/utils';
import { exportProjectJsonFile } from '../../core/exporter';
import { backupService } from '../../services/backupService';
import { projectService } from '../../services/projectService';
import { useStudioStore } from '../../store/useStudioStore';
import type { StudioProject } from '../../types/studio';
import { Modal } from '../ui/Primitives';

const THUMBS = [
  'linear-gradient(135deg,#312e81,#0891b2)',
  'linear-gradient(135deg,#7c3aed,#db2777)',
  'linear-gradient(135deg,#0f766e,#1d4ed8)',
  'linear-gradient(135deg,#be123c,#ea580c)',
  'linear-gradient(135deg,#1e293b,#334155)',
  'linear-gradient(135deg,#f8fafc,#94a3b8)',
];

export function ProjectDetailsModal({
  project,
  onClose,
}: {
  project: StudioProject;
  onClose: () => void;
}) {
  const projects = useStudioStore((s) => s.projects);
  const currentProject = projects.find((p) => p.id === project.id) || project;

  const updateProjectMetadata = useStudioStore((s) => s.updateProjectMetadata);
  const purgeUnusedAssetsInProject = useStudioStore((s) => s.purgeUnusedAssetsInProject);
  const createSnapshotForProject = useStudioStore((s) => s.createSnapshotForProject);
  const restoreSnapshotForProject = useStudioStore((s) => s.restoreSnapshotForProject);
  const duplicateSnapshotAsProject = useStudioStore((s) => s.duplicateSnapshotAsProject);
  const openProject = useStudioStore((s) => s.openProject);
  const pushToast = useStudioStore((s) => s.pushToast);

  const [tab, setTab] = useState<'info' | 'versions' | 'assets'>('info');
  const [name, setName] = useState(currentProject.name);
  const [description, setDescription] = useState(currentProject.description);
  const [folder, setFolder] = useState(currentProject.folder);
  const [thumb, setThumb] = useState(currentProject.thumbnailColor);
  const [snapLabel, setSnapLabel] = useState('');
  const [compareA, setCompareA] = useState<string>(currentProject.snapshots[0]?.id || '');
  const [compareB, setCompareB] = useState<string>('current');

  const stats = useMemo(() => projectService.computeStorageStats(currentProject), [currentProject]);
  const unusedAssets = useMemo(() => projectService.getUnusedAssets(currentProject), [currentProject]);

  const diff = useMemo(() => {
    if (!compareA) return null;
    const snapA = currentProject.snapshots.find((s) => s.id === compareA);
    if (!snapA) return null;
    const targetB =
      compareB === 'current'
        ? currentProject
        : currentProject.snapshots.find((s) => s.id === compareB) || currentProject;
    return backupService.compareSnapshots(snapA, targetB);
  }, [compareA, compareB, currentProject]);

  const handleSaveMeta = async () => {
    await updateProjectMetadata(currentProject.id, {
      name: name.trim() || currentProject.name,
      description,
      folder: folder.trim() || 'Mes projets',
      thumbnailColor: thumb,
    });
  };

  return (
    <Modal
      wide
      title={`Projet — ${currentProject.name}`}
      subtitle={`ID : ${currentProject.id} • Stockage local isolé`}
      onClose={onClose}
    >
      <div className="flex min-h-[470px]">
        {/* Navigation latérale modale */}
        <div className="w-[190px] shrink-0 border-r p-2.5 flex flex-col gap-1" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
          {([
            ['info', 'Informations & Infos', Info],
            ['versions', `Versions (${currentProject.snapshots.length})`, History],
            ['assets', `Ressources (${stats.assetsCount})`, HardDrive],
          ] as const).map(([id, lbl, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11.5px] text-left cursor-pointer"
              style={{
                background: tab === id ? 'var(--k-accent-soft)' : 'transparent',
                color: tab === id ? 'var(--k-accent)' : 'var(--k-text-secondary)',
                fontWeight: tab === id ? 600 : 500,
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{lbl}</span>
            </button>
          ))}

          <div className="mt-auto pt-3 border-t flex flex-col gap-1.5" style={{ borderColor: 'var(--k-border-subtle)' }}>
            <button
              type="button"
              onClick={() => void backupService.downloadFullBackupArchive(currentProject).then((f) => pushToast('success', 'Sauvegarde ZIP créée', f))}
              className="h-8 px-2.5 rounded-lg border text-[11px] flex items-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--k-border-strong)' }}
            >
              <Download className="w-3.5 h-3.5" /> Sauvegarde ZIP
            </button>
            <button
              type="button"
              onClick={() => exportProjectJsonFile(currentProject)}
              className="h-8 px-2.5 rounded-lg border text-[11px] flex items-center gap-1.5 hover:bg-[var(--k-bg-hover)] cursor-pointer"
              style={{ borderColor: 'var(--k-border)' }}
            >
              <Download className="w-3.5 h-3.5" /> Export .kadra.json
            </button>
          </div>
        </div>

        {/* Contenu */}
        <div className="flex-1 p-5 overflow-y-auto flex flex-col gap-4">
          {tab === 'info' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <Metric label="Espace utilisé" value={formatBytes(stats.totalBytes)} />
                <Metric label="Pages / Éléments" value={`${stats.pagesCount} / ${stats.elementsCount}`} />
                <Metric label="Animations / Logique" value={`${stats.animationsCount} / ${stats.interactionsCount}`} />
                <Metric label="Composants / Versions" value={`${stats.componentsCount} / ${stats.versionsCount}`} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <label className="flex flex-col gap-1">
                  Nom du projet
                  <input value={name} onChange={(e) => setName(e.target.value)} className="k-input h-8 px-2.5" />
                </label>
                <label className="flex flex-col gap-1">
                  Dossier
                  <input value={folder} onChange={(e) => setFolder(e.target.value)} className="k-input h-8 px-2.5" />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-[11px]">
                Description
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="k-input p-2 resize-none" />
              </label>

              <div className="flex items-center gap-2">
                <span className="text-[11px]" style={{ color: 'var(--k-text-muted)' }}>Miniature :</span>
                {THUMBS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setThumb(t)}
                    className="w-7 h-7 rounded-lg border-2 cursor-pointer"
                    style={{ background: t, borderColor: thumb === t ? '#fff' : 'transparent' }}
                  />
                ))}
              </div>

              <div className="p-3 rounded-xl border grid grid-cols-2 gap-2 text-[11px]" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                <div>Créé le : <strong className="font-mono-num">{new Date(currentProject.createdAt).toLocaleString('fr-FR')}</strong></div>
                <div>Modifié le : <strong className="font-mono-num">{new Date(currentProject.updatedAt).toLocaleString('fr-FR')}</strong></div>
                <div>Dernière sauvegarde : <strong className="font-mono-num">{new Date(currentProject.lastSavedAt || currentProject.updatedAt).toLocaleString('fr-FR')}</strong></div>
                <div>Statut synchro : <strong className="text-cyan-400">{currentProject.syncStatus === 'synced' ? 'Synchronisé serveur' : 'Sauvegardé localement'}</strong></div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => { void openProject(currentProject.id); onClose(); }}
                  className="h-8 px-3.5 rounded-lg border text-[11.5px] font-medium hover:bg-[var(--k-bg-hover)] cursor-pointer"
                  style={{ borderColor: 'var(--k-border-strong)' }}
                >
                  Ouvrir dans le studio
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveMeta()}
                  className="h-8 px-4 rounded-lg text-[11.5px] font-semibold text-white cursor-pointer"
                  style={{ background: 'var(--k-accent)' }}
                >
                  Enregistrer les modifications
                </button>
              </div>
            </>
          )}

          {tab === 'versions' && (
            <>
              <div className="flex gap-2">
                <input
                  value={snapLabel}
                  onChange={(e) => setSnapLabel(e.target.value)}
                  placeholder="Nommer une nouvelle version (ex: Avant refonte Hero)..."
                  className="k-input flex-1 h-8 px-2.5 text-[11.5px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    void createSnapshotForProject(currentProject.id, snapLabel.trim() || `Version ${currentProject.snapshots.length + 1}`);
                    setSnapLabel('');
                  }}
                  className="h-8 px-3 rounded-lg text-white text-[11.5px] font-medium flex items-center gap-1 cursor-pointer"
                  style={{ background: 'var(--k-accent)' }}
                >
                  <Plus className="w-3.5 h-3.5" /> Créer version
                </button>
              </div>

              {/* Comparateur de deux versions */}
              {currentProject.snapshots.length > 0 && (
                <div className="p-3 rounded-xl border flex flex-col gap-2" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                  <div className="flex items-center gap-2 text-[11px] font-semibold" style={{ color: 'var(--k-cyan)' }}>
                    <GitCompare className="w-3.5 h-3.5" />
                    Comparateur de versions
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select value={compareA} onChange={(e) => setCompareA(e.target.value)} className="k-input h-7 px-2 text-[11px]">
                      {currentProject.snapshots.map((s) => (
                        <option key={s.id} value={s.id}>{s.label} ({new Date(s.timestamp).toLocaleTimeString('fr-FR')})</option>
                      ))}
                    </select>
                    <select value={compareB} onChange={(e) => setCompareB(e.target.value)} className="k-input h-7 px-2 text-[11px]">
                      <option value="current">État actuel du projet</option>
                      {currentProject.snapshots.map((s) => (
                        <option key={s.id} value={s.id}>{s.label} ({new Date(s.timestamp).toLocaleTimeString('fr-FR')})</option>
                      ))}
                    </select>
                  </div>
                  {diff && (
                    <div className="text-[11px] flex flex-wrap gap-3 pt-1" style={{ color: 'var(--k-text-secondary)' }}>
                      <span>Pages ajoutées : <strong>{diff.pagesAdded.length}</strong></span>
                      <span>Pages supprimées : <strong>{diff.pagesRemoved.length}</strong></span>
                      <span>Pages modifiées : <strong>{diff.pagesModified.length}</strong></span>
                      <span>Δ Composants : <strong className="font-mono-num">{diff.componentsDelta >= 0 ? `+${diff.componentsDelta}` : diff.componentsDelta}</strong></span>
                      <span>Δ Médias : <strong className="font-mono-num">{diff.assetsDelta >= 0 ? `+${diff.assetsDelta}` : diff.assetsDelta}</strong></span>
                    </div>
                  )}
                </div>
              )}

              {currentProject.snapshots.length === 0 ? (
                <div className="text-center py-8 text-[11.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Aucune version enregistrée. Chaque restauration crée automatiquement une sauvegarde de sécurité de l’état courant.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {currentProject.snapshots.map((sn) => (
                    <div key={sn.id} className="p-3 rounded-xl border flex items-center justify-between gap-3" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] font-semibold truncate">{sn.label}</span>
                          {sn.isAutoSafety && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                              Sécurité auto
                            </span>
                          )}
                        </div>
                        <div className="text-[10.5px] font-mono-num mt-0.5" style={{ color: 'var(--k-text-muted)' }}>
                          {new Date(sn.timestamp).toLocaleString('fr-FR')} • {sn.summary}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => void duplicateSnapshotAsProject(currentProject.id, sn.id)}
                          className="h-7 px-2.5 rounded-lg border text-[10.5px] flex items-center gap-1 hover:bg-[var(--k-bg-hover)] cursor-pointer"
                          style={{ borderColor: 'var(--k-border)' }}
                          title="Créer un nouveau projet indépendant depuis cette version"
                        >
                          <Copy className="w-3 h-3" /> Dupliquer
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Restaurer « ${sn.label} » ? Une sauvegarde de sécurité automatique de l'état actuel sera créée avant d'appliquer.`)) {
                              void restoreSnapshotForProject(currentProject.id, sn.id);
                            }
                          }}
                          className="h-7 px-2.5 rounded-lg text-[10.5px] font-medium text-white flex items-center gap-1 cursor-pointer"
                          style={{ background: 'var(--k-accent)' }}
                        >
                          <RotateCcw className="w-3 h-3" /> Restaurer
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'assets' && (
            <>
              <div className="flex items-center justify-between p-3 rounded-xl border" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                <div>
                  <div className="text-[12px] font-semibold">Gestionnaire des ressources isolées du projet</div>
                  <div className="text-[10.5px]" style={{ color: 'var(--k-text-muted)' }}>
                    {stats.assetsCount} fichier(s) ({formatBytes(stats.assetsBytes)}) • {unusedAssets.length} inutilisé(s)
                  </div>
                </div>
                <button
                  type="button"
                  disabled={unusedAssets.length === 0}
                  onClick={() => void purgeUnusedAssetsInProject(currentProject.id)}
                  className="h-8 px-3 rounded-lg border text-[11px] flex items-center gap-1.5 hover:bg-rose-500/15 text-rose-400 disabled:opacity-35 cursor-pointer"
                  style={{ borderColor: 'var(--k-border-strong)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Nettoyer les inutilisés ({unusedAssets.length})
                </button>
              </div>
              {currentProject.assets.length === 0 ? (
                <div className="text-center py-8 text-[11.5px]" style={{ color: 'var(--k-text-muted)' }}>
                  Aucune ressource média stockée dans ce projet.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {currentProject.assets.map((a) => {
                    const unused = unusedAssets.some((u) => u.id === a.id);
                    return (
                      <div key={a.id} className="p-2.5 rounded-lg border flex items-center justify-between gap-2 text-[11px]" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
                        <div className="min-w-0">
                          <div className="font-medium truncate">{a.name}</div>
                          <div className="text-[9.5px] font-mono-num" style={{ color: 'var(--k-text-muted)' }}>
                            {a.type} • {formatBytes(a.size)}
                          </div>
                        </div>
                        <span className={`text-[9.5px] px-1.5 py-0.5 rounded ${unused ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                          {unused ? 'Inutilisé' : 'Utilisé'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 rounded-xl border" style={{ background: 'var(--k-bg-panel-alt)', borderColor: 'var(--k-border)' }}>
      <div className="text-[9.5px]" style={{ color: 'var(--k-text-muted)' }}>{label}</div>
      <div className="text-[13px] font-bold font-mono-num mt-0.5">{value}</div>
    </div>
  );
}
