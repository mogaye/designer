import { openDB, type IDBPDatabase } from 'idb';
import type { StudioProject, UserProfile, WorkspaceLayout } from '../types/studio';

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

/**
 * Réinitialise la connexion cachée (utile pour simuler fermeture/réouverture dans les tests).
 */
export async function resetDbConnection(): Promise<void> {
  if (dbPromise) {
    try {
      const db = await dbPromise;
      db.close();
    } catch {
      // ignore
    }
    dbPromise = null;
  }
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

export async function loadProjectById(id: string): Promise<StudioProject | undefined> {
  const db = await getDb();
  return (await db.get(STORE_PROJECTS, id)) as StudioProject | undefined;
}

/**
 * Sauvegarde stricte : lève une erreur si IndexedDB échoue afin de ne jamais afficher
 * « Sauvegardé » à tort.
 */
export async function saveProjectToDbStrict(project: StudioProject): Promise<void> {
  const db = await getDb();
  await db.put(STORE_PROJECTS, project);
}

export async function saveProjectToDb(project: StudioProject): Promise<void> {
  try {
    await saveProjectToDbStrict(project);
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

export const DEFAULT_USER_PROFILE: UserProfile = {
  id: 'usr_local',
  name: 'Créateur Studio',
  email: 'studio@local.fr',
  role: 'Designer Web',
  avatarColor: 'linear-gradient(135deg, #6366f1 0%, #22d3ee 100%)',
  autoSaveDelayMs: 900,
  serverSyncEnabled: false,
  serverEndpoint: '',
};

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
