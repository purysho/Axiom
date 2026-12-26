import { type AttemptRecord } from '../content/schemas';
import { idbAvailable, idbClearAll, idbLoadWorkspace, idbSaveWorkspace } from './idb';
import { createEmptyWorkspace, LEGACY_STORAGE_KEY, type StoredWorkspace } from './workspace';

export { createEmptyWorkspace, createRandomId, LEGACY_STORAGE_KEY, type StoredWorkspace } from './workspace';

/** @deprecated legacy key alias kept for tests and migration code. */
export const STORAGE_KEY = LEGACY_STORAGE_KEY;

/* ------------------------------------------------------------------ */
/* Synchronous localStorage backend (legacy + fallback when IDB fails) */
/* ------------------------------------------------------------------ */

export function loadWorkspace(): { workspace: StoredWorkspace; error?: string } {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return { workspace: createEmptyWorkspace() };
    const parsed = JSON.parse(raw) as Partial<StoredWorkspace>;
    if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.assignments) || !Array.isArray(parsed.attempts)) {
      return {
        workspace: createEmptyWorkspace(),
        error: 'Stored local data format was unexpected. Loaded a clean session without overwriting your previous storage.',
      };
    }
    return {
      workspace: {
        schemaVersion: 1,
        profile: parsed.profile ?? null,
        assignments: parsed.assignments,
        attempts: parsed.attempts,
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      },
    };
  } catch {
    return {
      workspace: createEmptyWorkspace(),
      error: 'Could not read browser storage (it may be disabled or corrupted). Continuing in temporary session mode.',
    };
  }
}

export function saveWorkspace(workspace: StoredWorkspace): { ok: boolean; error?: string } {
  // Never persist student attempt records in guest mode.
  if (workspace.profile?.isGuest) {
    return { ok: true };
  }
  try {
    const payload = JSON.stringify({
      ...workspace,
      updatedAt: new Date().toISOString(),
    });
    window.localStorage.setItem(LEGACY_STORAGE_KEY, payload);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Browser storage could not save (quota full or blocked). Export a JSON backup to avoid losing progress.',
    };
  }
}

export function clearLocalWorkspace(): { ok: boolean; error?: string } {
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not clear browser storage.' };
  }
}

/** @deprecated use clearAllDataAsync. */
export const clearLocalWorkspaceOnly = clearLocalWorkspace;

/* ------------------------------------------------------------------ */
/* Asynchronous backend: IndexedDB with legacy migration + fallback    */
/* ------------------------------------------------------------------ */

export type LoadWorkspaceAsyncResult = {
  workspace: StoredWorkspace;
  error?: string;
  /** True when legacy localStorage data was copied into IndexedDB on this load. */
  migrated?: boolean;
  backend: 'indexeddb' | 'localstorage' | 'memory';
};

function legacyRawExists(): boolean {
  try {
    return window.localStorage.getItem(LEGACY_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * Load order (ADR-004):
 * 1. IndexedDB snapshot, if present and valid.
 * 2. Otherwise, legacy localStorage `axiom.local.v1` is copied into IndexedDB.
 *    The localStorage copy is deliberately kept as a pre-migration backup.
 * 3. If IndexedDB is unavailable/fails, fall back to localStorage directly.
 */
export async function loadWorkspaceAsync(): Promise<LoadWorkspaceAsyncResult> {
  if (idbAvailable()) {
    try {
      const res = await idbLoadWorkspace();
      if (res.ok && res.found) {
        return { workspace: res.workspace, backend: 'indexeddb' };
      }
      if (res.ok && !res.found) {
        const legacy = loadWorkspace();
        if (!legacy.error && legacyRawExists()) {
          const copy = await idbSaveWorkspace(legacy.workspace);
          return {
            workspace: legacy.workspace,
            backend: copy.ok ? 'indexeddb' : 'localstorage',
            migrated: copy.ok,
            error: copy.ok
              ? undefined
              : 'Your earlier local records are still in legacy storage, but could not be copied to IndexedDB. They remain readable.',
          };
        }
        if (legacy.error) {
          return { workspace: legacy.workspace, backend: 'memory', error: legacy.error };
        }
        return { workspace: legacy.workspace, backend: 'indexeddb' };
      }
    } catch {
      // fall through to localStorage
    }
  }
  const legacy = loadWorkspace();
  return { workspace: legacy.workspace, backend: legacy.error ? 'memory' : 'localstorage', error: legacy.error };
}

/**
 * Persist a workspace snapshot. Guest profiles never write anything.
 * Uses IndexedDB; if it is unavailable, falls back to localStorage.
 * Once IndexedDB is in use, localStorage is no longer overwritten so the
 * pre-migration backup remains intact.
 */
export async function saveWorkspaceAsync(workspace: StoredWorkspace): Promise<{ ok: boolean; error?: string; backend: 'indexeddb' | 'localstorage' | 'none' }> {
  if (workspace.profile?.isGuest) {
    return { ok: true, backend: 'none' };
  }
  if (idbAvailable()) {
    const res = await idbSaveWorkspace(workspace);
    if (res.ok) return { ok: true, backend: 'indexeddb' };
    const fallback = saveWorkspace(workspace);
    if (fallback.ok) return { ok: true, backend: 'localstorage' };
    return { ok: false, backend: 'none', error: res.error ?? fallback.error };
  }
  const fallback = saveWorkspace(workspace);
  return { ok: fallback.ok, backend: fallback.ok ? 'localstorage' : 'none', error: fallback.error };
}

export async function clearAllDataAsync(): Promise<{ ok: boolean; error?: string }> {
  let idbOk = true;
  let idbError: string | undefined;
  if (idbAvailable()) {
    const res = await idbClearAll();
    idbOk = res.ok;
    idbError = res.error;
  }
  const clear = clearLocalWorkspace();
  if (idbOk && clear.ok) return { ok: true };
  return { ok: false, error: idbError ?? clear.error ?? 'Could not clear all local data.' };
}

/**
 * Merge imported attempts into existing ones without silent data loss.
 * - Same id + same content → duplicate, ignored.
 * - Same id + different content → conflict, existing record kept (teacher can re-export).
 * - New id → appended.
 */
export function mergeAttempts(
  existing: AttemptRecord[],
  incoming: AttemptRecord[],
): { attempts: AttemptRecord[]; added: number; duplicates: number; conflicts: string[] } {
  const byId = new Map(existing.map((a) => [a.id, a]));
  const added: AttemptRecord[] = [];
  let duplicates = 0;
  const conflicts: string[] = [];
  for (const inc of incoming) {
    const prev = byId.get(inc.id);
    if (!prev) {
      byId.set(inc.id, inc);
      added.push(inc);
      continue;
    }
    if (prev.verdict === inc.verdict && prev.rawAnswer === inc.rawAnswer && prev.objectiveId === inc.objectiveId) {
      duplicates += 1;
    } else {
      conflicts.push(inc.id);
    }
  }
  return { attempts: [...existing, ...added], added: added.length, duplicates, conflicts };
}
