import { createStarterProject, type CreateProjectOptions } from '../core/projectTemplates';
import {
  deleteProjectFromDb,
  loadAllProjects,
  loadProjectById,
  saveProjectToDbStrict,
} from '../core/storage';
import { deepClone, uid } from '../core/utils';
import type { MediaAsset, StudioProject } from '../types/studio';

export interface ProjectIntegrityReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ProjectStorageStats {
  totalBytes: number;
  assetsBytes: number;
  dataBytes: number;
  pagesCount: number;
  elementsCount: number;
  componentsCount: number;
  animationsCount: number;
  interactionsCount: number;
  assetsCount: number;
  unusedAssetsCount: number;
  versionsCount: number;
}

/**
 * Service central et indépendant de gestion multiprojet.
 * Chaque opération est strictement isolée par `project.id`.
 */
export const projectService = {
  async listProjects(): Promise<StudioProject[]> {
    const all = await loadAllProjects();
    return all.map((p) => ({
      ...p,
      trashed: Boolean(p.trashed),
      archived: Boolean(p.archived),
      projectType: p.projectType || 'custom',
      lastSavedAt: p.lastSavedAt || p.updatedAt,
      syncStatus: p.syncStatus || 'local-only',
    }));
  },

  async getProject(id: string): Promise<StudioProject | undefined> {
    return loadProjectById(id);
  },

  async createProject(options: CreateProjectOptions): Promise<StudioProject> {
    const project = createStarterProject(options);
    await saveProjectToDbStrict(project);
    return deepClone(project);
  },

  async cloneProject(source: StudioProject, opts?: { name?: string; folder?: string }): Promise<StudioProject> {
    const now = Date.now();
    const copy = deepClone(source);
    copy.id = uid('proj');
    copy.name = opts?.name?.trim() || `${source.name} (copie)`;
    copy.folder = opts?.folder ?? source.folder;
    copy.trashed = false;
    copy.trashedAt = undefined;
    copy.archived = false;
    copy.createdAt = now;
    copy.updatedAt = now;
    copy.lastSavedAt = now;
    copy.syncStatus = 'local-only';
    await saveProjectToDbStrict(copy);
    return copy;
  },

  async updateProjectMetadata(
    project: StudioProject,
    patch: Partial<Pick<StudioProject, 'name' | 'description' | 'folder' | 'thumbnailColor' | 'favorite' | 'archived' | 'trashed' | 'trashedAt'>>
  ): Promise<StudioProject> {
    const next: StudioProject = {
      ...deepClone(project),
      ...patch,
      updatedAt: Date.now(),
      lastSavedAt: Date.now(),
    };
    await saveProjectToDbStrict(next);
    return next;
  },

  async moveToTrash(project: StudioProject): Promise<StudioProject> {
    return this.updateProjectMetadata(project, { trashed: true, trashedAt: Date.now(), favorite: false });
  },

  async restoreFromTrash(project: StudioProject): Promise<StudioProject> {
    return this.updateProjectMetadata(project, { trashed: false, trashedAt: undefined });
  },

  async permanentlyDelete(id: string): Promise<void> {
    await deleteProjectFromDb(id);
  },

  getUsedAssetIds(project: StudioProject): Set<string> {
    const used = new Set<string>();
    project.pages.forEach((pg) => {
      Object.values(pg.nodes).forEach((n) => {
        if (n.content.assetId) used.add(n.content.assetId);
      });
    });
    project.components.forEach((cmp) => {
      Object.values(cmp.nodes).forEach((n) => {
        if (n.content.assetId) used.add(n.content.assetId);
      });
    });
    return used;
  },

  getUnusedAssets(project: StudioProject): MediaAsset[] {
    const used = this.getUsedAssetIds(project);
    return project.assets.filter((a) => !used.has(a.id));
  },

  async purgeUnusedAssets(project: StudioProject): Promise<{ project: StudioProject; removedCount: number }> {
    const used = this.getUsedAssetIds(project);
    const before = project.assets.length;
    const next = deepClone(project);
    next.assets = next.assets.filter((a) => used.has(a.id));
    next.updatedAt = Date.now();
    next.lastSavedAt = Date.now();
    await saveProjectToDbStrict(next);
    return { project: next, removedCount: before - next.assets.length };
  },

  computeStorageStats(project: StudioProject): ProjectStorageStats {
    const json = JSON.stringify(project);
    const totalBytes = typeof Blob !== 'undefined' ? new Blob([json]).size : json.length * 2;
    const assetsBytes = project.assets.reduce((acc, a) => acc + (a.size || a.url.length), 0);
    let elementsCount = 0;
    let animationsCount = 0;
    let interactionsCount = 0;
    project.pages.forEach((pg) => {
      const nodes = Object.values(pg.nodes);
      elementsCount += Math.max(0, nodes.length - 1); // hors root
      nodes.forEach((n) => {
        animationsCount += n.animations.length;
      });
      animationsCount += pg.sequences.length;
      interactionsCount += pg.interactions.length;
    });

    return {
      totalBytes,
      assetsBytes,
      dataBytes: Math.max(0, totalBytes - assetsBytes),
      pagesCount: project.pages.length,
      elementsCount,
      componentsCount: project.components.length,
      animationsCount,
      interactionsCount,
      assetsCount: project.assets.length,
      unusedAssetsCount: this.getUnusedAssets(project).length,
      versionsCount: project.snapshots.length,
    };
  },

  validateIntegrity(project: unknown): ProjectIntegrityReport {
    const errors: string[] = [];
    const warnings: string[] = [];
    if (!project || typeof project !== 'object') {
      return { valid: false, errors: ['Le document projet est vide ou corrompu.'], warnings };
    }
    const p = project as StudioProject;
    if (!p.id || typeof p.id !== 'string') errors.push('Identifiant de projet manquant.');
    if (!p.name || typeof p.name !== 'string') errors.push('Nom du projet manquant.');
    if (!Array.isArray(p.pages) || p.pages.length === 0) {
      errors.push('Le projet ne contient aucune page.');
    } else {
      p.pages.forEach((pg, i) => {
        if (!pg.id) errors.push(`Page #${i + 1} sans identifiant.`);
        if (!pg.rootNodeId || !pg.nodes || !pg.nodes[pg.rootNodeId]) {
          errors.push(`Page « ${pg.name || i + 1} » : nœud racine introuvable.`);
        }
      });
      if (!p.pages.some((pg) => pg.id === p.activePageId)) {
        warnings.push('Page active manquante, réassignation vers la première page.');
      }
    }
    if (!p.settings || !Array.isArray(p.settings.breakpoints)) {
      errors.push('Paramètres ou breakpoints du projet manquants.');
    }
    return { valid: errors.length === 0, errors, warnings };
  },
};
