import { type Assignment, type AttemptRecord, type LocalProfile } from '../content/schemas';

/** Legacy synchronous localStorage key (pre-IndexedDB). Kept as a pre-migration backup. */
export const LEGACY_STORAGE_KEY = 'axiom.local.v1';

export type StoredWorkspace = {
  schemaVersion: 1;
  profile: LocalProfile | null;
  assignments: Assignment[];
  attempts: AttemptRecord[];
  updatedAt: string;
};

export function createEmptyWorkspace(): StoredWorkspace {
  return {
    schemaVersion: 1,
    profile: null,
    assignments: [],
    attempts: [],
    updatedAt: new Date().toISOString(),
  };
}

export function createRandomId(prefix: string): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return `${prefix}-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
