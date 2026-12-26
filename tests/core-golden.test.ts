import { describe, expect, it } from 'vitest';
import { checkAnswerString, checkStep } from '../src/core/equivalence';
import { solveLinearEquationAst } from '../src/core/normalise';
import { parseMath } from '../src/core/parser';
import { formatRational, makeRational } from '../src/core/rational';
import { LINEAR_DOMAIN, RATIONAL_DOMAIN } from '../src/core/types';
import { analyseWorkingSteps } from '../src/core/verify';
import { computeExactIntersection } from '../src/engines/plot';
import { generateExercises } from '../src/engines/variant';
import { analyseAttempt } from '../src/engines/misstep';

describe('Axiom golden core checks (AX-SRS-001 §12)', () => {
  it('checks exact rational and decimal arithmetic without floating-point drift', () => {
    expect(checkAnswerString('2/3 + 1/4', '11/12', RATIONAL_DOMAIN).check.verdict).toBe('valid');
    expect(checkAnswerString('3/7', '11/12', RATIONAL_DOMAIN).check.verdict).toBe('invalid');
    expect(checkAnswerString('0.1 + 0.2', '3/10', RATIONAL_DOMAIN).check.verdict).toBe('valid');
    expect(checkAnswerString('2^3', '8', RATIONAL_DOMAIN).check.verdict).toBe('valid');
    expect(checkAnswerString('1/0', '0', RATIONAL_DOMAIN).check.verdict).toBe('invalid');
  });

  it('rejects ambiguous implicit multiplication and preserves precedence', () => {
    const ambiguous = parseMath('1/2x');
    expect(ambiguous.ok).toBe(false);
    if (!ambiguous.ok) expect(ambiguous.error.code).toBe('AMBIGUOUS_IMPLICIT_MULT');

    // -2^2 is -(2^2) = -4 under the documented grammar
    expect(checkAnswerString('-2^2', '-4', RATIONAL_DOMAIN).check.verdict).toBe('valid');
    expect(checkAnswerString('2 + 3 * 4', '14', RATIONAL_DOMAIN).check.verdict).toBe('valid');
  });

  it('solves linear equations exactly and accepts both alternative paths', () => {
    expect(checkAnswerString('x = 4', '4(x + 3) = 28', LINEAR_DOMAIN).check.verdict).toBe('valid');
    expect(checkAnswerString('5', '3x + 6 = 21', LINEAR_DOMAIN).check.verdict).toBe('valid');

    // UC04 alternative reasoning: divide-first chain vs expand-first chain are both valid steps
    const divideFirst = analyseWorkingSteps('4(x + 3) = 28', ['x + 3 = 7', 'x = 4'], LINEAR_DOMAIN);
    expect(divideFirst.allValid).toBe(true);
    const expandFirst = analyseWorkingSteps('4(x + 3) = 28', ['4x + 12 = 28', '4x = 16', 'x = 4'], LINEAR_DOMAIN);
    expect(expandFirst.allValid).toBe(true);
  });

  it('classifies 0x = 0 as all-real and 0x = 1 as none', () => {
    const all = parseMath('0x = 0');
    if (!all.ok) throw new Error('expected parse');
    const solAll = solveLinearEquationAst(all.value);
    expect(solAll.ok && solAll.value.kind).toBe('all-real');

    const none = parseMath('0x = 1');
    if (!none.ok) throw new Error('expected parse');
    const solNone = solveLinearEquationAst(none.value);
    expect(solNone.ok && solNone.value.kind).toBe('none');
  });

  it('rejects multiply-by-zero transformation as non-equivalence-preserving', () => {
    const before = parseMath('4(x + 3) = 28');
    const after = parseMath('0 = 0');
    if (!before.ok || !after.ok) throw new Error('expected parse');
    const zeroTrap = checkStep(before.value, after.value, LINEAR_DOMAIN);
    expect(zeroTrap.verdict).toBe('invalid');
    expect(zeroTrap.reasonCode).toBe('NON_EQUIVALENT_MULTIPLY_BY_ZERO');
  });

  it('flags first error and propagated lines without double-counting (UC04)', () => {
    const trace = analyseWorkingSteps('4(x + 3) = 28', ['4x + 3 = 28', '4x = 25'], LINEAR_DOMAIN);
    expect(trace.firstInvalidIndex).toBe(0);
    expect(trace.steps[0].role).toBe('first-error');
    expect(trace.steps[1].role).toBe('propagated-consistent');
    expect(trace.propagatedCount).toBe(1);

    // Multiple independent errors are recorded separately
    const multi = analyseWorkingSteps('4(x + 3) = 28', ['4x + 3 = 28', '4x = 25', 'x = 7'], LINEAR_DOMAIN);
    expect(multi.firstInvalidIndex).toBe(0);
    expect(multi.independentErrorIndices).toEqual([2]);
  });

  it('computes exact graph intersection and parallel cases (Plot)', () => {
    const inter = computeExactIntersection(
      { m: makeRational(3), c: makeRational(6) },
      { m: makeRational(0), c: makeRational(21) },
    );
    expect(inter.kind).toBe('point');
    if (inter.kind === 'point') {
      expect(formatRational(inter.x)).toBe('5');
      expect(formatRational(inter.y)).toBe('21');
    }

    const parallel = computeExactIntersection(
      { m: makeRational(2), c: makeRational(1) },
      { m: makeRational(2), c: makeRational(5) },
    );
    expect(parallel.kind).toBe('parallel');

    const coincident = computeExactIntersection(
      { m: makeRational(2), c: makeRational(1) },
      { m: makeRational(2), c: makeRational(1) },
    );
    expect(coincident.kind).toBe('coincident');
  });

  it('never asserts a cause from a wrong answer alone and respects probes', () => {
    const gen = generateExercises({
      objectiveId: 'FRA.ADD.UNLIKE',
      level: 1,
      count: 1,
      seed: 'axiom-demo',
      allowNegatives: false,
      maxDenominator: 6,
      maxCoefficient: 4,
      representation: 'fraction-strips',
      scaffolding: 'guided',
      mode: 'practice',
    });
    if (!gen.ok) throw new Error('expected generation to succeed');
    const exercise = gen.value[0];

    // 3/7 on 2/3 + 1/4 -> candidate only, never supported
    const solo = analyseAttempt({ exercise, rawAnswer: '3/7', workingLines: [] });
    expect(solo.diagnosis.status).toBe('candidate');
    expect(solo.diagnosis.unknownRetained).toBe(true);

    // Discriminating probe supports or contradicts
    const probed = analyseAttempt({
      exercise,
      rawAnswer: '3/7',
      workingLines: [],
      probeResponses: [{ probeId: 'FRA.PROBE.ADD.01', optionId: 'opt-2-4', label: '2/4 (add tops and bottoms)' }],
    });
    expect(probed.diagnosis.status).toBe('supported');

    const contradicted = analyseAttempt({
      exercise,
      rawAnswer: '3/7',
      workingLines: [],
      probeResponses: [{ probeId: 'FRA.PROBE.ADD.01', optionId: 'opt-1', label: '1 whole' }],
    });
    expect(contradicted.diagnosis.candidates.some((c) => c.status === 'contradicted')).toBe(true);
  });

  it('rejects infeasible constraints without relaxing them (Variant)', () => {
    const infeasible = generateExercises({
      objectiveId: 'FRA.ADD.UNLIKE',
      level: 1,
      count: 5,
      seed: 'test',
      allowNegatives: false,
      maxDenominator: 2,
      maxCoefficient: 4,
      representation: 'fraction-strips',
      scaffolding: 'guided',
      mode: 'practice',
    });
    expect(infeasible.ok).toBe(false);
  });

  it('generates deterministic reproducible exercises for the same seed', () => {
    const spec = {
      objectiveId: 'ALG.EQ.LINEAR',
      level: 2 as const,
      count: 5,
      seed: 'repro-seed-1',
      allowNegatives: true,
      maxDenominator: 12,
      maxCoefficient: 6,
      representation: 'balance' as const,
      scaffolding: 'guided' as const,
      mode: 'practice' as const,
    };
    const a = generateExercises(spec);
    const b = generateExercises(spec);
    if (!a.ok || !b.ok) throw new Error('expected generation to succeed');
    expect(a.value.map((e) => e.expression)).toEqual(b.value.map((e) => e.expression));
    expect(a.value.map((e) => e.answerKey)).toEqual(b.value.map((e) => e.answerKey));
  });
});
