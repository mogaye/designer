import JSZip from 'jszip';
import { generateProjectFiles } from '../core/codeGenerator';
import { saveProjectToDbStrict } from '../core/storage';
import { deepClone, downloadBlob, slugify, uid } from '../core/utils';
import type { ProjectVersionSnapshot, StudioProject, UserProfile } from '../types/studio';
import { projectService } from './projectService';

export interface SaveConfirmation {
  ok: boolean;
  savedAt?: number;
  checksum?: string;
  skipped?: boolean;
  error?: string;
}

export interface VersionDiffSummary {
  versionA: string;
  versionB: string;
  pagesAdded: string[];
  pagesRemoved: string[];
  pagesModified: Array<{ name: string; elementsDelta: number; animationsDelta: number; interactionsDelta: number }>;
  componentsDelta: number;
  assetsDelta: number;
  collectionsDelta: number;
  variablesDelta: number;
}

/**
 * Hash FNV-1a rapide et déterministe pour détecter les modifications réelles
 * du contenu d'un projet sans déclencher de sauvegardes inutiles.
 */
export function computeProjectChecksum(project: StudioProject): string {
  const payload = JSON.stringify({
    name: project.name,
    description: project.description,
    folder: project.folder,
    pages: project.pages,
    activePageId: project.activePageId,
    components: project.components,
    assets: project.assets,
    collections: project.collections,
    variables: project.variables,
    menus: project.menus,
    customFiles: project.customFiles,
    settings: project.settings,
  });
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function summarizeProjectCounts(project: StudioProject) {
  let nodesCount = 0;
  let animationsCount = 0;
  let interactionsCount = 0;
  project.pages.forEach((pg) => {
    const nodes = Object.values(pg.nodes);
    nodesCount += Math.max(0, nodes.length - 1);
    nodes.forEach((n) => {
      animationsCount += n.animations.length;
    });
    animationsCount += pg.sequences.length;
    interactionsCount += pg.interactions.length;
  });
  return {
    pagesCount: project.pages.length,
    nodesCount,
    assetsCount: project.assets.length,
    animationsCount,
    interactionsCount,
  };
}

/**
 * Service indépendant de sauvegarde, versionnage, comparaison et archives de sécurité.
 */
export const backupService = {
  /**
   * Sauvegarde immédiate et confirmée dans IndexedDB.
   * Vérifie l'intégrité avant écriture et compare le checksum pour éviter les écritures redondantes.
   */
  async saveProjectConfirmed(
    project: StudioProject,
    opts?: { force?: boolean; previousChecksum?: string }
  ): Promise<SaveConfirmation> {
    try {
      const integrity = projectService.validateIntegrity(project);
      if (!integrity.valid) {
        return { ok: false, error: integrity.errors.join(' ') };
      }

      const checksum = computeProjectChecksum(project);
      if (!opts?.force && opts?.previousChecksum && opts.previousChecksum === checksum) {
        return { ok: true, skipped: true, savedAt: project.lastSavedAt || project.updatedAt, checksum };
      }

      const now = Date.now();
      const toPersist: StudioProject = {
        ...deepClone(project),
        checksum,
        lastSavedAt: now,
      };
      await saveProjectToDbStrict(toPersist);
      return { ok: true, savedAt: now, checksum };
    } catch (err) {
      return { ok: false, error: (err as Error).message || 'Erreur lors de l’écriture locale.' };
    }
  },

  /**
   * Crée un snapshot de version nommé (ou de sécurité automatique avant restauration).
   */
  createSnapshot(project: StudioProject, label: string, isAutoSafety = false): ProjectVersionSnapshot {
    const cloneNoSnaps = deepClone(project);
    cloneNoSnaps.snapshots = [];
    const counts = summarizeProjectCounts(cloneNoSnaps);
    const checksum = computeProjectChecksum(cloneNoSnaps);

    return {
      id: uid('snap'),
      label: label.trim() || `Version ${project.snapshots.length + 1}`,
      timestamp: Date.now(),
      summary: `${counts.pagesCount} page(s) • ${counts.nodesCount} élément(s) • ${counts.animationsCount} anim.`,
      ...counts,
      checksum,
      isAutoSafety,
      data: JSON.stringify(cloneNoSnaps),
    };
  },

  /**
   * Restaure une version en créant d'abord un point de sécurité automatique de l'état actuel
   * afin qu'aucune modification ne soit perdue irréversiblement.
   */
  restoreSnapshotSafely(
    currentProject: StudioProject,
    snapshotId: string
  ): { ok: boolean; project?: StudioProject; safetySnapshot?: ProjectVersionSnapshot; error?: string } {
    const targetSnap = currentProject.snapshots.find((s) => s.id === snapshotId);
    if (!targetSnap) return { ok: false, error: 'Version introuvable.' };

    try {
      const parsed = JSON.parse(targetSnap.data) as StudioProject;
      const integrity = projectService.validateIntegrity(parsed);
      if (!integrity.valid) {
        return { ok: false, error: `Snapshot corrompu : ${integrity.errors.join(' ')}` };
      }

      const safety = this.createSnapshot(
        currentProject,
        `Sécurité auto avant restauration (« ${targetSnap.label} »)`,
        true
      );

      const now = Date.now();
      const restored: StudioProject = {
        ...parsed,
        id: currentProject.id,
        createdAt: currentProject.createdAt,
        updatedAt: now,
        lastSavedAt: now,
        snapshots: [safety, ...currentProject.snapshots].slice(0, 30),
      };
      return { ok: true, project: restored, safetySnapshot: safety };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  },

  /**
   * Duplique une ancienne version en un projet totalement indépendant.
   */
  async duplicateSnapshotAsProject(currentProject: StudioProject, snapshotId: string): Promise<StudioProject> {
    const snap = currentProject.snapshots.find((s) => s.id === snapshotId);
    if (!snap) throw new Error('Version introuvable.');
    const parsed = JSON.parse(snap.data) as StudioProject;
    const now = Date.now();
    const fresh: StudioProject = {
      ...parsed,
      id: uid('proj'),
      name: `${currentProject.name} — ${snap.label}`,
      trashed: false,
      archived: false,
      createdAt: now,
      updatedAt: now,
      lastSavedAt: now,
      syncStatus: 'local-only',
      snapshots: [],
    };
    await saveProjectToDbStrict(fresh);
    return fresh;
  },

  /**
   * Compare deux versions (ou une version avec l'état actuel) et retourne les différences exactes.
   */
  compareSnapshots(
    snapA: ProjectVersionSnapshot | StudioProject,
    snapB: ProjectVersionSnapshot | StudioProject
  ): VersionDiffSummary {
    const parse = (x: ProjectVersionSnapshot | StudioProject): { label: string; proj: StudioProject } => {
      if ('data' in x) {
        return { label: x.label, proj: JSON.parse(x.data) as StudioProject };
      }
      return { label: 'État actuel', proj: x };
    };
    const a = parse(snapA);
    const b = parse(snapB);

    const aPages = new Map(a.proj.pages.map((p) => [p.id, p]));
    const bPages = new Map(b.proj.pages.map((p) => [p.id, p]));

    const pagesAdded: string[] = [];
    const pagesRemoved: string[] = [];
    const pagesModified: VersionDiffSummary['pagesModified'] = [];

    b.proj.pages.forEach((bp) => {
      if (!aPages.has(bp.id)) {
        pagesAdded.push(bp.name);
      } else {
        const ap = aPages.get(bp.id)!;
        const aNodes = Object.keys(ap.nodes).length;
        const bNodes = Object.keys(bp.nodes).length;
        const aAnim = Object.values(ap.nodes).reduce((s, n) => s + n.animations.length, 0) + ap.sequences.length;
        const bAnim = Object.values(bp.nodes).reduce((s, n) => s + n.animations.length, 0) + bp.sequences.length;
        if (JSON.stringify(ap) !== JSON.stringify(bp)) {
          pagesModified.push({
            name: bp.name,
            elementsDelta: bNodes - aNodes,
            animationsDelta: bAnim - aAnim,
            interactionsDelta: bp.interactions.length - ap.interactions.length,
          });
        }
      }
    });
    a.proj.pages.forEach((ap) => {
      if (!bPages.has(ap.id)) pagesRemoved.push(ap.name);
    });

    return {
      versionA: a.label,
      versionB: b.label,
      pagesAdded,
      pagesRemoved,
      pagesModified,
      componentsDelta: b.proj.components.length - a.proj.components.length,
      assetsDelta: b.proj.assets.length - a.proj.assets.length,
      collectionsDelta: b.proj.collections.length - a.proj.collections.length,
      variablesDelta: b.proj.variables.length - a.proj.variables.length,
    };
  },

  /**
   * Construit une archive complète de sauvegarde (ZIP) incluant :
   * - `project.kadra.json` (pour réimport fidèle dans le studio avec toutes pages, animations, ressources, interactions)
   * - le site web compilé prêt à ouvrir dans un navigateur
   * - tous les médias du projet
   */
  async buildFullBackupArchiveBlob(project: StudioProject): Promise<{ blob: Blob; filename: string }> {
    const zip = new JSZip();
    const cleanSlug = slugify(project.name) || 'projet-kadra';
    const root = zip.folder(cleanSlug)!;

    // 1. Sauvegarde fidèle complète du modèle Kadra
    root.file('project.kadra.json', JSON.stringify(project, null, 2));

    // 2. Fichiers web compilés
    const webFiles = generateProjectFiles(project, {
      format: 'html',
      scope: 'project',
      minify: false,
      separateCss: true,
      separateJs: true,
      useCssVariables: true,
      includeUnusedAssets: true,
      includeComments: true,
      includeReadme: true,
    });
    webFiles.forEach((f) => root.file(f.path, f.content));

    // 3. Assets binaires embarqués
    project.assets.forEach((asset) => {
      if (asset.url.startsWith('data:')) {
        const parts = asset.url.split(',');
        if (parts.length >= 2) {
          const subDir =
            asset.type === 'image' || asset.type === 'svg'
              ? 'assets/images'
              : asset.type === 'video'
                ? 'assets/videos'
                : asset.type === 'audio'
                  ? 'assets/audio'
                  : 'assets/fonts';
          if (parts[0].includes('base64')) {
            const bin = atob(parts[1]);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            root.file(`${subDir}/${slugify(asset.name)}`, bytes);
          } else {
            root.file(`${subDir}/${slugify(asset.name)}`, decodeURIComponent(parts[1]));
          }
        }
      }
    });

    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    return { blob, filename: `${cleanSlug}-sauvegarde.zip` };
  },

  async downloadFullBackupArchive(project: StudioProject): Promise<string> {
    const { blob, filename } = await this.buildFullBackupArchiveBlob(project);
    downloadBlob(blob, filename);
    return filename;
  },

  /**
   * Restaure un projet depuis un fichier JSON ou une archive ZIP de sauvegarde (`project.kadra.json`).
   */
  async parseAndRestoreBackupFile(file: File | Blob, fileName = 'backup.json'): Promise<{ ok: boolean; project?: StudioProject; error?: string }> {
    try {
      let jsonText = '';
      if (fileName.toLowerCase().endsWith('.zip')) {
        const zip = await JSZip.loadAsync(file);
        const match = Object.values(zip.files).find((zf) => !zf.dir && zf.name.endsWith('project.kadra.json'));
        if (!match) {
          return { ok: false, error: 'Archive ZIP invalide : fichier project.kadra.json introuvable.' };
        }
        jsonText = await match.async('string');
      } else {
        jsonText = await file.text();
      }

      const parsed = JSON.parse(jsonText) as StudioProject;
      const check = projectService.validateIntegrity(parsed);
      if (!check.valid) {
        return { ok: false, error: check.errors.join(' ') };
      }

      const now = Date.now();
      const restored: StudioProject = {
        ...parsed,
        id: uid('proj'), // nouvel identifiant pour éviter d'écraser silencieusement un projet existant
        trashed: false,
        trashedAt: undefined,
        updatedAt: now,
        lastSavedAt: now,
        syncStatus: 'local-only',
      };
      if (!restored.pages.some((p) => p.id === restored.activePageId)) {
        restored.activePageId = restored.pages[0].id;
      }

      await saveProjectToDbStrict(restored);
      return { ok: true, project: restored };
    } catch (err) {
      return { ok: false, error: (err as Error).message || 'Fichier de sauvegarde illisible.' };
    }
  },

  /**
   * Adaptateur optionnel de synchronisation serveur :
   * ne prétend jamais synchroniser sans backend configuré.
   */
  async syncToServer(project: StudioProject, profile: UserProfile): Promise<{ ok: boolean; status: StudioProject['syncStatus']; message: string }> {
    if (!profile.serverSyncEnabled || !profile.serverEndpoint?.trim()) {
      return {
        ok: false,
        status: 'local-only',
        message: 'Mode hors-ligne actif : aucun serveur distant configuré. Vos projets restent sauvegardés localement dans IndexedDB.',
      };
    }
    try {
      const resp = await fetch(profile.serverEndpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: project.id, checksum: project.checksum, updatedAt: project.updatedAt, project }),
      });
      if (!resp.ok) {
        return { ok: false, status: 'pending', message: `Serveur HTTP ${resp.status}` };
      }
      return { ok: true, status: 'synced', message: 'Projet synchronisé avec le serveur.' };
    } catch (err) {
      return { ok: false, status: 'pending', message: `Serveur inaccessible : ${(err as Error).message}` };
    }
  },
};
