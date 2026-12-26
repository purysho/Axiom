import { describe, expect, it } from 'vitest';
import { type AttemptRecord, type Diagnosis } from '../src/content/schemas';
import { REVIEW_INTERVAL_DAYS, summariseObjectiveEvidence } from '../src/learning/evidence';

const DIAGNOSIS: Diagnosis = {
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

const T0 = Date.parse('2026-03-01T09:00:00.000Z');
const HOUR = 60 * 60 * 1000;

function attempt(id: string, atMs: number, overrides: Partial<AttemptRecord> = {}): AttemptRecord {
  return {
    id,
    assignmentId: 'asg-1',
    assignmentRevision: 1,
    exerciseId: `ex-${id}`,
    objectiveId: 'ALG.EQ.LINEAR',
    timestamp: new Date(atMs).toISOString(),
    rawAnswer: 'x = 4',
    workingLines: [],
    verdict: 'valid',
    hintsUsed: 0,
    probeResponses: [],
    diagnosis: DIAGNOSIS,
    isTransfer: false,
    ...overrides,
  };
}

describe('Evidence heuristics M0–M4 (pending educator calibration)', () => {
  it('reports M0 when there are no attempts and ignores syntax errors', () => {
    expect(summariseObjectiveEvidence('ALG.EQ.LINEAR', []).state).toBe('M0');
    const onlySyntax = summariseObjectiveEvidence('ALG.EQ.LINEAR', [
      attempt('a', T0, { verdict: 'syntax-error' }),
      attempt('b', T0 + HOUR, { verdict: 'syntax-error', objectiveId: 'OTHER' }),
    ]);
    expect(onlySyntax.state).toBe('M0');
    expect(onlySyntax.totalAttempts).toBe(0);
  });

  it('keeps supported practice at M1 and a single unassisted valid item at M2', () => {
    const hinted = summariseObjectiveEvidence('ALG.EQ.LINEAR', [attempt('a', T0, { hintsUsed: 1 })]);
    expect(hinted.state).toBe('M1');
    expect(hinted.unassistedValidCount).toBe(0);

    const unsimplified = summariseObjectiveEvidence('ALG.EQ.LINEAR', [attempt('a', T0, { unsimplifiedEquivalent: true })]);
    expect(unsimplified.state).toBe('M1');

    const one = summariseObjectiveEvidence('ALG.EQ.LINEAR', [attempt('a', T0), attempt('b', T0 + HOUR, { verdict: 'invalid' })]);
    expect(one.state).toBe('M2');
    expect(one.unassistedValidCount).toBe(1);
    expect(one.totalAttempts).toBe(2);
  });

  it('requires three unassisted valid items across two families OR one transfer for M3', () => {
    const sameFamily = summariseObjectiveEvidence('ALG.EQ.LINEAR', [
      attempt('a', T0, { transferFamily: 'fam-a' }),
      attempt('b', T0 + HOUR, { transferFamily: 'fam-a' }),
      attempt('c', T0 + 2 * HOUR, { transferFamily: 'fam-a' }),
    ]);
    expect(sameFamily.state).toBe('M2');
    expect(sameFamily.distinctFamilies).toBe(1);

    const twoFamilies = summariseObjectiveEvidence('ALG.EQ.LINEAR', [
      attempt('a', T0, { transferFamily: 'fam-a' }),
      attempt('b', T0 + HOUR, { transferFamily: 'fam-b' }),
      attempt('c', T0 + 2 * HOUR, { transferFamily: 'fam-a' }),
    ]);
    expect(twoFamilies.state).toBe('M3');

    const withTransfer = summariseObjectiveEvidence('ALG.EQ.LINEAR', [
      attempt('a', T0, { transferFamily: 'fam-a' }),
      attempt('b', T0 + HOUR, { transferFamily: 'fam-a' }),
      attempt('c', T0 + 2 * HOUR, { transferFamily: 'fam-a', isTransfer: true }),
    ]);
    expect(withTransfer.state).toBe('M3');
    expect(withTransfer.transferValidCount).toBe(1);
  });

  it('reaches M4 only with two fresh valid items at least 24h after the first qualifying attempt', () => {
    const base = [
      attempt('a', T0, { transferFamily: 'fam-a' }),
      attempt('b', T0 + HOUR, { transferFamily: 'fam-b' }),
      attempt('c', T0 + 2 * HOUR, { transferFamily: 'fam-a' }),
    ];
    const tooSoon = summariseObjectiveEvidence('ALG.EQ.LINEAR', [
      ...base,
      attempt('d', T0 + 20 * HOUR, { transferFamily: 'fam-a' }),
      attempt('e', T0 + 23 * HOUR, { transferFamily: 'fam-b' }),
    ], T0 + 30 * HOUR);
    expect(tooSoon.state).toBe('M3');

    const retained = summariseObjectiveEvidence('ALG.EQ.LINEAR', [
      ...base,
      attempt('d', T0 + 25 * HOUR, { transferFamily: 'fam-a' }),
      attempt('e', T0 + 26 * HOUR, { transferFamily: 'fam-b' }),
    ], T0 + 30 * HOUR);
    expect(retained.state).toBe('M4');
  });

  it('ignores future timestamps so a clock change cannot fabricate retention', () => {
    const future = [
      attempt('a', T0, { transferFamily: 'fam-a' }),
      attempt('b', T0 + HOUR, { transferFamily: 'fam-b' }),
      attempt('c', T0 + 2 * HOUR, { transferFamily: 'fam-a' }),
      attempt('d', T0 + 25 * HOUR, { transferFamily: 'fam-a' }),
      attempt('e', T0 + 26 * HOUR, { transferFamily: 'fam-b' }),
    ];
    // Evaluate at T0 + 3h: the two later items are in the future and must not count.
    const summary = summariseObjectiveEvidence('ALG.EQ.LINEAR', future, T0 + 3 * HOUR);
    expect(summary.state).toBe('M3');
  });

  it('honours teacher overrides with provenance and computes review dates from the interval ladder', () => {
    const overridden = summariseObjectiveEvidence('ALG.EQ.LINEAR', [
      attempt('a', T0, { verdict: 'invalid', teacherOverride: { verdict: 'valid', note: 'Accepted alternative method', at: new Date(T0 + HOUR).toISOString() } }),
    ], T0 + 2 * HOUR);
    expect(overridden.state).toBe('M2');
    expect(overridden.unassistedValidCount).toBe(1);
    expect(overridden.nextReviewDue).toBe(new Date(T0 + REVIEW_INTERVAL_DAYS[1] * 24 * HOUR).toISOString().slice(0, 10));

    const zero = summariseObjectiveEvidence('ALG.EQ.LINEAR', [attempt('a', T0, { verdict: 'invalid' })], T0 + HOUR);
    expect(zero.state).toBe('M1');
    expect(zero.nextReviewDue).toBe(new Date(T0 + REVIEW_INTERVAL_DAYS[0] * 24 * HOUR).toISOString().slice(0, 10));
  });
});
