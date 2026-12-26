import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { type Assignment, type AttemptRecord, type Diagnosis, type LocalProfile } from '../src/content/schemas';
import { IDB_NAME, idbClearAll, idbLoadWorkspace, idbSaveWorkspace } from '../src/storage/idb';
import {
  clearAllDataAsync,
  createEmptyWorkspace,
  LEGACY_STORAGE_KEY,
  loadWorkspaceAsync,
  mergeAttempts,
  saveWorkspaceAsync,
  type StoredWorkspace,
} from '../src/storage/repository';

const PROFILE: LocalProfile = {
  id: 'loc-test',
  alias: 'Desk-4',
  isGuest: false,
  locale: 'en-GB',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const GUEST: LocalProfile = {
  id: 'guest',
  alias: 'Guest',
  isGuest: true,
  locale: 'en-GB',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function makeAttempt(id: string, overrides: Partial<AttemptRecord> = {}): AttemptRecord {
  const diagnosis: Diagnosis = {
    status: 'none',
    candidates: [],
    explanation: 'No rule matched.',
    unknownRetained: true,
    firstErrorLine: null,
    probeBudgetUsed: 0,
    recommendedInterventionId: null,
    policyVersion: '0.1.0',
    ruleVersion: '0.1.0-seed',
  };
  return {
    id,
    assignmentId: 'asg-1',
    assignmentRevision: 1,
    exerciseId: `ex-${id}`,
    objectiveId: 'FRA.ADD.UNLIKE',
    timestamp: `2026-01-01T00:00:0${id.slice(-1)}.000Z`,
    rawAnswer: '11/12',
    workingLines: [],
    verdict: 'valid',
    hintsUsed: 0,
    probeResponses: [],
    diagnosis,
    isTransfer: false,
    ...overrides,
  };
}

function makeAssignment(id: string): Assignment {
  return {
    id,
    revision: 1,
    title: `Assignment ${id}`,
    notes: '',
    spec: {
      objectiveId: 'FRA.ADD.UNLIKE',
      level: 1,
      count: 0,
      seed: 's',
      allowNegatives: false,
      maxDenominator: 6,
      maxCoefficient: 4,
      representation: 'symbolic',
      scaffolding: 'guided',
      mode: 'practice',
    },
    exercises: [],
    contentVersion: '0.1.0-seed',
    createdAt: '2026-01-01T00:00:00.000Z',
    frozen: false,
  };
}

function makeWorkspace(attempts: AttemptRecord[], profile: LocalProfile | null = PROFILE): StoredWorkspace {
  return {
    ...createEmptyWorkspace(),
    profile,
    assignments: [makeAssignment('asg-1')],
    attempts,
  };
}

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string): string | null {
    return this.map.has(k) ? (this.map.get(k) as string) : null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, String(v));
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
  clear(): void {
    this.map.clear();
  }
  key(i: number): string | null {
    return Array.from(this.map.keys())[i] ?? null;
  }
  get length(): number {
    return this.map.size;
  }
}

let storage: MemoryStorage;

beforeEach(async () => {
  storage = new MemoryStorage();
  (globalThis as unknown as { window: { localStorage: MemoryStorage } }).window = { localStorage: storage };
  await idbClearAll();
});

describe('IndexedDB storage backend (ADR-004)', () => {
  it('round-trips a workspace snapshot atomically', async () => {
    expect(IDB_NAME).toBe('axiom');
    const empty = await idbLoadWorkspace();
    expect(empty.ok && empty.found).toBe(false);

    const ws = makeWorkspace([makeAttempt('att-1'), makeAttempt('att-2')]);
    const saved = await idbSaveWorkspace(ws);
    expect(saved.ok).toBe(true);

    const loaded = await idbLoadWorkspace();
    expect(loaded.ok).toBe(true);
    if (!loaded.ok || !loaded.found) throw new Error('expected stored workspace');
    expect(loaded.workspace.profile).toEqual(PROFILE);
    expect(loaded.workspace.assignments.map((a) => a.id)).toEqual(['asg-1']);
    expect(loaded.workspace.attempts.map((a) => a.id)).toEqual(['att-1', 'att-2']);
  });

  it('rewrites the whole snapshot in one transaction (deletions persist)', async () => {
    await idbSaveWorkspace(makeWorkspace([makeAttempt('att-1'), makeAttempt('att-2'), makeAttempt('att-3')]));
    const trimmed: StoredWorkspace = { ...makeWorkspace([makeAttempt('att-2')]), assignments: [] };
    await idbSaveWorkspace(trimmed);
    const loaded = await idbLoadWorkspace();
    if (!loaded.ok || !loaded.found) throw new Error('expected stored workspace');
    expect(loaded.workspace.attempts.map((a) => a.id)).toEqual(['att-2']);
    expect(loaded.workspace.assignments).toEqual([]);
  });

  it('migrates legacy localStorage data once and keeps it as a backup', async () => {
    const legacy = makeWorkspace([makeAttempt('att-7')]);
    storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));

    const first = await loadWorkspaceAsync();
    expect(first.migrated).toBe(true);
    expect(first.backend).toBe('indexeddb');
    expect(first.workspace.attempts.map((a) => a.id)).toEqual(['att-7']);
    // legacy copy is preserved verbatim
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBe(JSON.stringify(legacy));

    // Saving after migration writes to IndexedDB only; the backup is not overwritten.
    const next = makeWorkspace([makeAttempt('att-7'), makeAttempt('att-8')]);
    const saved = await saveWorkspaceAsync(next);
    expect(saved).toEqual({ ok: true, backend: 'indexeddb' });
    expect(JSON.parse(storage.getItem(LEGACY_STORAGE_KEY) ?? '{}').attempts).toHaveLength(1);

    const second = await loadWorkspaceAsync();
    expect(second.migrated).toBeUndefined();
    expect(second.backend).toBe('indexeddb');
    expect(second.workspace.attempts.map((a) => a.id)).toEqual(['att-7', 'att-8']);
  });

  it('never persists guest-mode records and clears both backends on delete', async () => {
    const guest = makeWorkspace([makeAttempt('att-9')], GUEST);
    const res = await saveWorkspaceAsync(guest);
    expect(res).toEqual({ ok: true, backend: 'none' });
    const loaded = await idbLoadWorkspace();
    expect(loaded.ok && loaded.found).toBe(false);
    expect(storage.length).toBe(0);

    await saveWorkspaceAsync(makeWorkspace([makeAttempt('att-1')]));
    storage.setItem(LEGACY_STORAGE_KEY, '{"schemaVersion":1,"assignments":[],"attempts":[]}');
    const cleared = await clearAllDataAsync();
    expect(cleared.ok).toBe(true);
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBeNull();
    const after = await idbLoadWorkspace();
    expect(after.ok && after.found).toBe(false);
  });

  it('reports corrupt legacy data without overwriting it', async () => {
    storage.setItem(LEGACY_STORAGE_KEY, '{"schemaVersion":42,"assignments":"nope"}');
    const res = await loadWorkspaceAsync();
    expect(res.error).toBeTruthy();
    expect(res.workspace.assignments).toEqual([]);
    expect(storage.getItem(LEGACY_STORAGE_KEY)).toBe('{"schemaVersion":42,"assignments":"nope"}');
  });
});

describe('Attempt merge on response import', () => {
  it('appends new ids, skips identical duplicates and reports conflicts without overwriting', () => {
    const existing = [makeAttempt('att-1'), makeAttempt('att-2')];
    const incoming = [
      makeAttempt('att-2', { rawAnswer: '11/12' }), // identical → duplicate
      makeAttempt('att-2', { rawAnswer: '99/100' }), // conflicting content for an existing id
      makeAttempt('att-3'), // new
    ];
    const merged = mergeAttempts(existing, incoming);
    expect(merged.added).toBe(1);
    expect(merged.duplicates).toBe(1);
    expect(merged.conflicts).toEqual(['att-2']);
    expect(merged.attempts.map((a) => a.id)).toEqual(['att-1', 'att-2', 'att-3']);
    expect(merged.attempts.find((a) => a.id === 'att-2')?.rawAnswer).toBe('11/12');
  });
});
