import { describe, expect, it } from 'vitest';
import { OBJECTIVES } from '../src/content/objectives';
import { type Exercise, type ExerciseSpec, type Objective } from '../src/content/schemas';
import { checkAnswerString } from '../src/core/equivalence';
import { RATIONAL_DOMAIN } from '../src/core/types';
import { generateExercises, generateTransferItem } from '../src/engines/variant';

function makeSpec(
  objectiveId: string,
  level: 1 | 2 | 3,
  seed: string,
  count = 4,
  allowNegatives = true,
): ExerciseSpec {
  const obj = OBJECTIVES.find((o) => o.id === objectiveId);
  if (!obj) throw new Error(`Unknown objective ${objectiveId}`);
  return {
    objectiveId,
    level,
    count,
    seed,
    allowNegatives,
    maxDenominator: 12,
    maxCoefficient: 6,
    representation: obj.supportedRepresentations[0],
    scaffolding: 'guided',
    mode: 'practice',
  };
}

/**
 * Independent oracle: re-derives the exact answer from the exercise's own
 * expression/params using the exact kernel, never from the stored answer key.
 */
function oracleVerdict(obj: Objective, ex: Exercise): string {
  const p = ex.params as Record<string, unknown>;
  if (obj.id === 'PCT.OF_QTY') {
    const expected = checkAnswerString(ex.answerKey, `${Number(p.pct)} * ${Number(p.whole)} / 100`, RATIONAL_DOMAIN);
    return expected.check.verdict;
  }
  if (obj.id === 'RAT.SCALE') {
    const expected = checkAnswerString(ex.answerKey, `${Number(p.newA)} * ${Number(p.b)} / ${Number(p.a)}`, RATIONAL_DOMAIN);
    return expected.check.verdict;
  }
  const fromKey = checkAnswerString(ex.answerKey, ex.expression, obj.domain).check.verdict;
  const fromDisplay = checkAnswerString(ex.answerDisplay, ex.expression, obj.domain).check.verdict;
  return fromKey === 'valid' && fromDisplay === 'valid' ? 'valid' : `key=${fromKey}/display=${fromDisplay}`;
}

describe('Variant generator oracle across all 11 objectives', () => {
  it('generates structurally complete items that satisfy an independent exact oracle', () => {
    let checked = 0;
    const failures: string[] = [];

    for (const obj of OBJECTIVES) {
      for (const level of obj.supportedLevels) {
        for (let s = 0; s < 3; s++) {
          for (const allowNegatives of [false, true]) {
            const seed = `oracle-${obj.id}-${s}`;
            const res = generateExercises(makeSpec(obj.id, level, seed, 4, allowNegatives));
            if (!res.ok) {
              failures.push(`${obj.id} L${level} ${seed} neg=${allowNegatives}: ${res.error.code}`);
              continue;
            }
            if (res.value.length !== 4) failures.push(`${obj.id} ${seed}: expected 4 items, got ${res.value.length}`);
            const ids = new Set(res.value.map((e) => e.id));
            if (ids.size !== res.value.length) failures.push(`${obj.id} ${seed}: duplicate exercise ids within a batch`);

            for (const ex of res.value) {
              checked += 1;
              const verdict = oracleVerdict(obj, ex);
              if (verdict !== 'valid') failures.push(`${obj.id} "${ex.expression}" key="${ex.answerKey}" → ${verdict}`);
              if (!ex.prompt || !ex.spokenExpression) failures.push(`${obj.id} "${ex.expression}": missing prompt or spoken expression`);
              if (!ex.answerDisplay) failures.push(`${obj.id} "${ex.expression}": missing answerDisplay`);
              if (!Array.isArray(ex.hints) || ex.hints.length === 0) failures.push(`${obj.id} "${ex.expression}": no hints`);
              if (!Array.isArray(ex.workedSteps) || ex.workedSteps.length === 0) failures.push(`${obj.id} "${ex.expression}": no worked steps`);
              if (typeof ex.seed !== 'string' || !ex.seed.startsWith(`${seed}:`)) {
                failures.push(`${obj.id} "${ex.expression}": seed mismatch (${ex.seed} vs ${seed}:index)`);
              }
              if (obj.id === 'FRA.ADD.UNLIKE' || obj.id === 'FRA.EQUIV') {
                if (!/^-?\d+\/\d+$/.test(ex.answerKey) && !/^-?\d+$/.test(ex.answerKey)) {
                  failures.push(`${obj.id} "${ex.expression}": answerKey not a rational "${ex.answerKey}"`);
                }
              }
            }
          }
        }
      }
    }

    expect(failures.slice(0, 15)).toEqual([]);
    // 11 objectives × 3 levels × 3 seeds × 2 sign settings × 4 items
    expect(checked).toBe(OBJECTIVES.length * 3 * 3 * 2 * 4);
  });

  it('is reproducible for the same seed and varies across seeds', () => {
    let differing = 0;
    for (const obj of OBJECTIVES) {
      const spec = makeSpec(obj.id, 2, `repro-${obj.id}`);
      const a = generateExercises(spec);
      const b = generateExercises(spec);
      if (!a.ok || !b.ok) throw new Error(`${obj.id}: expected generation to succeed`);
      expect(a.value.map((e) => [e.expression, e.answerKey, e.workedSteps])).toEqual(
        b.value.map((e) => [e.expression, e.answerKey, e.workedSteps]),
      );

      const c = generateExercises(makeSpec(obj.id, 2, `repro-${obj.id}-other`));
      if (!c.ok) throw new Error(`${obj.id}: expected generation to succeed`);
      const firstSeq = a.value.map((e) => e.expression).join('|');
      const otherSeq = c.value.map((e) => e.expression).join('|');
      if (firstSeq !== otherSeq) differing += 1;
    }
    // Most objectives draw from a space large enough that another seed changes output.
    expect(differing).toBeGreaterThanOrEqual(9);
  });

  it('soak: 1,100 seeded items validate and the constraint ceiling is respected', () => {
    let checked = 0;
    const failures: string[] = [];
    for (const obj of OBJECTIVES) {
      for (const seed of ['soak-a', 'soak-b', 'soak-c', 'soak-d', 'soak-e']) {
        const res = generateExercises(makeSpec(obj.id, 2, seed, 20));
        if (!res.ok) {
          failures.push(`${obj.id} ${seed}: ${res.error.code}`);
          continue;
        }
        if (res.value.length !== 20) failures.push(`${obj.id} ${seed}: expected 20 items`);
        const ids = new Set(res.value.map((e) => e.id));
        if (ids.size !== res.value.length) failures.push(`${obj.id} ${seed}: duplicate ids in soak batch`);
        for (const ex of res.value) {
          checked += 1;
          const verdict = oracleVerdict(obj, ex);
          if (verdict !== 'valid') failures.push(`${obj.id} "${ex.expression}" → ${verdict}`);
        }
      }
    }
    expect(failures.slice(0, 10)).toEqual([]);
    expect(checked).toBe(OBJECTIVES.length * 5 * 20);
  });

  it('fresh transfer items are distinct from the taught set and carry a transfer family', () => {
    for (const obj of OBJECTIVES) {
      const base = generateExercises(makeSpec(obj.id, 2, 'transfer-base'));
      if (!base.ok) throw new Error(`${obj.id}: base generation failed`);
      const seen = base.value.map((e) => e.expression);
      const fresh = generateTransferItem(obj.id, 2, seen, `transfer-${obj.id}`);
      expect(fresh, `${obj.id} should produce a transfer item`).not.toBeNull();
      if (!fresh) continue;
      expect(fresh.isTransfer).toBe(true);
      expect(fresh.transferFamily, `${obj.id} transfer family`).toBeTruthy();
      expect(seen).not.toContain(fresh.expression);
      expect(fresh.objectiveId).toBe(obj.id);
      if (obj.id !== 'PCT.OF_QTY' && obj.id !== 'RAT.SCALE') {
        expect(oracleVerdict(obj, fresh), `${obj.id} transfer "${fresh.expression}"`).toBe('valid');
      }
    }
  });

  it('rejects infeasible constraints for every objective without relaxing them', () => {
    for (const obj of OBJECTIVES) {
      const res = generateExercises({
        ...makeSpec(obj.id, 1, 'infeasible', 1),
        count: 500, // above the generator's safety ceiling of 100 items per request
      });
      expect(res.ok, `${obj.id} should reject an oversized request`).toBe(false);
    }
    const impossibleFractions = generateExercises({
      ...makeSpec('FRA.ADD.UNLIKE', 1, 'impossible'),
      count: 5,
      maxDenominator: 2,
    });
    expect(impossibleFractions.ok).toBe(false);
  });
});
