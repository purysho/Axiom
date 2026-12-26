import { type Assignment, type AttemptRecord, type LocalProfile } from '../content/schemas';
import { createEmptyWorkspace, type StoredWorkspace } from './workspace';

/**
 * IndexedDB storage backend (ADR-004).
 * Database `axiom`, schema version 2, stores: meta, assignments, attempts.
 * Every save is one atomic read-write transaction that rewrites the full
 * snapshot, so partial writes cannot leave an assignment without its attempts.
 */
export const IDB_NAME = 'axiom';
export const IDB_VERSION = 2;
export const META_STORE = 'meta';
export const ASSIGNMENTS_STORE = 'assignments';
export const ATTEMPTS_STORE = 'attempts';
export const META_WORKSPACE_KEY = 'workspace';

type MetaRow = {
  key: string;
  schemaVersion: 1;
  profile: LocalProfile | null;
  updatedAt: string;
};

export type IdbLoadResult =
  | { ok: true; found: true; workspace: StoredWorkspace }
  | { ok: true; found: false }
  | { ok: false; error: string };

export function idbAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch {
    return false;
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      req = indexedDB.open(IDB_NAME, IDB_VERSION);
    } catch (e) {
      reject(e instanceof Error ? e : new Error('Could not open IndexedDB'));
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(ASSIGNMENTS_STORE)) {
        db.createObjectStore(ASSIGNMENTS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(ATTEMPTS_STORE)) {
        db.createObjectStore(ATTEMPTS_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Could not open IndexedDB'));
    req.onblocked = () => reject(new Error('IndexedDB open was blocked by another tab. Close other Axiom tabs and retry.'));
  });
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function isValidSnapshot(meta: Partial<MetaRow>, assignments: Assignment[], attempts: AttemptRecord[]): boolean {
  if (meta.schemaVersion !== 1) return false;
  if (!Array.isArray(assignments) || !Array.isArray(attempts)) return false;
  const ids = new Set<string>();
  for (const a of assignments) {
    if (!a || typeof a.id !== 'string' || !Array.isArray(a.exercises)) return false;
    if (ids.has(a.id)) return false;
    ids.add(a.id);
  }
  for (const t of attempts) {
    if (!t || typeof t.id !== 'string' || typeof t.objectiveId !== 'string') return false;
  }
  return true;
}

export async function idbLoadWorkspace(): Promise<IdbLoadResult> {
  if (!idbAvailable()) return { ok: false, error: 'IndexedDB is not available in this browser.' };
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const tx = db.transaction([META_STORE, ASSIGNMENTS_STORE, ATTEMPTS_STORE], 'readonly');
    const metaReq = reqToPromise(tx.objectStore(META_STORE).get(META_WORKSPACE_KEY) as IDBRequest<MetaRow | undefined>);
    const asgReq = reqToPromise(tx.objectStore(ASSIGNMENTS_STORE).getAll() as IDBRequest<Assignment[]>);
    const attReq = reqToPromise(tx.objectStore(ATTEMPTS_STORE).getAll() as IDBRequest<AttemptRecord[]>);
    const [meta, assignments, attempts] = await Promise.all([metaReq, asgReq, attReq]);
    await txDone(tx);
    if (!meta) return { ok: true, found: false };
    if (!isValidSnapshot(meta, assignments, attempts)) {
      return {
        ok: false,
        error: 'Stored Axiom data had an unexpected format. Loaded a clean session without overwriting your previous records.',
      };
    }
    const byId = <T extends { id: string }>(rows: T[]): T[] => rows.slice().sort((a, b) => a.id.localeCompare(b.id));
    return {
      ok: true,
      found: true,
      workspace: {
        schemaVersion: 1,
        profile: meta.profile ?? null,
        assignments: byId(assignments),
        attempts: [...attempts].sort((a, b) => (a.timestamp ?? '').localeCompare(b.timestamp ?? '') || a.id.localeCompare(b.id)),
        updatedAt: meta.updatedAt ?? new Date().toISOString(),
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not read IndexedDB storage.' };
  } finally {
    db?.close();
  }
}

export async function idbSaveWorkspace(workspace: StoredWorkspace): Promise<{ ok: boolean; error?: string }> {
  if (!idbAvailable()) return { ok: false, error: 'IndexedDB is not available in this browser.' };
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const tx = db.transaction([META_STORE, ASSIGNMENTS_STORE, ATTEMPTS_STORE], 'readwrite');
    const done = txDone(tx);
    const metaStore = tx.objectStore(META_STORE);
    const asgStore = tx.objectStore(ASSIGNMENTS_STORE);
    const attStore = tx.objectStore(ATTEMPTS_STORE);
    const meta: MetaRow = {
      key: META_WORKSPACE_KEY,
      schemaVersion: 1,
      profile: workspace.profile ?? null,
      updatedAt: new Date().toISOString(),
    };
    metaStore.put(meta);
    asgStore.clear();
    for (const a of workspace.assignments) asgStore.put(a);
    attStore.clear();
    for (const t of workspace.attempts) attStore.put(t);
    await done;
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'IndexedDB write failed.';
    return { ok: false, error: `Browser storage could not save (${msg}). Export a JSON backup to avoid losing progress.` };
  } finally {
    db?.close();
  }
}

export async function idbClearAll(): Promise<{ ok: boolean; error?: string }> {
  if (!idbAvailable()) return { ok: false, error: 'IndexedDB is not available in this browser.' };
  let db: IDBDatabase | null = null;
  try {
    db = await openDb();
    const tx = db.transaction([META_STORE, ASSIGNMENTS_STORE, ATTEMPTS_STORE], 'readwrite');
    const done = txDone(tx);
    tx.objectStore(META_STORE).clear();
    tx.objectStore(ASSIGNMENTS_STORE).clear();
    tx.objectStore(ATTEMPTS_STORE).clear();
    await done;
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Could not clear IndexedDB storage.' };
  } finally {
    db?.close();
  }
}

/** Test helper: build a workspace snapshot without touching the browser. */
export function makeSnapshot(partial?: Partial<StoredWorkspace>): StoredWorkspace {
  return { ...createEmptyWorkspace(), ...partial };
}
