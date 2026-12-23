import { openDB, type IDBPDatabase } from 'idb';
import type { StudioProject, WorkspaceLayout } from '../types/studio';

const DB_NAME = 'kadra_studio_db';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_PREFS = 'prefs';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_PREFS)) {
          db.createObjectStore(STORE_PREFS);
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAllProjects(): Promise<StudioProject[]> {
  try {
    const db = await getDb();
    const list = (await db.getAll(STORE_PROJECTS)) as StudioProject[];
    return list.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch (err) {
    console.warn('IndexedDB indisponible, repli mémoire:', err);
    return [];
  }
}

export async function saveProjectToDb(project: StudioProject): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STORE_PROJECTS, project);
  } catch (err) {
    console.warn('Échec sauvegarde IndexedDB:', err);
  }
}

export async function deleteProjectFromDb(id: string): Promise<void> {
  try {
    const db = await getDb();
    await db.delete(STORE_PROJECTS, id);
  } catch (err) {
    console.warn('Échec suppression IndexedDB:', err);
  }
}

export async function savePref<T>(key: string, value: T): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STORE_PREFS, value, key);
  } catch {
    // ignore
  }
}

export async function loadPref<T>(key: string): Promise<T | undefined> {
  try {
    const db = await getDb();
    return (await db.get(STORE_PREFS, key)) as T | undefined;
  } catch {
    return undefined;
  }
}

export const DEFAULT_WORKSPACE_LAYOUT: WorkspaceLayout = {
  leftWidth: 280,
  rightWidth: 310,
  timelineHeight: 250,
  consoleHeight: 165,
  leftVisible: true,
  rightVisible: true,
  timelineVisible: false,
  consoleVisible: false,
  showGrid: false,
  showRulers: true,
  showGuides: true,
  showSpacingOverlay: false,
  showOutlines: false,
  snapToGrid: false,
  snapToElements: true,
  gridSize: 16,
  customGuides: { x: [], y: [] },
};
