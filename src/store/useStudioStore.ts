import { create } from 'zustand';
import { createNode } from '../core/elementFactory';
import { createStarterProject, type CreateProjectOptions } from '../core/projectTemplates';
import { SECTION_TEMPLATES } from '../core/sectionTemplates';
import {
  DEFAULT_USER_PROFILE,
  DEFAULT_WORKSPACE_LAYOUT,
  loadPref,
  savePref,
} from '../core/storage';
import { cloneSubtreeWithNewIds, collectSubtreeIds, deepClone, hexToRgb, isDescendant, relativeLuminance, slugify, uid } from '../core/utils';
import { backupService, computeProjectChecksum } from '../services/backupService';
import { projectService } from '../services/projectService';
import type {
  AnimationSequence,
  AnimatableProperty,
  AppView,
  CmsCollection,
  CmsItem,
  ConsoleEntry,
  CustomCodeFile,
  ElementStateId,
  ElementType,
  HistoryEntry,
  InteractionRule,
  LeftToolId,
  MediaAsset,
  NodeAnimation,
  ProjectSettings,
  ProjectType,
  ProjectVariable,
  SaveStatus,
  StudioComponent,
  StudioMode,
  StudioNode,
  StudioPage,
  StudioProject,
  StyleProperties,
  ThemeMode,
  TimelineKeyframe,
  ToastMessage,
  UserProfile,
  WorkspaceLayout,
} from '../types/studio';

export type VectorTool = 'none' | 'rect' | 'circle' | 'ellipse' | 'line' | 'arrow' | 'polygon' | 'star' | 'pen' | 'freehand';

const MAX_HISTORY = 40;
let autosaveTimer: number | null = null;

interface StudioState {
  // Init & Navigation
  initialized: boolean;
  appView: AppView;
  mode: StudioMode;
  theme: ThemeMode;
  activeLeftTool: LeftToolId | null;
  activeBreakpointId: string;
  activeStateId: ElementStateId;
  activeModal: null | 'export' | 'settings' | 'publish' | 'image-editor';
  editingAssetId: string | null;

  // Projects & Profile
  projects: StudioProject[];
  project: StudioProject | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  lastSavedAt: number | null;
  lastSavedChecksum: string | null;
  userProfile: UserProfile;
  storageQuota: { usage: number; quota: number } | null;

  // Selection & Canvas
  selectedNodeIds: string[];
  hoveredNodeId: string | null;
  zoom: number;
  pan: { x: number; y: number };
  canvasTool: 'select' | 'pan' | 'vector';
  vectorTool: VectorTool;
  editingTextNodeId: string | null;
  multiCanvasCompare: boolean;
  clipboardNodes: { rootId: string; nodes: Record<string, StudioNode> } | null;
  clipboardStyles: Partial<StyleProperties> | null;

  // History
  history: HistoryEntry[];
  historyIndex: number;

  // Timeline
  activeSequenceId: string | null;
  timelineTimeMs: number;
  timelinePlaying: boolean;
  timelineLoop: boolean;
  timelineZoom: number; // px par seconde
  timelineSpeed: number;
  previewAnimNonce: number;

  // Workspace & Logs
  layout: WorkspaceLayout;
  consoleEntries: ConsoleEntry[];
  toasts: ToastMessage[];
  contextMenu: { x: number; y: number; nodeId: string | null } | null;

  // Actions init & UI
  init: () => Promise<void>;
  setAppView: (view: AppView) => void;
  setMode: (mode: StudioMode) => void;
  toggleTheme: () => void;
  setActiveLeftTool: (tool: LeftToolId | null) => void;
  setActiveBreakpoint: (bpId: string) => void;
  setActiveState: (stateId: ElementStateId) => void;
  setActiveModal: (modal: StudioState['activeModal'], assetId?: string | null) => void;
  updateLayout: (patch: Partial<WorkspaceLayout>) => void;
  resetLayout: () => void;
  saveNamedLayout: () => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  setCanvasTool: (tool: 'select' | 'pan' | 'vector') => void;
  setVectorTool: (vt: VectorTool) => void;
  setMultiCanvasCompare: (v: boolean) => void;
  setEditingTextNodeId: (id: string | null) => void;
  setContextMenu: (cm: StudioState['contextMenu']) => void;
  addLog: (level: ConsoleEntry['level'], source: string, message: string) => void;
  clearLogs: () => void;
  pushToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;

  // Project CRUD & Versions
  createProject: (templateOrOpts: ProjectType | 'blank' | CreateProjectOptions, name?: string) => Promise<void>;
  openProject: (id: string) => Promise<void>;
  returnToHub: () => Promise<void>;
  updateUserProfile: (patch: Partial<UserProfile>) => void;
  refreshStorageQuota: () => Promise<void>;
  renameProject: (id: string, name: string) => void;
  updateProjectMetadata: (id: string, patch: Partial<Pick<StudioProject, 'name' | 'description' | 'folder' | 'thumbnailColor'>>) => Promise<void>;
  duplicateProject: (id: string, opts?: { name?: string; folder?: string }) => Promise<StudioProject | null>;
  trashProject: (id: string) => Promise<void>;
  restoreTrashedProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  toggleFavoriteProject: (id: string) => Promise<void>;
  toggleArchiveProject: (id: string) => Promise<void>;
  purgeUnusedAssetsInProject: (id: string) => Promise<number>;
  importProjectJson: (rawJson: string) => Promise<boolean>;
  importBackupFile: (file: File | Blob, fileName: string) => Promise<boolean>;
  createSnapshot: (label: string) => void;
  createSnapshotForProject: (projectId: string, label: string) => Promise<void>;
  restoreSnapshot: (snapshotId: string) => void;
  restoreSnapshotForProject: (projectId: string, snapshotId: string) => Promise<boolean>;
  duplicateSnapshotAsProject: (projectId: string, snapshotId: string) => Promise<StudioProject | null>;
  syncProjectNow: (projectId: string) => Promise<void>;
  forceSave: () => Promise<boolean>;
  flushPendingSave: () => Promise<boolean>;

  // History
  undo: () => void;
  redo: () => void;
  jumpToHistory: (index: number) => void;

  // Pages
  setActivePage: (pageId: string) => void;
  addPage: (name: string, opts?: { folder?: string; is404?: boolean; isDynamic?: boolean; dynamicCollectionId?: string }) => void;
  duplicatePage: (pageId: string) => void;
  deletePage: (pageId: string) => void;
  updatePage: (pageId: string, patch: Partial<StudioPage>) => void;
  setHomePage: (pageId: string) => void;
  reorderPages: (fromIdx: number, toIdx: number) => void;

  // Nodes / Elements
  selectNodes: (ids: string[], append?: boolean) => void;
  setHoveredNode: (id: string | null) => void;
  addElement: (type: ElementType, parentId?: string | null, overrides?: Partial<StudioNode>) => string | null;
  insertSectionTemplate: (templateId: string) => void;
  updateNode: (nodeId: string, patch: Partial<StudioNode>, label?: string, skipHistory?: boolean) => void;
  updateNodeStyles: (nodeId: string, stylePatch: Partial<StyleProperties>, target?: 'auto' | 'base' | 'state', skipHistory?: boolean) => void;
  resetResponsiveOverride: (nodeId: string, prop: string) => void;
  toggleNodeHiddenAtBreakpoint: (nodeId: string) => void;
  updateNodeContent: (nodeId: string, contentPatch: Partial<StudioNode['content']>, skipHistory?: boolean) => void;
  updateNodeAccessibility: (nodeId: string, patch: Partial<StudioNode['accessibility']>) => void;
  deleteNodes: (ids: string[]) => void;
  duplicateNodes: (ids: string[]) => void;
  copyNodes: (ids: string[]) => void;
  pasteNodes: (targetParentId?: string | null) => void;
  copyStyles: (nodeId: string) => void;
  pasteStyles: (targetIds: string[]) => void;
  groupNodes: (ids: string[]) => void;
  ungroupNode: (groupId: string) => void;
  reparentNode: (nodeId: string, newParentId: string, index?: number) => void;
  reorderNodeZ: (nodeId: string, dir: 'front' | 'back' | 'forward' | 'backward') => void;
  alignSelected: (mode: 'left' | 'center-x' | 'right' | 'top' | 'center-y' | 'bottom' | 'distribute-x' | 'distribute-y') => void;
  replaceActivePageNodes: (nodes: Record<string, StudioNode>, label: string) => void;

  // Animations & Timeline
  triggerPreviewAnimations: () => void;
  addNodeAnimation: (nodeId: string, anim: NodeAnimation) => void;
  updateNodeAnimation: (nodeId: string, animId: string, patch: Partial<NodeAnimation>) => void;
  removeNodeAnimation: (nodeId: string, animId: string) => void;
  setActiveSequence: (id: string | null) => void;
  addSequence: (name: string, scope?: 'global' | 'section') => void;
  deleteSequence: (id: string) => void;
  updateSequence: (id: string, patch: Partial<AnimationSequence>) => void;
  addTimelineTrack: (seqId: string, nodeId: string, property: AnimatableProperty) => void;
  deleteTimelineTrack: (seqId: string, trackId: string) => void;
  toggleTrackFlag: (seqId: string, trackId: string, flag: 'locked' | 'hidden' | 'muted') => void;
  addKeyframe: (seqId: string, trackId: string, time: number, value: string | number, easing?: string) => void;
  updateKeyframe: (seqId: string, trackId: string, kfId: string, patch: Partial<TimelineKeyframe>, skipHistory?: boolean) => void;
  deleteKeyframe: (seqId: string, trackId: string, kfId: string) => void;
  addTimelineMarker: (seqId: string, time: number, label: string) => void;
  setTimelineTime: (ms: number) => void;
  setTimelinePlaying: (playing: boolean) => void;
  setTimelineZoom: (z: number) => void;
  setTimelineSpeed: (s: number) => void;
  setTimelineLoop: (l: boolean) => void;

  // Interactions & Variables
  addInteractionRule: (rule: InteractionRule) => void;
  updateInteractionRule: (id: string, patch: Partial<InteractionRule>) => void;
  deleteInteractionRule: (id: string) => void;
  addVariable: (variable: ProjectVariable) => void;
  updateVariable: (id: string, patch: Partial<ProjectVariable>) => void;
  deleteVariable: (id: string) => void;

  // Components
  createComponentFromNode: (nodeId: string, name: string, scope?: 'global' | 'local') => void;
  instantiateComponent: (componentId: string) => void;
  deleteComponent: (id: string) => void;
  saveComponentVersion: (componentId: string, label: string) => void;
  restoreComponentVersion: (componentId: string, versionId: string) => void;
  addComponentVariant: (componentId: string, name: string) => void;
  importComponentJson: (json: string) => void;

  // Media
  addAsset: (asset: MediaAsset) => void;
  updateAsset: (id: string, patch: Partial<MediaAsset>) => void;
  deleteAsset: (id: string) => void;
  replaceAssetEverywhere: (oldId: string, newAsset: MediaAsset) => void;

  // CMS
  addCollection: (name: string) => void;
  deleteCollection: (id: string) => void;
  addCollectionField: (colId: string, name: string, type: CmsCollection['fields'][number]['type']) => void;
  addCollectionItem: (colId: string, values: CmsItem['values']) => void;
  updateCollectionItem: (colId: string, itemId: string, patch: Partial<CmsItem>) => void;
  deleteCollectionItem: (colId: string, itemId: string) => void;

  // Custom Code & Settings
  updateSettings: (patch: Partial<ProjectSettings>) => void;
  upsertCustomFile: (file: CustomCodeFile) => void;
  deleteCustomFile: (id: string) => void;
}

function getActivePage(project: StudioProject | null): StudioPage | null {
  if (!project) return null;
  return project.pages.find((p) => p.id === project.activePageId) || project.pages[0] || null;
}

function makeHistoryEntry(project: StudioProject, label: string): HistoryEntry {
  return {
    id: uid('h'),
    label,
    timestamp: Date.now(),
    pages: deepClone(project.pages),
    activePageId: project.activePageId,
    components: deepClone(project.components),
    collections: deepClone(project.collections),
    variables: deepClone(project.variables),
    settings: deepClone(project.settings),
  };
}

export const useStudioStore = create<StudioState>((set, get) => {
  const persistConfirmed = async (project: StudioProject, force = false): Promise<boolean> => {
    const prevChecksum = force ? undefined : get().lastSavedChecksum || undefined;
    set({ saveStatus: 'saving', saveError: null });
    const res = await backupService.saveProjectConfirmed(project, { force, previousChecksum: prevChecksum });
    if (!res.ok) {
      set({ saveStatus: 'error', saveError: res.error || 'Échec sauvegarde' });
      return false;
    }
    const savedAt = res.savedAt || Date.now();
    const checksum = res.checksum || computeProjectChecksum(project);
    set((s) => {
      const updatedProj = s.project?.id === project.id ? { ...s.project, lastSavedAt: savedAt, checksum } : s.project;
      const inList = s.projects.some((p) => p.id === project.id);
      const persistedCopy: StudioProject = { ...deepClone(project), lastSavedAt: savedAt, checksum };
      return {
        project: updatedProj,
        saveStatus: 'saved',
        saveError: null,
        lastSavedAt: savedAt,
        lastSavedChecksum: checksum,
        projects: inList
          ? s.projects.map((p) => (p.id === project.id ? persistedCopy : p))
          : [persistedCopy, ...s.projects],
      };
    });
    return true;
  };

  const scheduleSave = (project: StudioProject) => {
    const nextChecksum = computeProjectChecksum(project);
    if (nextChecksum === get().lastSavedChecksum && get().saveStatus === 'saved') {
      return;
    }
    set({ saveStatus: 'dirty', saveError: null });
    if (autosaveTimer) window.clearTimeout(autosaveTimer);
    const delay = get().userProfile.autoSaveDelayMs || 900;
    autosaveTimer = window.setTimeout(() => {
      autosaveTimer = null;
      const latest = get().project;
      if (latest && latest.id === project.id) {
        void persistConfirmed(latest);
      }
    }, delay);
  };

  const commitProject = (updater: (draft: StudioProject) => void, label: string, skipHistory = false) => {
    const current = get().project;
    if (!current) return;
    const next = deepClone(current);
    updater(next);
    next.updatedAt = Date.now();

    if (skipHistory) {
      set({ project: next });
      scheduleSave(next);
      return;
    }

    const entry = makeHistoryEntry(next, label);
    const baseHist = get().history.slice(0, get().historyIndex + 1);
    const newHist = [...baseHist, entry].slice(-MAX_HISTORY);
    set({
      project: next,
      history: newHist,
      historyIndex: newHist.length - 1,
    });
    scheduleSave(next);
  };

  return {
    initialized: false,
    appView: 'hub',
    mode: 'design',
    theme: 'dark',
    activeLeftTool: 'add',
    activeBreakpointId: 'desktop-lg',
    activeStateId: 'normal',
    activeModal: null,
    editingAssetId: null,

    projects: [],
    project: null,
    saveStatus: 'saved',
    saveError: null,
    lastSavedAt: null,
    lastSavedChecksum: null,
    userProfile: DEFAULT_USER_PROFILE,
    storageQuota: null,

    selectedNodeIds: [],
    hoveredNodeId: null,
    zoom: 0.78,
    pan: { x: 0, y: 0 },
    canvasTool: 'select',
    vectorTool: 'none',
    editingTextNodeId: null,
    multiCanvasCompare: false,
    clipboardNodes: null,
    clipboardStyles: null,

    history: [],
    historyIndex: -1,

    activeSequenceId: null,
    timelineTimeMs: 0,
    timelinePlaying: false,
    timelineLoop: true,
    timelineZoom: 260,
    timelineSpeed: 1,
    previewAnimNonce: 0,

    layout: DEFAULT_WORKSPACE_LAYOUT,
    consoleEntries: [
      { id: uid('log'), level: 'info', source: 'Kadra Studio', message: 'Studio initialisé — moteur déterministe prêt (aucune IA requise).', timestamp: Date.now() },
    ],
    toasts: [],
    contextMenu: null,

    init: async () => {
      if (get().initialized) return;
      const savedTheme = (await loadPref<ThemeMode>('theme')) || 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', savedTheme);
      }
      const savedLayout = (await loadPref<WorkspaceLayout>('layout')) || DEFAULT_WORKSPACE_LAYOUT;
      const savedProfile = (await loadPref<UserProfile>('user_profile')) || DEFAULT_USER_PROFILE;
      let projects = await projectService.listProjects();

      if (projects.length === 0) {
        const demo = await projectService.createProject({ template: 'demo' });
        projects = [demo];
      }

      set({
        initialized: true,
        theme: savedTheme,
        layout: { ...DEFAULT_WORKSPACE_LAYOUT, ...savedLayout },
        userProfile: { ...DEFAULT_USER_PROFILE, ...savedProfile },
        projects,
        project: null,
        appView: 'hub', // Ouvre toujours d'abord l'Espace Projets indépendant
        history: [],
        historyIndex: -1,
      });
      void get().refreshStorageQuota();
    },

    setAppView: (appView) => set({ appView, timelinePlaying: false }),
    setMode: (mode) => {
      set((s) => ({
        mode,
        timelinePlaying: false,
        layout: mode === 'animation' ? { ...s.layout, timelineVisible: true } : s.layout,
      }));
    },
    toggleTheme: () => {
      const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', next);
      }
      void savePref('theme', next);
      set({ theme: next });
    },
    setActiveLeftTool: (tool) =>
      set((s) => ({
        activeLeftTool: s.activeLeftTool === tool ? null : tool,
        layout: tool ? { ...s.layout, leftVisible: true } : s.layout,
      })),
    setActiveBreakpoint: (activeBreakpointId) => set({ activeBreakpointId }),
    setActiveState: (activeStateId) => set({ activeStateId }),
    setActiveModal: (activeModal, assetId = null) => set({ activeModal, editingAssetId: assetId }),
    updateLayout: (patch) => {
      const next = { ...get().layout, ...patch };
      set({ layout: next });
      void savePref('layout', next);
    },
    resetLayout: () => {
      set({ layout: DEFAULT_WORKSPACE_LAYOUT });
      void savePref('layout', DEFAULT_WORKSPACE_LAYOUT);
      get().pushToast('info', 'Disposition réinitialisée');
    },
    saveNamedLayout: () => {
      void savePref('layout', get().layout);
      get().pushToast('success', 'Disposition enregistrée');
    },
    setZoom: (zoom) => set({ zoom: Math.max(0.2, Math.min(2.5, Number(zoom.toFixed(2)))) }),
    setPan: (pan) => set({ pan }),
    setCanvasTool: (canvasTool) => set({ canvasTool }),
    setVectorTool: (vectorTool) => set({ vectorTool, canvasTool: vectorTool === 'none' ? 'select' : 'vector' }),
    setMultiCanvasCompare: (multiCanvasCompare) => set({ multiCanvasCompare }),
    setEditingTextNodeId: (editingTextNodeId) => set({ editingTextNodeId }),
    setContextMenu: (contextMenu) => set({ contextMenu }),
    addLog: (level, source, message) =>
      set((s) => ({
        consoleEntries: [...s.consoleEntries.slice(-199), { id: uid('log'), level, source, message, timestamp: Date.now() }],
      })),
    clearLogs: () => set({ consoleEntries: [] }),
    pushToast: (type, title, description) => {
      const id = uid('toast');
      set((s) => ({ toasts: [...s.toasts.slice(-4), { id, type, title, description }] }));
      window.setTimeout(() => get().dismissToast(id), 3400);
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    // === PROJETS & SAUVEGARDE ===
    updateUserProfile: (patch) => {
      const next = { ...get().userProfile, ...patch };
      set({ userProfile: next });
      void savePref('user_profile', next);
    },
    refreshStorageQuota: async () => {
      if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
        try {
          const est = await navigator.storage.estimate();
          set({ storageQuota: { usage: est.usage || 0, quota: est.quota || 0 } });
        } catch {
          // ignore
        }
      }
    },
    createProject: async (templateOrOpts, name) => {
      const opts: CreateProjectOptions =
        typeof templateOrOpts === 'string'
          ? { template: templateOrOpts === 'blank' ? 'blank-project' : templateOrOpts, name }
          : templateOrOpts;
      let proj: StudioProject;
      let persisted = true;
      try {
        proj = await projectService.createProject(opts);
      } catch (err) {
        console.warn('Persistance locale indisponible lors de la création, mode mémoire actif:', err);
        proj = createStarterProject(opts);
        persisted = false;
      }
      const checksum = computeProjectChecksum(proj);
      const pg = getActivePage(proj);
      set((s) => ({
        projects: [proj, ...s.projects],
        project: deepClone(proj),
        appView: 'studio',
        mode: 'design',
        activeBreakpointId: proj.settings.breakpoints.find((b) => b.isBase)?.id || proj.settings.breakpoints[0]?.id || 'desktop-lg',
        activeStateId: 'normal',
        activeLeftTool: 'add',
        layout: { ...s.layout, leftVisible: true },
        selectedNodeIds: [],
        hoveredNodeId: null,
        editingTextNodeId: null,
        contextMenu: null,
        canvasTool: 'select',
        vectorTool: 'none',
        multiCanvasCompare: false,
        pan: { x: 0, y: 0 },
        history: [makeHistoryEntry(proj, 'Création du projet')],
        historyIndex: 0,
        activeSequenceId: pg?.sequences[0]?.id || null,
        timelineTimeMs: 0,
        timelinePlaying: false,
        saveStatus: persisted ? 'saved' : 'dirty',
        saveError: persisted ? null : 'Stockage local indisponible (mode mémoire)',
        lastSavedAt: proj.lastSavedAt || Date.now(),
        lastSavedChecksum: persisted ? checksum : null,
      }));
      void get().refreshStorageQuota();
      if (persisted) {
        get().pushToast('success', `Projet « ${proj.name} » créé`);
      } else {
        get().pushToast('warning', `Projet « ${proj.name} » ouvert en mémoire`, 'Le stockage local du navigateur est indisponible.');
      }
    },
    openProject: async (id) => {
      await get().flushPendingSave();
      let fromDb: StudioProject | undefined;
      try {
        fromDb = await projectService.getProject(id);
      } catch {
        fromDb = undefined;
      }
      const found = fromDb || get().projects.find((p) => p.id === id);
      if (!found) {
        get().pushToast('error', 'Projet introuvable');
        return;
      }
      const integrity = projectService.validateIntegrity(found);
      if (!integrity.valid) {
        get().pushToast('error', 'Projet corrompu', integrity.errors.join(' '));
        return;
      }
      const isolated = deepClone(found);
      const pg = getActivePage(isolated);
      const checksum = computeProjectChecksum(isolated);
      set({
        project: isolated,
        appView: 'studio',
        mode: 'design',
        activeBreakpointId: isolated.settings.breakpoints.find((b) => b.isBase)?.id || isolated.settings.breakpoints[0]?.id || 'desktop-lg',
        activeStateId: 'normal',
        selectedNodeIds: [],
        hoveredNodeId: null,
        editingTextNodeId: null,
        contextMenu: null,
        canvasTool: 'select',
        vectorTool: 'none',
        multiCanvasCompare: false,
        pan: { x: 0, y: 0 },
        history: [makeHistoryEntry(isolated, 'Ouverture du projet')],
        historyIndex: 0,
        activeSequenceId: pg?.sequences[0]?.id || null,
        timelineTimeMs: 0,
        timelinePlaying: false,
        saveStatus: 'saved',
        saveError: null,
        lastSavedAt: isolated.lastSavedAt || isolated.updatedAt,
        lastSavedChecksum: checksum,
      });
    },
    returnToHub: async () => {
      const ok = await get().flushPendingSave();
      if (!ok) {
        get().pushToast('warning', 'Attention : une sauvegarde locale a rencontré un problème');
      }
      const freshList = await projectService.listProjects();
      set({
        projects: freshList,
        appView: 'hub',
        timelinePlaying: false,
        editingTextNodeId: null,
        contextMenu: null,
      });
      void get().refreshStorageQuota();
    },
    renameProject: (id, name) => {
      const clean = name.trim() || 'Projet sans titre';
      if (get().project?.id === id) {
        commitProject((d) => { d.name = clean; }, 'Renommer projet', true);
      } else {
        const target = get().projects.find((p) => p.id === id);
        if (target) {
          void projectService.updateProjectMetadata(target, { name: clean }).then((updated) => {
            set((s) => ({ projects: s.projects.map((p) => (p.id === id ? updated : p)) }));
          });
        }
      }
    },
    updateProjectMetadata: async (id, patch) => {
      if (get().project?.id === id) {
        commitProject((d) => { Object.assign(d, patch); }, 'Modifier infos projet', true);
        await get().flushPendingSave();
        return;
      }
      const target = get().projects.find((p) => p.id === id);
      if (!target) return;
      const updated = await projectService.updateProjectMetadata(target, patch);
      set((s) => ({ projects: s.projects.map((p) => (p.id === id ? updated : p)) }));
      get().pushToast('success', 'Informations du projet mises à jour');
    },
    duplicateProject: async (id, opts) => {
      const orig = get().project?.id === id ? get().project! : get().projects.find((p) => p.id === id);
      if (!orig) return null;
      const copy = await projectService.cloneProject(orig, opts);
      set((s) => ({ projects: [copy, ...s.projects] }));
      void get().refreshStorageQuota();
      get().pushToast('success', `Projet dupliqué : ${copy.name}`);
      return copy;
    },
    trashProject: async (id) => {
      const target = get().projects.find((p) => p.id === id);
      if (!target) return;
      const updated = await projectService.moveToTrash(target);
      set((s) => ({
        projects: s.projects.map((p) => (p.id === id ? updated : p)),
        project: s.project?.id === id ? null : s.project,
        appView: s.project?.id === id ? 'hub' : s.appView,
      }));
      get().pushToast('info', 'Projet déplacé dans la corbeille');
    },
    restoreTrashedProject: async (id) => {
      const target = get().projects.find((p) => p.id === id);
      if (!target) return;
      const updated = await projectService.restoreFromTrash(target);
      set((s) => ({ projects: s.projects.map((p) => (p.id === id ? updated : p)) }));
      get().pushToast('success', `Projet « ${updated.name} » restauré`);
    },
    deleteProject: async (id) => {
      await projectService.permanentlyDelete(id);
      set((s) => {
        const remaining = s.projects.filter((p) => p.id !== id);
        const needSwitch = s.project?.id === id;
        return {
          projects: remaining,
          project: needSwitch ? null : s.project,
          appView: needSwitch ? 'hub' : s.appView,
        };
      });
      void get().refreshStorageQuota();
      get().pushToast('info', 'Projet supprimé définitivement');
    },
    toggleFavoriteProject: async (id) => {
      const target = get().projects.find((p) => p.id === id);
      if (!target) return;
      const updated = await projectService.updateProjectMetadata(target, { favorite: !target.favorite });
      set((s) => ({ projects: s.projects.map((p) => (p.id === id ? updated : p)) }));
    },
    toggleArchiveProject: async (id) => {
      const target = get().projects.find((p) => p.id === id);
      if (!target) return;
      const updated = await projectService.updateProjectMetadata(target, { archived: !target.archived });
      set((s) => ({ projects: s.projects.map((p) => (p.id === id ? updated : p)) }));
      get().pushToast('info', updated.archived ? 'Projet archivé' : 'Projet désarchivé');
    },
    purgeUnusedAssetsInProject: async (id) => {
      const target = get().project?.id === id ? get().project! : get().projects.find((p) => p.id === id);
      if (!target) return 0;
      const { project: cleaned, removedCount } = await projectService.purgeUnusedAssets(target);
      set((s) => ({
        projects: s.projects.map((p) => (p.id === id ? cleaned : p)),
        project: s.project?.id === id ? deepClone(cleaned) : s.project,
      }));
      void get().refreshStorageQuota();
      get().pushToast('success', `${removedCount} ressource(s) inutilisée(s) nettoyée(s)`);
      return removedCount;
    },
    importProjectJson: async (rawJson) => {
      const blob = new Blob([rawJson], { type: 'application/json' });
      return get().importBackupFile(blob, 'import.kadra.json');
    },
    importBackupFile: async (file, fileName) => {
      const res = await backupService.parseAndRestoreBackupFile(file, fileName);
      if (!res.ok || !res.project) {
        get().pushToast('error', 'Import échoué', res.error);
        return false;
      }
      const restored = res.project;
      const pg = getActivePage(restored);
      const checksum = computeProjectChecksum(restored);
      set((s) => ({
        projects: [restored, ...s.projects],
        project: deepClone(restored),
        appView: 'studio',
        mode: 'design',
        selectedNodeIds: [],
        history: [makeHistoryEntry(restored, 'Import de sauvegarde')],
        historyIndex: 0,
        activeSequenceId: pg?.sequences[0]?.id || null,
        saveStatus: 'saved',
        lastSavedAt: restored.lastSavedAt || Date.now(),
        lastSavedChecksum: checksum,
      }));
      void get().refreshStorageQuota();
      get().pushToast('success', `Sauvegarde « ${restored.name} » restaurée`);
      return true;
    },
    createSnapshot: (label) => {
      const cur = get().project;
      if (!cur) return;
      const snap = backupService.createSnapshot(cur, label, false);
      commitProject((d) => {
        d.snapshots.unshift(snap);
        d.snapshots = d.snapshots.slice(0, 30);
      }, `Version : ${snap.label}`, true);
      void get().flushPendingSave();
      get().pushToast('success', 'Version enregistrée', snap.label);
    },
    createSnapshotForProject: async (projectId, label) => {
      if (get().project?.id === projectId) {
        get().createSnapshot(label);
        return;
      }
      const target = get().projects.find((p) => p.id === projectId);
      if (!target) return;
      const snap = backupService.createSnapshot(target, label, false);
      const next = deepClone(target);
      next.snapshots.unshift(snap);
      next.snapshots = next.snapshots.slice(0, 30);
      const res = await backupService.saveProjectConfirmed(next, { force: true });
      if (res.ok) {
        set((s) => ({ projects: s.projects.map((p) => (p.id === projectId ? next : p)) }));
        get().pushToast('success', 'Version créée', snap.label);
      }
    },
    restoreSnapshot: (snapshotId) => {
      const cur = get().project;
      if (!cur) return;
      const res = backupService.restoreSnapshotSafely(cur, snapshotId);
      if (!res.ok || !res.project) {
        get().pushToast('error', 'Restauration impossible', res.error);
        return;
      }
      const restored = res.project;
      set({
        project: restored,
        selectedNodeIds: [],
        history: [makeHistoryEntry(restored, `Restauration de version`)],
        historyIndex: 0,
      });
      void persistConfirmed(restored, true);
      get().pushToast('success', 'Version restaurée', 'Un point de sécurité de l’état précédent a été conservé.');
    },
    restoreSnapshotForProject: async (projectId, snapshotId) => {
      if (get().project?.id === projectId) {
        get().restoreSnapshot(snapshotId);
        return true;
      }
      const target = get().projects.find((p) => p.id === projectId);
      if (!target) return false;
      const res = backupService.restoreSnapshotSafely(target, snapshotId);
      if (!res.ok || !res.project) {
        get().pushToast('error', 'Restauration impossible', res.error);
        return false;
      }
      await persistConfirmed(res.project, true);
      get().pushToast('success', 'Version restaurée (sauvegarde de sécurité créée)');
      return true;
    },
    duplicateSnapshotAsProject: async (projectId, snapshotId) => {
      const target = get().project?.id === projectId ? get().project! : get().projects.find((p) => p.id === projectId);
      if (!target) return null;
      const fresh = await backupService.duplicateSnapshotAsProject(target, snapshotId);
      set((s) => ({ projects: [fresh, ...s.projects] }));
      get().pushToast('success', `Nouveau projet créé depuis la version : ${fresh.name}`);
      return fresh;
    },
    syncProjectNow: async (projectId) => {
      const target = get().project?.id === projectId ? get().project! : get().projects.find((p) => p.id === projectId);
      if (!target) return;
      const res = await backupService.syncToServer(target, get().userProfile);
      const updated = { ...target, syncStatus: res.status };
      set((s) => ({
        projects: s.projects.map((p) => (p.id === projectId ? updated : p)),
        project: s.project?.id === projectId ? updated : s.project,
      }));
      get().pushToast(res.ok ? 'success' : 'info', res.ok ? 'Synchronisé' : 'Synchronisation locale', res.message);
    },
    forceSave: async () => {
      if (autosaveTimer) {
        window.clearTimeout(autosaveTimer);
        autosaveTimer = null;
      }
      const p = get().project;
      if (!p) return true;
      const ok = await persistConfirmed(p, true);
      if (ok) get().pushToast('success', 'Projet sauvegardé avec confirmation');
      else get().pushToast('error', 'Échec de sauvegarde', get().saveError || undefined);
      return ok;
    },
    flushPendingSave: async () => {
      if (autosaveTimer) {
        window.clearTimeout(autosaveTimer);
        autosaveTimer = null;
      }
      const p = get().project;
      if (!p) return true;
      if (get().saveStatus === 'dirty' || get().saveStatus === 'error') {
        return persistConfirmed(p, true);
      }
      return true;
    },

    // === HISTORIQUE ===
    undo: () => {
      const { historyIndex, history, project } = get();
      if (!project || historyIndex <= 0) return;
      const target = history[historyIndex - 1];
      const next: StudioProject = {
        ...project,
        pages: deepClone(target.pages),
        activePageId: target.activePageId,
        components: deepClone(target.components),
        collections: deepClone(target.collections),
        variables: deepClone(target.variables),
        settings: deepClone(target.settings),
        updatedAt: Date.now(),
      };
      set({ project: next, historyIndex: historyIndex - 1 });
      scheduleSave(next);
    },
    redo: () => {
      const { historyIndex, history, project } = get();
      if (!project || historyIndex >= history.length - 1) return;
      const target = history[historyIndex + 1];
      const next: StudioProject = {
        ...project,
        pages: deepClone(target.pages),
        activePageId: target.activePageId,
        components: deepClone(target.components),
        collections: deepClone(target.collections),
        variables: deepClone(target.variables),
        settings: deepClone(target.settings),
        updatedAt: Date.now(),
      };
      set({ project: next, historyIndex: historyIndex + 1 });
      scheduleSave(next);
    },
    jumpToHistory: (index) => {
      const { history, project } = get();
      const target = history[index];
      if (!project || !target) return;
      const next: StudioProject = {
        ...project,
        pages: deepClone(target.pages),
        activePageId: target.activePageId,
        components: deepClone(target.components),
        collections: deepClone(target.collections),
        variables: deepClone(target.variables),
        settings: deepClone(target.settings),
        updatedAt: Date.now(),
      };
      set({ project: next, historyIndex: index });
      scheduleSave(next);
    },

    // === PAGES ===
    setActivePage: (pageId) => {
      const cur = get().project;
      if (!cur) return;
      const pg = cur.pages.find((p) => p.id === pageId);
      if (!pg) return;
      commitProject((d) => { d.activePageId = pageId; }, `Page : ${pg.name}`, true);
      set({ selectedNodeIds: [], activeSequenceId: pg.sequences[0]?.id || null, timelineTimeMs: 0, timelinePlaying: false });
    },
    addPage: (name, opts) => {
      commitProject((d) => {
        const isLight =
          d.settings.themeMode === 'light' ||
          (() => {
            const rgb = hexToRgb(d.initialCanvas?.backgroundColor || '');
            return rgb ? relativeLuminance(rgb) > 0.55 : false;
          })();
        const root = createNode('main', null, {
          id: uid('root'),
          name: 'Page (Body)',
          styles: {
            width: '100%',
            minHeight: '100vh',
            backgroundColor: isLight ? d.initialCanvas?.backgroundColor || '#ffffff' : '#090b12',
            color: isLight ? '#0f172a' : '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            paddingTop: '0px',
            paddingBottom: '0px',
            paddingLeft: '0px',
            paddingRight: '0px',
            borderWidth: '0px',
            borderRadius: '0px',
            position: 'relative',
          },
        });
        const pg: StudioPage = {
          id: uid('pg'),
          name: name.trim() || 'Nouvelle page',
          folder: opts?.folder || '/',
          isHome: false,
          is404: opts?.is404,
          isDynamic: opts?.isDynamic,
          dynamicCollectionId: opts?.dynamicCollectionId,
          transition: 'fade',
          rootNodeId: root.id,
          nodes: { [root.id]: root },
          sequences: [],
          interactions: [],
          seo: {
            title: `${name} — ${d.settings.siteTitle}`,
            description: d.settings.siteDescription,
            slug: opts?.is404 ? '404' : slugify(name),
          },
          order: d.pages.length,
        };
        d.pages.push(pg);
        d.activePageId = pg.id;
      }, `Nouvelle page : ${name}`);
      set({ selectedNodeIds: [] });
      get().pushToast('success', `Page « ${name} » ajoutée`);
    },
    duplicatePage: (pageId) => {
      commitProject((d) => {
        const orig = d.pages.find((p) => p.id === pageId);
        if (!orig) return;
        const copy = deepClone(orig);
        copy.id = uid('pg');
        copy.name = `${orig.name} (copie)`;
        copy.isHome = false;
        copy.seo.slug = `${orig.seo.slug}-copie`;
        copy.order = d.pages.length;
        d.pages.push(copy);
        d.activePageId = copy.id;
      }, 'Dupliquer page');
    },
    deletePage: (pageId) => {
      const cur = get().project;
      if (!cur || cur.pages.length <= 1) {
        get().pushToast('warning', 'Impossible de supprimer la dernière page');
        return;
      }
      commitProject((d) => {
        d.pages = d.pages.filter((p) => p.id !== pageId);
        if (!d.pages.some((p) => p.isHome)) d.pages[0].isHome = true;
        if (d.activePageId === pageId) d.activePageId = d.pages[0].id;
      }, 'Supprimer page');
      set({ selectedNodeIds: [] });
    },
    updatePage: (pageId, patch) => {
      commitProject((d) => {
        const pg = d.pages.find((p) => p.id === pageId);
        if (!pg) return;
        Object.assign(pg, patch);
        if (patch.seo) pg.seo = { ...pg.seo, ...patch.seo };
      }, 'Modifier page');
    },
    setHomePage: (pageId) => {
      commitProject((d) => {
        d.pages.forEach((p) => { p.isHome = p.id === pageId; });
      }, 'Définir page d’accueil');
    },
    reorderPages: (fromIdx, toIdx) => {
      commitProject((d) => {
        const [moved] = d.pages.splice(fromIdx, 1);
        d.pages.splice(toIdx, 0, moved);
        d.pages.forEach((p, i) => { p.order = i; });
      }, 'Réorganiser pages');
    },

    // === NŒUDS / ÉLÉMENTS ===
    selectNodes: (ids, append = false) => {
      if (!append) {
        set({ selectedNodeIds: [...new Set(ids)] });
        return;
      }
      set((s) => {
        const next = new Set(s.selectedNodeIds);
        ids.forEach((id) => {
          if (next.has(id)) next.delete(id);
          else next.add(id);
        });
        return { selectedNodeIds: [...next] };
      });
    },
    setHoveredNode: (hoveredNodeId) => set({ hoveredNodeId }),
    addElement: (type, parentId, overrides) => {
      const cur = get().project;
      const pg = getActivePage(cur);
      if (!cur || !pg) return null;

      let targetParentId = parentId ?? get().selectedNodeIds[0] ?? pg.rootNodeId;
      const candidate = pg.nodes[targetParentId];
      const isContainerType = (t: ElementType) =>
        ['main', 'section', 'container', 'div', 'header', 'footer', 'nav', 'article', 'aside', 'figure', 'group', 'grid', 'flex', 'columns', 'row', 'stack', 'wrapper', 'form'].includes(t);
      if (!candidate || !isContainerType(candidate.type)) {
        targetParentId = candidate?.parentId || pg.rootNodeId;
      }

      const node = createNode(type, targetParentId, overrides);

      // Adapte automatiquement les couleurs par défaut sur une page claire/blanche
      // afin qu'un titre, texte ou bloc ajouté sur une feuille blanche reste parfaitement visible.
      if (!overrides?.styles?.color && !overrides?.styles?.backgroundColor) {
        const rootBg = pg.nodes[pg.rootNodeId]?.styles?.backgroundColor;
        const rgb = rootBg ? hexToRgb(String(rootBg)) : null;
        const isLightCanvas = rgb ? relativeLuminance(rgb) > 0.55 : cur.settings.themeMode === 'light';
        if (isLightCanvas) {
          const lightDarkText: Partial<Record<ElementType, string>> = {
            heading: '#0f172a',
            paragraph: '#475569',
            text: '#1e293b',
            richtext: '#334155',
            blockquote: '#1e293b',
            'unordered-list': '#334155',
            'ordered-list': '#334155',
            price: '#0f172a',
            counter: '#0f172a',
            countdown: '#0f172a',
            hamburger: '#0f172a',
            'back-to-top': '#0f172a',
            checkbox: '#334155',
            radio: '#334155',
            reviews: '#1e293b',
            notification: '#0369a1',
            badge: '#4338ca',
            tag: '#4338ca',
            audio: '#0f172a',
            header: '#0f172a',
            footer: '#334155',
            link: '#4f46e5',
          };
          if (lightDarkText[type] && !overrides?.styles?.color) {
            node.styles.color = lightDarkText[type];
          }
          if (['div', 'wrapper', 'article', 'aside', 'main', 'figure', 'counter', 'reviews', 'audio'].includes(type)) {
            node.styles.backgroundColor = '#f8fafc';
            node.styles.borderColor = '#cbd5e1';
          }
          if (type === 'header') {
            node.styles.backgroundColor = 'rgba(255,255,255,0.92)';
            node.styles.borderColor = '#e2e8f0';
          }
          if (type === 'footer' || type === 'divider') {
            node.styles.borderColor = '#e2e8f0';
            if (type === 'divider') node.styles.backgroundColor = '#cbd5e1';
          }
          if (type === 'back-to-top') {
            node.styles.backgroundColor = '#f1f5f9';
            node.styles.borderColor = '#cbd5e1';
          }
          if (type === 'hamburger') {
            node.styles.borderColor = '#cbd5e1';
          }
          if (type === 'table') {
            node.styles.borderColor = '#cbd5e1';
          }
        }
      }

      commitProject((d) => {
        const page = getActivePage(d)!;
        page.nodes[node.id] = node;
        const parent = page.nodes[targetParentId] || page.nodes[page.rootNodeId];
        parent.childrenIds.push(node.id);
      }, `Ajouter ${node.name}`);
      set({ selectedNodeIds: [node.id] });
      return node.id;
    },
    insertSectionTemplate: (templateId) => {
      const tpl = SECTION_TEMPLATES.find((s) => s.id === templateId);
      if (!tpl) return;
      let createdRoot = '';
      commitProject((d) => {
        const page = getActivePage(d)!;
        const built = tpl.build(page.rootNodeId);
        Object.assign(page.nodes, built.nodes);
        page.nodes[page.rootNodeId].childrenIds.push(built.rootId);
        createdRoot = built.rootId;
      }, `Insérer section : ${tpl.name}`);
      if (createdRoot) set({ selectedNodeIds: [createdRoot] });
      get().pushToast('success', `Section « ${tpl.name} » insérée`);
    },
    updateNode: (nodeId, patch, label = 'Modifier élément', skipHistory = false) => {
      commitProject((d) => {
        const page = getActivePage(d);
        const node = page?.nodes[nodeId];
        if (!node) return;
        Object.assign(node, patch);
      }, label, skipHistory);
    },
    updateNodeStyles: (nodeId, stylePatch, target = 'auto', skipHistory = false) => {
      const bpId = get().activeBreakpointId;
      const stateId = get().activeStateId;
      const cur = get().project;
      const isBaseBp = cur?.settings.breakpoints.find((b) => b.id === bpId)?.isBase ?? true;

      commitProject((d) => {
        const page = getActivePage(d);
        const node = page?.nodes[nodeId];
        if (!node) return;

        if (target === 'state' || (target === 'auto' && stateId !== 'normal')) {
          node.stateStyles[stateId] = { ...(node.stateStyles[stateId] || {}), ...stylePatch };
        } else if (target === 'base' || isBaseBp) {
          node.styles = { ...node.styles, ...stylePatch };
        } else {
          node.responsiveStyles[bpId] = { ...(node.responsiveStyles[bpId] || {}), ...stylePatch };
        }

        // Propagation vers les instances si un composant est lié
        if (node.componentId) {
          const comp = d.components.find((c) => c.id === node.componentId);
          if (comp) comp.updatedAt = Date.now();
        }
      }, 'Modifier style', skipHistory);
    },
    resetResponsiveOverride: (nodeId, prop) => {
      const bpId = get().activeBreakpointId;
      commitProject((d) => {
        const node = getActivePage(d)?.nodes[nodeId];
        if (node?.responsiveStyles[bpId]) {
          delete node.responsiveStyles[bpId][prop];
        }
      }, 'Réinitialiser surcharge responsive');
    },
    toggleNodeHiddenAtBreakpoint: (nodeId) => {
      const bpId = get().activeBreakpointId;
      commitProject((d) => {
        const node = getActivePage(d)?.nodes[nodeId];
        if (!node) return;
        node.responsiveHidden[bpId] = !node.responsiveHidden[bpId];
      }, 'Visibilité responsive');
    },
    updateNodeContent: (nodeId, contentPatch, skipHistory = false) => {
      commitProject((d) => {
        const node = getActivePage(d)?.nodes[nodeId];
        if (!node) return;
        node.content = { ...node.content, ...contentPatch };
      }, 'Modifier contenu', skipHistory);
    },
    updateNodeAccessibility: (nodeId, patch) => {
      commitProject((d) => {
        const node = getActivePage(d)?.nodes[nodeId];
        if (!node) return;
        node.accessibility = { ...node.accessibility, ...patch };
      }, 'Modifier accessibilité');
    },
    deleteNodes: (ids) => {
      const page = getActivePage(get().project);
      if (!page) return;
      const toDelete = ids.filter((id) => id !== page.rootNodeId && page.nodes[id]);
      if (toDelete.length === 0) return;
      commitProject((d) => {
        const pg = getActivePage(d)!;
        const allIds = new Set<string>();
        toDelete.forEach((id) => collectSubtreeIds(pg.nodes, id).forEach((x) => allIds.add(x)));
        allIds.forEach((id) => {
          const n = pg.nodes[id];
          if (n?.parentId && pg.nodes[n.parentId]) {
            pg.nodes[n.parentId].childrenIds = pg.nodes[n.parentId].childrenIds.filter((c) => c !== id);
          }
          delete pg.nodes[id];
        });
        pg.sequences.forEach((s) => {
          s.tracks = s.tracks.filter((t) => !allIds.has(t.nodeId));
        });
      }, 'Supprimer élément(s)');
      set({ selectedNodeIds: [] });
    },
    duplicateNodes: (ids) => {
      const page = getActivePage(get().project);
      if (!page) return;
      const newSelected: string[] = [];
      commitProject((d) => {
        const pg = getActivePage(d)!;
        ids.forEach((id) => {
          const orig = pg.nodes[id];
          if (!orig || !orig.parentId || id === pg.rootNodeId) return;
          const parent = pg.nodes[orig.parentId];
          if (!parent) return;
          const cloned = cloneSubtreeWithNewIds(pg.nodes, id, orig.parentId);
          cloned.nodes[cloned.rootId].name = `${orig.name} (copie)`;
          Object.assign(pg.nodes, cloned.nodes);
          const idx = parent.childrenIds.indexOf(id);
          parent.childrenIds.splice(idx + 1, 0, cloned.rootId);
          newSelected.push(cloned.rootId);
        });
      }, 'Dupliquer élément(s)');
      if (newSelected.length) set({ selectedNodeIds: newSelected });
    },
    copyNodes: (ids) => {
      const pg = getActivePage(get().project);
      if (!pg || !ids.length) return;
      const firstId = ids[0];
      if (!pg.nodes[firstId] || firstId === pg.rootNodeId) return;
      const cloned = cloneSubtreeWithNewIds(pg.nodes, firstId, null);
      set({ clipboardNodes: cloned });
      get().pushToast('info', 'Élément copié');
    },
    pasteNodes: (targetParentId) => {
      const clip = get().clipboardNodes;
      const pg = getActivePage(get().project);
      if (!clip || !pg) return;
      const fresh = cloneSubtreeWithNewIds(clip.nodes, clip.rootId, targetParentId || pg.rootNodeId);
      const pid = targetParentId && pg.nodes[targetParentId] ? targetParentId : pg.rootNodeId;
      commitProject((d) => {
        const page = getActivePage(d)!;
        fresh.nodes[fresh.rootId].parentId = pid;
        Object.assign(page.nodes, fresh.nodes);
        page.nodes[pid].childrenIds.push(fresh.rootId);
      }, 'Coller élément');
      set({ selectedNodeIds: [fresh.rootId] });
    },
    copyStyles: (nodeId) => {
      const node = getActivePage(get().project)?.nodes[nodeId];
      if (!node) return;
      set({ clipboardStyles: deepClone(node.styles) });
      get().pushToast('info', 'Styles copiés');
    },
    pasteStyles: (targetIds) => {
      const st = get().clipboardStyles;
      if (!st || !targetIds.length) return;
      commitProject((d) => {
        const pg = getActivePage(d)!;
        targetIds.forEach((id) => {
          if (pg.nodes[id]) pg.nodes[id].styles = { ...pg.nodes[id].styles, ...deepClone(st) };
        });
      }, 'Coller styles');
      get().pushToast('success', 'Styles appliqués');
    },
    groupNodes: (ids) => {
      const pg = getActivePage(get().project);
      if (!pg || ids.length < 2) return;
      const valid = ids.filter((id) => id !== pg.rootNodeId && pg.nodes[id]);
      if (valid.length < 2) return;
      const firstParentId = pg.nodes[valid[0]].parentId || pg.rootNodeId;
      const groupNode = createNode('group', firstParentId, {
        name: 'Groupe',
        styles: { display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' },
      });
      commitProject((d) => {
        const page = getActivePage(d)!;
        const parent = page.nodes[firstParentId];
        const insertIdx = Math.max(0, parent.childrenIds.indexOf(valid[0]));
        page.nodes[groupNode.id] = groupNode;
        valid.forEach((id) => {
          const n = page.nodes[id];
          if (!n || !n.parentId) return;
          page.nodes[n.parentId].childrenIds = page.nodes[n.parentId].childrenIds.filter((c) => c !== id);
          n.parentId = groupNode.id;
          groupNode.childrenIds.push(id);
        });
        parent.childrenIds.splice(insertIdx, 0, groupNode.id);
      }, 'Grouper sélection');
      set({ selectedNodeIds: [groupNode.id] });
    },
    ungroupNode: (groupId) => {
      const pg = getActivePage(get().project);
      const grp = pg?.nodes[groupId];
      if (!pg || !grp || !grp.parentId || groupId === pg.rootNodeId) return;
      const kids = [...grp.childrenIds];
      commitProject((d) => {
        const page = getActivePage(d)!;
        const g = page.nodes[groupId];
        const parent = page.nodes[g.parentId!];
        const idx = parent.childrenIds.indexOf(groupId);
        g.childrenIds.forEach((cid) => {
          if (page.nodes[cid]) page.nodes[cid].parentId = parent.id;
        });
        parent.childrenIds.splice(idx, 1, ...g.childrenIds);
        delete page.nodes[groupId];
      }, 'Dégrouper');
      set({ selectedNodeIds: kids });
    },
    reparentNode: (nodeId, newParentId, index) => {
      const pg = getActivePage(get().project);
      if (!pg || nodeId === pg.rootNodeId || nodeId === newParentId) return;
      if (!pg.nodes[nodeId] || !pg.nodes[newParentId]) return;
      if (isDescendant(pg.nodes, newParentId, nodeId)) return;
      commitProject((d) => {
        const page = getActivePage(d)!;
        const node = page.nodes[nodeId];
        if (node.parentId && page.nodes[node.parentId]) {
          page.nodes[node.parentId].childrenIds = page.nodes[node.parentId].childrenIds.filter((c) => c !== nodeId);
        }
        node.parentId = newParentId;
        const target = page.nodes[newParentId];
        if (index !== undefined) target.childrenIds.splice(index, 0, nodeId);
        else target.childrenIds.push(nodeId);
      }, 'Déplacer calque');
    },
    reorderNodeZ: (nodeId, dir) => {
      commitProject((d) => {
        const pg = getActivePage(d)!;
        const node = pg.nodes[nodeId];
        if (!node?.parentId) return;
        const list = pg.nodes[node.parentId].childrenIds;
        const i = list.indexOf(nodeId);
        if (i < 0) return;
        list.splice(i, 1);
        if (dir === 'front') list.push(nodeId);
        else if (dir === 'back') list.unshift(nodeId);
        else if (dir === 'forward') list.splice(Math.min(list.length, i + 1), 0, nodeId);
        else list.splice(Math.max(0, i - 1), 0, nodeId);
      }, 'Ordre des calques');
    },
    alignSelected: (mode) => {
      const ids = get().selectedNodeIds;
      if (!ids.length) return;
      commitProject((d) => {
        const pg = getActivePage(d)!;
        ids.forEach((id, idx) => {
          const n = pg.nodes[id];
          if (!n) return;
          if (mode === 'left') n.styles = { ...n.styles, alignSelf: 'flex-start', marginLeft: '0px', marginRight: 'auto' };
          if (mode === 'center-x') n.styles = { ...n.styles, alignSelf: 'center', marginLeft: 'auto', marginRight: 'auto' };
          if (mode === 'right') n.styles = { ...n.styles, alignSelf: 'flex-end', marginLeft: 'auto', marginRight: '0px' };
          if (mode === 'top') n.styles = { ...n.styles, alignSelf: 'flex-start' };
          if (mode === 'center-y') n.styles = { ...n.styles, alignSelf: 'center' };
          if (mode === 'bottom') n.styles = { ...n.styles, alignSelf: 'flex-end' };
          if (mode === 'distribute-x' && n.styles.position === 'absolute') {
            n.styles = { ...n.styles, left: `${60 + idx * 180}px` };
          }
          if (mode === 'distribute-y' && n.styles.position === 'absolute') {
            n.styles = { ...n.styles, top: `${60 + idx * 120}px` };
          }
        });
      }, `Alignement : ${mode}`);
    },
    replaceActivePageNodes: (nodes, label) => {
      commitProject((d) => {
        const pg = getActivePage(d);
        if (!pg) return;
        pg.nodes = nodes;
      }, label);
    },

    // === ANIMATIONS & TIMELINE ===
    triggerPreviewAnimations: () => set((s) => ({ previewAnimNonce: s.previewAnimNonce + 1 })),
    addNodeAnimation: (nodeId, anim) => {
      commitProject((d) => {
        const node = getActivePage(d)?.nodes[nodeId];
        if (!node) return;
        node.animations.push(anim);
      }, `Ajouter animation : ${anim.name}`);
      get().triggerPreviewAnimations();
    },
    updateNodeAnimation: (nodeId, animId, patch) => {
      commitProject((d) => {
        const node = getActivePage(d)?.nodes[nodeId];
        const a = node?.animations.find((x) => x.id === animId);
        if (a) Object.assign(a, patch);
      }, 'Modifier animation');
      get().triggerPreviewAnimations();
    },
    removeNodeAnimation: (nodeId, animId) => {
      commitProject((d) => {
        const node = getActivePage(d)?.nodes[nodeId];
        if (!node) return;
        node.animations = node.animations.filter((a) => a.id !== animId);
      }, 'Supprimer animation');
    },
    setActiveSequence: (activeSequenceId) => set({ activeSequenceId, timelineTimeMs: 0, timelinePlaying: false }),
    addSequence: (name, scope = 'global') => {
      const id = uid('seq');
      commitProject((d) => {
        const pg = getActivePage(d)!;
        pg.sequences.push({
          id,
          name: name.trim() || 'Nouvelle séquence',
          duration: 3000,
          tracks: [],
          markers: [{ id: uid('mk'), time: 0, label: 'Début', color: '#22d3ee' }],
          scope,
          loop: false,
          speed: 1,
          autoPlay: false,
          trigger: 'manual',
        });
      }, `Nouvelle séquence : ${name}`);
      set({ activeSequenceId: id, timelineTimeMs: 0 });
    },
    deleteSequence: (id) => {
      commitProject((d) => {
        const pg = getActivePage(d)!;
        pg.sequences = pg.sequences.filter((s) => s.id !== id);
      }, 'Supprimer séquence');
      const pg = getActivePage(get().project);
      set({ activeSequenceId: pg?.sequences[0]?.id || null });
    },
    updateSequence: (id, patch) => {
      commitProject((d) => {
        const s = getActivePage(d)?.sequences.find((x) => x.id === id);
        if (s) Object.assign(s, patch);
      }, 'Modifier séquence');
    },
    addTimelineTrack: (seqId, nodeId, property) => {
      const curTime = get().timelineTimeMs;
      commitProject((d) => {
        const seq = getActivePage(d)?.sequences.find((x) => x.id === seqId);
        if (!seq) return;
        const colors = ['#22d3ee', '#818cf8', '#a855f7', '#10b981', '#f59e0b', '#f43f5e'];
        const defVal = property === 'opacity' || property === 'scaleX' || property === 'scaleY' || property === 'brightness' || property === 'contrast' || property === 'saturate' ? 1 : property === 'color' || property === 'backgroundColor' ? '#6366f1' : 0;
        const endVal = property === 'opacity' ? 0 : property === 'translateY' ? -40 : property === 'translateX' ? 60 : property === 'rotate' ? 15 : property === 'scaleX' || property === 'scaleY' ? 1.15 : property === 'blur' ? 8 : defVal;
        seq.tracks.push({
          id: uid('tr'),
          nodeId,
          property,
          locked: false,
          hidden: false,
          color: colors[seq.tracks.length % colors.length],
          keyframes: [
            { id: uid('kf'), time: curTime, value: defVal, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
            { id: uid('kf'), time: Math.min(seq.duration, curTime + 800), value: endVal, easing: 'ease' },
          ],
        });
      }, `Ajouter piste ${property}`);
    },
    deleteTimelineTrack: (seqId, trackId) => {
      commitProject((d) => {
        const seq = getActivePage(d)?.sequences.find((x) => x.id === seqId);
        if (seq) seq.tracks = seq.tracks.filter((t) => t.id !== trackId);
      }, 'Supprimer piste');
    },
    toggleTrackFlag: (seqId, trackId, flag) => {
      commitProject((d) => {
        const tr = getActivePage(d)?.sequences.find((x) => x.id === seqId)?.tracks.find((t) => t.id === trackId);
        if (tr) tr[flag] = !tr[flag];
      }, 'Option piste', true);
    },
    addKeyframe: (seqId, trackId, time, value, easing = 'cubic-bezier(0.22, 1, 0.36, 1)') => {
      commitProject((d) => {
        const tr = getActivePage(d)?.sequences.find((x) => x.id === seqId)?.tracks.find((t) => t.id === trackId);
        if (!tr || tr.locked) return;
        tr.keyframes.push({ id: uid('kf'), time: Math.max(0, Math.round(time)), value, easing });
        tr.keyframes.sort((a, b) => a.time - b.time);
      }, 'Ajouter keyframe');
    },
    updateKeyframe: (seqId, trackId, kfId, patch, skipHistory = false) => {
      commitProject((d) => {
        const tr = getActivePage(d)?.sequences.find((x) => x.id === seqId)?.tracks.find((t) => t.id === trackId);
        const kf = tr?.keyframes.find((k) => k.id === kfId);
        if (!kf || tr?.locked) return;
        Object.assign(kf, patch);
        tr!.keyframes.sort((a, b) => a.time - b.time);
      }, 'Modifier keyframe', skipHistory);
    },
    deleteKeyframe: (seqId, trackId, kfId) => {
      commitProject((d) => {
        const tr = getActivePage(d)?.sequences.find((x) => x.id === seqId)?.tracks.find((t) => t.id === trackId);
        if (tr && !tr.locked) tr.keyframes = tr.keyframes.filter((k) => k.id !== kfId);
      }, 'Supprimer keyframe');
    },
    addTimelineMarker: (seqId, time, label) => {
      commitProject((d) => {
        const seq = getActivePage(d)?.sequences.find((x) => x.id === seqId);
        if (seq) seq.markers.push({ id: uid('mk'), time, label, color: '#f59e0b' });
      }, 'Ajouter marqueur');
    },
    setTimelineTime: (timelineTimeMs) => set({ timelineTimeMs: Math.max(0, timelineTimeMs) }),
    setTimelinePlaying: (timelinePlaying) => set({ timelinePlaying }),
    setTimelineZoom: (timelineZoom) => set({ timelineZoom: Math.max(80, Math.min(800, timelineZoom)) }),
    setTimelineSpeed: (timelineSpeed) => set({ timelineSpeed }),
    setTimelineLoop: (timelineLoop) => set({ timelineLoop }),

    // === INTERACTIONS & VARIABLES ===
    addInteractionRule: (rule) => {
      commitProject((d) => {
        getActivePage(d)?.interactions.push(rule);
      }, `Interaction : ${rule.name}`);
    },
    updateInteractionRule: (id, patch) => {
      commitProject((d) => {
        const pg = getActivePage(d);
        const r = pg?.interactions.find((x) => x.id === id);
        if (r) Object.assign(r, patch);
      }, 'Modifier interaction');
    },
    deleteInteractionRule: (id) => {
      commitProject((d) => {
        const pg = getActivePage(d);
        if (pg) pg.interactions = pg.interactions.filter((x) => x.id !== id);
      }, 'Supprimer interaction');
    },
    addVariable: (variable) => {
      commitProject((d) => { d.variables.push(variable); }, `Variable : ${variable.name}`);
    },
    updateVariable: (id, patch) => {
      commitProject((d) => {
        const v = d.variables.find((x) => x.id === id);
        if (v) Object.assign(v, patch);
      }, 'Modifier variable');
    },
    deleteVariable: (id) => {
      commitProject((d) => { d.variables = d.variables.filter((x) => x.id !== id); }, 'Supprimer variable');
    },

    // === COMPOSANTS ===
    createComponentFromNode: (nodeId, name, scope = 'global') => {
      const pg = getActivePage(get().project);
      if (!pg || !pg.nodes[nodeId] || nodeId === pg.rootNodeId) return;
      const cloned = cloneSubtreeWithNewIds(pg.nodes, nodeId, null);
      const comp: StudioComponent = {
        id: uid('cmp'),
        name: name.trim() || pg.nodes[nodeId].name,
        category: 'Général',
        scope,
        rootNodeId: cloned.rootId,
        nodes: cloned.nodes,
        variants: [{ id: uid('var'), name: 'Par défaut', styleOverrides: {}, contentOverrides: {} }],
        props: [],
        versions: [
          { id: uid('ver'), timestamp: Date.now(), label: 'v1.0 Initial', snapshotNodes: deepClone(cloned.nodes), rootNodeId: cloned.rootId },
        ],
        slots: [],
        updatedAt: Date.now(),
      };
      commitProject((d) => {
        d.components.push(comp);
        const orig = getActivePage(d)?.nodes[nodeId];
        if (orig) orig.componentId = comp.id;
      }, `Créer composant : ${comp.name}`);
      get().pushToast('success', `Composant « ${comp.name} » enregistré`);
    },
    instantiateComponent: (componentId) => {
      const cur = get().project;
      const comp = cur?.components.find((c) => c.id === componentId);
      const pg = getActivePage(cur);
      if (!comp || !pg) return;
      const fresh = cloneSubtreeWithNewIds(comp.nodes, comp.rootNodeId, pg.rootNodeId);
      fresh.nodes[fresh.rootId].componentId = comp.id;
      fresh.nodes[fresh.rootId].name = `${comp.name} (instance)`;
      commitProject((d) => {
        const page = getActivePage(d)!;
        Object.assign(page.nodes, fresh.nodes);
        page.nodes[page.rootNodeId].childrenIds.push(fresh.rootId);
      }, `Insérer composant : ${comp.name}`);
      set({ selectedNodeIds: [fresh.rootId] });
    },
    deleteComponent: (id) => {
      commitProject((d) => { d.components = d.components.filter((c) => c.id !== id); }, 'Supprimer composant');
    },
    saveComponentVersion: (componentId, label) => {
      commitProject((d) => {
        const c = d.components.find((x) => x.id === componentId);
        if (!c) return;
        c.versions.unshift({
          id: uid('ver'),
          timestamp: Date.now(),
          label: label || `v${c.versions.length + 1}.0`,
          snapshotNodes: deepClone(c.nodes),
          rootNodeId: c.rootNodeId,
        });
      }, 'Versionner composant');
      get().pushToast('success', 'Version du composant sauvegardée');
    },
    restoreComponentVersion: (componentId, versionId) => {
      commitProject((d) => {
        const c = d.components.find((x) => x.id === componentId);
        const v = c?.versions.find((x) => x.id === versionId);
        if (!c || !v) return;
        c.nodes = deepClone(v.snapshotNodes);
        c.rootNodeId = v.rootNodeId;
        c.updatedAt = Date.now();
      }, 'Restaurer version composant');
    },
    addComponentVariant: (componentId, name) => {
      commitProject((d) => {
        const c = d.components.find((x) => x.id === componentId);
        if (c) c.variants.push({ id: uid('var'), name, styleOverrides: {}, contentOverrides: {} });
      }, 'Ajouter variante');
    },
    importComponentJson: (json) => {
      try {
        const comp = JSON.parse(json) as StudioComponent;
        if (!comp.nodes || !comp.rootNodeId) throw new Error('JSON composant invalide');
        comp.id = uid('cmp');
        commitProject((d) => { d.components.push(comp); }, 'Importer composant');
        get().pushToast('success', `Composant « ${comp.name} » importé`);
      } catch (e) {
        get().pushToast('error', 'Import composant échoué', (e as Error).message);
      }
    },

    // === MÉDIAS ===
    addAsset: (asset) => {
      commitProject((d) => { d.assets.unshift(asset); }, `Importer média : ${asset.name}`, true);
      get().pushToast('success', `Média « ${asset.name} » ajouté`);
    },
    updateAsset: (id, patch) => {
      commitProject((d) => {
        const a = d.assets.find((x) => x.id === id);
        if (a) Object.assign(a, patch);
      }, 'Modifier média', true);
    },
    deleteAsset: (id) => {
      commitProject((d) => { d.assets = d.assets.filter((a) => a.id !== id); }, 'Supprimer média', true);
    },
    replaceAssetEverywhere: (oldId, newAsset) => {
      commitProject((d) => {
        d.assets = [newAsset, ...d.assets.filter((a) => a.id !== oldId)];
        d.pages.forEach((p) => {
          Object.values(p.nodes).forEach((n) => {
            if (n.content.assetId === oldId) {
              n.content.assetId = newAsset.id;
              n.content.src = newAsset.url;
            }
          });
        });
      }, 'Remplacer média partout');
      get().pushToast('success', 'Média remplacé sur toutes les pages');
    },

    // === CMS ===
    addCollection: (name) => {
      commitProject((d) => {
        d.collections.push({
          id: uid('col'),
          name: name.trim() || 'Nouvelle collection',
          slug: slugify(name),
          fields: [
            { id: uid('f'), name: 'Titre', key: 'title', type: 'text', required: true },
            { id: uid('f'), name: 'Description', key: 'description', type: 'richtext' },
            { id: uid('f'), name: 'Image', key: 'image', type: 'image' },
          ],
          items: [],
        });
      }, `Créer collection : ${name}`);
    },
    deleteCollection: (id) => {
      commitProject((d) => { d.collections = d.collections.filter((c) => c.id !== id); }, 'Supprimer collection');
    },
    addCollectionField: (colId, name, type) => {
      commitProject((d) => {
        const c = d.collections.find((x) => x.id === colId);
        if (!c) return;
        c.fields.push({ id: uid('f'), name, key: slugify(name).replace(/-/g, '_'), type });
      }, 'Ajouter champ CMS');
    },
    addCollectionItem: (colId, values) => {
      commitProject((d) => {
        const c = d.collections.find((x) => x.id === colId);
        if (!c) return;
        const firstStr = String(Object.values(values)[0] || `item-${c.items.length + 1}`);
        c.items.unshift({
          id: uid('ci'),
          slug: slugify(firstStr),
          status: 'draft',
          values,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }, 'Ajouter entrée CMS');
    },
    updateCollectionItem: (colId, itemId, patch) => {
      commitProject((d) => {
        const it = d.collections.find((x) => x.id === colId)?.items.find((i) => i.id === itemId);
        if (it) {
          Object.assign(it, patch);
          it.updatedAt = Date.now();
        }
      }, 'Modifier entrée CMS');
    },
    deleteCollectionItem: (colId, itemId) => {
      commitProject((d) => {
        const c = d.collections.find((x) => x.id === colId);
        if (c) c.items = c.items.filter((i) => i.id !== itemId);
      }, 'Supprimer entrée CMS');
    },

    // === SETTINGS & CODE ===
    updateSettings: (patch) => {
      commitProject((d) => {
        Object.assign(d.settings, patch);
      }, 'Modifier paramètres projet');
    },
    upsertCustomFile: (file) => {
      commitProject((d) => {
        const idx = d.customFiles.findIndex((f) => f.id === file.id || f.path === file.path);
        if (idx >= 0) d.customFiles[idx] = file;
        else d.customFiles.push(file);
      }, `Éditer fichier : ${file.path}`, true);
    },
    deleteCustomFile: (id) => {
      commitProject((d) => { d.customFiles = d.customFiles.filter((f) => f.id !== id); }, 'Supprimer fichier code');
    },
  };
});

export function selectActivePage(state: StudioState): StudioPage | null {
  return getActivePage(state.project);
}

export function selectPrimaryNode(state: StudioState): StudioNode | null {
  const pg = getActivePage(state.project);
  const id = state.selectedNodeIds[0];
  if (!pg || !id) return null;
  return pg.nodes[id] || null;
}
