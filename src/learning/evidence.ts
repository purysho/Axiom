import { type AttemptRecord, type EvidenceState } from '../content/schemas';

export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14] as const;

export type ObjectiveEvidenceSummary = {
  objectiveId: string;
  state: EvidenceState;
  stateLabel: string;
  totalAttempts: number;
  unassistedValidCount: number;
  distinctFamilies: number;
  transferValidCount: number;
  nextReviewDue: string | null;
  lastAttemptAt: string | null;
  note: string;
};

const STATE_LABELS: Record<EvidenceState, string> = {
  M0: 'Unassessed',
  M1: 'Supported',
  M2: 'Developing',
  M3: 'Independent',
  M4: 'Retained',
};

/**
 * Compute heuristic evidence states M0–M4 per objective (AX-F11 / §7.5).
 * Guards against clock anomalies: future timestamps never fabricate retention.
 */
export function summariseObjectiveEvidence(
  objectiveId: string,
  attempts: AttemptRecord[],
  nowMs = Date.now(),
): ObjectiveEvidenceSummary {
  const relevant = attempts
    .filter((a) => a.objectiveId === objectiveId && a.verdict !== 'syntax-error')
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  if (relevant.length === 0) {
    return {
      objectiveId,
      state: 'M0',
      stateLabel: STATE_LABELS.M0,
      totalAttempts: 0,
      unassistedValidCount: 0,
      distinctFamilies: 0,
      transferValidCount: 0,
      nextReviewDue: null,
      lastAttemptAt: null,
      note: 'No attempts recorded yet.',
    };
  }

  const effectiveValid = (a: AttemptRecord) =>
    a.teacherOverride?.verdict ? a.teacherOverride.verdict === 'valid' : a.verdict === 'valid';

  const unassistedValid = relevant.filter(
    (a) => effectiveValid(a) && a.hintsUsed === 0 && !a.unsimplifiedEquivalent,
  );
  const families = new Set(unassistedValid.map((a) => a.transferFamily ?? 'default'));
  const transferValid = unassistedValid.filter((a) => a.isTransfer);

  let state: EvidenceState = 'M1';
  if (unassistedValid.length >= 1) state = 'M2';
  if (unassistedValid.length >= 3 && (families.size >= 2 || transferValid.length >= 1)) {
    state = 'M3';
  }

  // Retention M4: at least 2 fresh unassisted valid items >= 24h after first M3-qualifying attempt,
  // ignoring any timestamps in the future (clock anomaly protection).
  const DAY_MS = 24 * 60 * 60 * 1000;
  const safeValidTimes = unassistedValid
    .map((a) => new Date(a.timestamp).getTime())
    .filter((t) => Number.isFinite(t) && t <= nowMs + 60_000);

  if (state === 'M3' && safeValidTimes.length >= 2) {
    const earliest = safeValidTimes[0];
    const laterCount = safeValidTimes.filter((t) => t - earliest >= DAY_MS).length;
    if (laterCount >= 2) {
      state = 'M4';
    }
  }

  // Latest attempt determines optional review date
  const latest = relevant[relevant.length - 1];
  const latestTime = new Date(latest.timestamp).getTime();
  let nextReviewDue: string | null = null;
  if (Number.isFinite(latestTime)) {
    const intervalIdx = state === 'M4' ? 3 : state === 'M3' ? 2 : state === 'M2' ? 1 : 0;
    const due = new Date(Math.min(latestTime, nowMs) + REVIEW_INTERVAL_DAYS[intervalIdx] * DAY_MS);
    nextReviewDue = due.toISOString().slice(0, 10);
  }

  const note =
    state === 'M4'
      ? 'Heuristic: retained across a 24h+ gap (pending educator calibration).'
      : state === 'M3'
      ? 'Independent on fresh items; optional delayed review scheduled.'
      : state === 'M2'
      ? 'Developing unassisted fluency; try a transfer problem.'
      : 'Supported practice stage—hints or follow-up recommended.';

  return {
    objectiveId,
    state,
    stateLabel: STATE_LABELS[state],
    totalAttempts: relevant.length,
    unassistedValidCount: unassistedValid.length,
    distinctFamilies: families.size,
    transferValidCount: transferValid.length,
    nextReviewDue,
    lastAttemptAt: latest.timestamp,
    note,
  };
}
