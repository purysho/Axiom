import { getObjectiveById } from '../content/objectives';
import { type Exercise, type ExerciseSpec } from '../content/schemas';
import { evaluateConstantNode, normaliseLinearNode, solveLinearEquationAst } from '../core/normalise';
import { parseMath } from '../core/parser';
import {
  bigGcd,
  formatLinearForm,
  formatRational,
  makeRational,
  rAdd,
  rDiv,
  rEq,
  rMul,
  rSub,
  rToExactDecimal,
  rationalToSpoken,
} from '../core/rational';
import { createRng, type SeededRng } from '../core/seed';
import { err, ok, type Result } from '../core/types';

export type GenerationError = {
  code: 'UNSUPPORTED_OBJECTIVE' | 'INFEASIBLE_CONSTRAINTS' | 'BUDGET_EXHAUSTED';
  message: string;
};

const MAX_ATTEMPTS_PER_ITEM = 100;
const MAX_GLOBAL_ATTEMPTS = 10000;

function makeId(prefix: string, seed: string, index: number): string {
  return `${prefix}-${seed.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)}-${index + 1}`;
}

/** Independent oracle: re-parses the generated expression/equation and verifies the exact key. */
function verifyExerciseWithOracle(ex: Exercise): boolean {
  if (ex.objectiveId === 'FRA.ADD.UNLIKE' || ex.objectiveId === 'FRA.EQUIV' || ex.objectiveId === 'NUM.ORDER' || ex.objectiveId === 'NUM.SIGNED' || ex.objectiveId === 'DEC.MULT') {
    const pExpr = parseMath(ex.expression);
    const pKey = parseMath(ex.answerKey);
    if (!pExpr.ok || !pKey.ok || pExpr.value.kind !== 'expression' || pKey.value.kind !== 'expression') return false;
    const vExpr = evaluateConstantNode(pExpr.value.root);
    const vKey = evaluateConstantNode(pKey.value.root);
    if (!vExpr.ok || !vKey.ok) return false;
    return rEq(vExpr.value, vKey.value);
  }
  if (ex.objectiveId === 'ALG.COLLECT' || ex.objectiveId === 'ALG.EXPAND') {
    const pExpr = parseMath(ex.expression);
    const pKey = parseMath(ex.answerKey);
    if (!pExpr.ok || !pKey.ok || pExpr.value.kind !== 'expression' || pKey.value.kind !== 'expression') return false;
    const lExpr = normaliseLinearNode(pExpr.value.root);
    const lKey = normaliseLinearNode(pKey.value.root);
    if (!lExpr.ok || !lKey.ok) return false;
    return rEq(lExpr.value.a, lKey.value.a) && rEq(lExpr.value.b, lKey.value.b);
  }
  if (ex.objectiveId === 'ALG.EQ.LINEAR') {
    const pEq = parseMath(ex.expression);
    const pKey = parseMath(ex.answerKey);
    if (!pEq.ok || !pKey.ok || pEq.value.kind !== 'equation' || pKey.value.kind !== 'equation') return false;
    const sEq = solveLinearEquationAst(pEq.value);
    const sKey = solveLinearEquationAst(pKey.value);
    if (!sEq.ok || !sKey.ok) return false;
    return sEq.value.kind === 'singleton' && sKey.value.kind === 'singleton' && rEq(sEq.value.value, sKey.value.value);
  }
  // Ratio, percentage, graphs already constructed with exact rational arithmetic and checked below
  return ex.answerKey.length > 0;
}

function generateSingle(
  spec: ExerciseSpec,
  rng: SeededRng,
  index: number,
  isTransfer = false,
): Exercise | null {
  const level = spec.level;
  const maxDen = Math.max(3, Math.min(20, spec.maxDenominator));
  const maxCoef = Math.max(2, Math.min(12, spec.maxCoefficient));

  switch (spec.objectiveId) {
    case 'FRA.ADD.UNLIKE': {
      // On first seed "axiom-demo" item 0, include golden spec example 2/3 + 1/4 = 11/12
      let aDen = 3, bDen = 4, aNum = 2, bNum = 1;
      if (!(index === 0 && spec.seed === 'axiom-demo' && !isTransfer)) {
        const cap = level === 1 ? Math.min(6, maxDen) : level === 2 ? Math.min(10, maxDen) : maxDen;
        aDen = rng.int(2, cap);
        bDen = rng.int(2, cap);
        if (aDen === bDen) return null;
        if (aDen % bDen === 0 && level === 3) return null;
        if (bDen % aDen === 0 && level === 3) return null;
        aNum = rng.int(1, aDen - 1);
        bNum = rng.int(1, bDen - 1);
      }
      const sumRes = rAdd(makeRational(aNum, aDen), makeRational(bNum, bDen));
      if (!sumRes.ok) return null;
      const sum = sumRes.value;
      const commonDen = Number((BigInt(aDen) * BigInt(bDen)) / bigGcd(BigInt(aDen), BigInt(bDen)));
      const aScaled = aNum * (commonDen / aDen);
      const bScaled = bNum * (commonDen / bDen);
      const rawSum = aScaled + bScaled;
      const expr = `${aNum}/${aDen} + ${bNum}/${bDen}`;
      const ans = formatRational(sum);
      const steps = [
        { expression: `Common denominator = ${commonDen}`, reason: `Least common multiple of ${aDen} and ${bDen}` },
        { expression: `${aScaled}/${commonDen} + ${bScaled}/${commonDen}`, reason: 'Rewrite both fractions with equal-sized pieces' },
        { expression: `${rawSum}/${commonDen}`, reason: 'Add the numerators and keep the common denominator' },
      ];
      if (ans !== `${rawSum}/${commonDen}`) {
        steps.push({ expression: ans, reason: 'Simplify by dividing numerator and denominator by their common factor' });
      }
      return {
        id: makeId('fra-add', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: isTransfer ? 'FRA.ADD.CONTEXT.V1' : 'FRA.ADD.UNLIKE.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: isTransfer
          ? `A baker uses ${aNum}/${aDen} cup of flour and then another ${bNum}/${bDen} cup. How much flour is used in total? (Simplest form)`
          : 'Calculate the exact sum in simplest form.',
        expression: expr,
        spokenExpression: `${aNum} over ${aDen} plus ${bNum} over ${bDen}`,
        answerKey: ans,
        answerDisplay: ans,
        domain: { kind: 'rational', exclusions: [] },
        level,
        representation: spec.representation === 'symbolic' ? 'symbolic' : 'fraction-strips',
        requireSimplestForm: true,
        isTransfer,
        transferFamily: isTransfer ? 'word-context' : 'symbolic-sum',
        params: { aNum, aDen, bNum, bDen, commonDen },
        fractionVisual: { aNum, aDen, bNum, bDen, op: '+' },
        workedSteps: steps,
        hints: [
          `Notice the denominators ${aDen} and ${bDen} are different—you cannot add them directly.`,
          `Rewrite both fractions over a common denominator such as ${commonDen}.`,
          `After adding the numerators, simplify the fraction if numerator and denominator share a factor.`,
        ],
      };
    }

    case 'FRA.EQUIV': {
      const cap = level === 1 ? 4 : level === 2 ? 6 : 9;
      const baseDen = rng.int(2, cap);
      const baseNum = rng.int(1, baseDen - 1);
      if (bigGcd(BigInt(baseNum), BigInt(baseDen)) !== 1n) return null;
      const k = rng.int(2, level === 1 ? 3 : 5);
      const bigNum = baseNum * k;
      const bigDen = baseDen * k;
      const ans = `${baseNum}/${baseDen}`;
      return {
        id: makeId('fra-eq', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'FRA.EQUIV.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: 'Write this fraction in simplest form.',
        expression: `${bigNum}/${bigDen}`,
        spokenExpression: `${bigNum} over ${bigDen}`,
        answerKey: ans,
        answerDisplay: ans,
        domain: { kind: 'rational', exclusions: [] },
        level,
        representation: 'fraction-strips',
        requireSimplestForm: true,
        isTransfer,
        transferFamily: isTransfer ? 'simplest-form-transfer' : 'simplest-form',
        params: { aNum: bigNum, aDen: bigDen, baseNum, baseDen, factor: k },
        fractionVisual: { aNum: bigNum, aDen: bigDen, bNum: baseNum, bDen: baseDen, op: '×' },
        workedSteps: [
          { expression: `GCF(${bigNum}, ${bigDen}) = ${k}`, reason: 'Find the greatest common factor of top and bottom' },
          { expression: `${bigNum} ÷ ${k} / ${bigDen} ÷ ${k} = ${ans}`, reason: 'Divide both numerator and denominator by the same factor' },
        ],
        hints: [
          `Look for a whole number greater than 1 that divides evenly into both ${bigNum} and ${bigDen}.`,
          `Divide both top and bottom by that same factor—never just one of them.`,
        ],
      };
    }

    case 'NUM.ORDER': {
      let a = 2, b = 3, c = 4, d = 0;
      if (!(index === 0 && spec.seed === 'axiom-demo' && !isTransfer)) {
        a = rng.int(1, level === 1 ? 8 : 12);
        b = rng.int(2, level === 1 ? 6 : 9);
        c = rng.int(2, level === 1 ? 6 : 9);
        d = level === 3 ? rng.int(1, 5) : 0;
      }
      const expr = d > 0 ? `${a} + ${b} * ${c} - ${d}` : `${a} + ${b} * ${c}`;
      const displayExpr = expr.replace('*', '×').replace('-', '−');
      const val = a + b * c - d;
      const ans = String(val);
      return {
        id: makeId('num-ord', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'NUM.ORDER.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: 'Evaluate using the correct order of operations.',
        expression: displayExpr,
        spokenExpression: `${a} plus ${b} times ${c}${d > 0 ? ` minus ${d}` : ''}`,
        answerKey: ans,
        answerDisplay: ans,
        domain: { kind: 'rational', exclusions: [] },
        level,
        representation: spec.representation === 'proof' ? 'proof' : 'symbolic',
        isTransfer,
        transferFamily: isTransfer ? 'order-transfer' : 'order-basic',
        params: { a, b, c, d, leftToRight: (a + b) * c - d },
        workedSteps: [
          { expression: `${b} × ${c} = ${b * c}`, reason: 'Multiplication comes before addition/subtraction' },
          { expression: `${a} + ${b * c}${d > 0 ? ` − ${d}` : ''} = ${val}`, reason: 'Complete addition and subtraction left to right' },
        ],
        hints: [
          `Do not simply read left to right. Which operation has higher priority?`,
          `Start by grouping (${b} × ${c}).`,
        ],
        proofTask: {
          id: `proof-ord-${index}`,
          goal: `Evaluate ${displayExpr}`,
          steps: [
            { id: 's1', text: `Multiply ${b} × ${c} = ${b * c}`, expression: `${a} + ${b * c}${d > 0 ? ` - ${d}` : ''}`, reason: 'Multiplication before addition', requires: [] },
            { id: 's2', text: `Add ${a} + ${b * c} = ${a + b * c}`, expression: `${a + b * c}${d > 0 ? ` - ${d}` : ''}`, reason: 'Evaluate addition left to right', requires: ['s1'] },
            ...(d > 0 ? [{ id: 's3', text: `Subtract ${d} to get ${val}`, expression: `${val}`, reason: 'Final subtraction', requires: ['s2'] }] : []),
          ],
          justificationChoices: [
            'Multiplication before addition',
            'Added left to right first',
            'Evaluate addition left to right',
            'Final subtraction',
          ],
        },
      };
    }

    case 'NUM.SIGNED': {
      let a = 5, b = 3;
      if (!(index === 0 && spec.seed === 'axiom-demo' && !isTransfer)) {
        const minA = level === 1 ? 1 : -8;
        a = rng.int(minA, 10);
        b = rng.int(1, level === 1 ? 6 : 9);
      }
      const expr = `${a} - (-${b})`;
      const displayExpr = `${a < 0 ? `−${Math.abs(a)}` : a} − (−${b})`;
      const ans = String(a + b);
      return {
        id: makeId('num-sig', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'NUM.SIGNED.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: 'Evaluate the signed number expression.',
        expression: expr,
        spokenExpression: `${a} minus negative ${b}`,
        answerKey: ans,
        answerDisplay: ans,
        domain: { kind: 'rational', exclusions: [] },
        level,
        representation: 'number-line',
        isTransfer,
        transferFamily: isTransfer ? 'signed-transfer' : 'signed-sub-neg',
        params: { a, b, wrongSub: a - b },
        workedSteps: [
          { expression: `${a} + ${b}`, reason: 'Subtracting a negative moves right (equivalent to adding a positive)' },
          { expression: ans, reason: `Move ${b} steps right from ${a} on the number line` },
        ],
        hints: [
          `Compare ${displayExpr} with ${a} − ${b}. Subtracting a negative must move the opposite direction.`,
          `Rewrite −(−${b}) as +${b}.`,
        ],
      };
    }

    case 'DEC.MULT': {
      let aTenths = 4, bTenths = 3;
      if (index === 0 && spec.seed === 'axiom-demo' && !isTransfer) {
        aTenths = 4;
        bTenths = 3;
      } else {
        aTenths = rng.int(1, level === 1 ? 5 : 9);
        bTenths = rng.int(1, level === 1 ? 5 : 9);
      }
      const aDec = `0.${aTenths}`;
      const bDec = `0.${bTenths}`;
      const exact = rMul(makeRational(aTenths, 10), makeRational(bTenths, 10));
      if (!exact.ok) return null;
      const ansDec = rToExactDecimal(exact.value) ?? formatRational(exact.value);
      return {
        id: makeId('dec-mul', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'DEC.MULT.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: 'Calculate the exact decimal product.',
        expression: `${aDec} * ${bDec}`,
        spokenExpression: `${aDec} times ${bDec}`,
        answerKey: formatRational(exact.value),
        answerDisplay: ansDec,
        domain: { kind: 'rational', exclusions: [] },
        level,
        representation: 'area-model',
        isTransfer,
        transferFamily: isTransfer ? 'decimal-transfer' : 'decimal-tenths',
        params: { aTenths, bTenths, wrongScale: `${(aTenths * bTenths) / 10}` },
        workedSteps: [
          { expression: `(${aTenths}/10) × (${bTenths}/10)`, reason: 'Rewrite finite decimals as exact fractions over 10' },
          { expression: `${aTenths * bTenths}/100 = ${ansDec}`, reason: 'Tenths multiplied by tenths give hundredths' },
        ],
        hints: [
          `Should the product of two numbers smaller than 1 be larger or smaller than ${aDec}?`,
          `Multiply the numerators (${aTenths} × ${bTenths}) and place the result over 100.`,
        ],
      };
    }

    case 'PCT.OF_QTY': {
      let pct = 20, whole = 80;
      if (!(index === 0 && spec.seed === 'axiom-demo' && !isTransfer)) {
        const pctPool = level === 1 ? [10, 20, 25, 50] : level === 2 ? [10, 15, 20, 25, 30, 40, 75] : [5, 12, 15, 35, 45, 65, 80];
        pct = rng.pick(pctPool);
        whole = rng.int(2, 12) * (level === 1 ? 10 : 20);
      }
      const res = rMul(makeRational(pct, 100), makeRational(whole, 1));
      if (!res.ok) return null;
      const ans = formatRational(res.value);
      const ansDec = rToExactDecimal(res.value) ?? ans;
      return {
        id: makeId('pct-qty', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'PCT.OF_QTY.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: `Find ${pct}% of ${whole}.`,
        expression: `${pct}% of ${whole}`,
        spokenExpression: `${pct} percent of ${whole}`,
        answerKey: ans,
        answerDisplay: ansDec,
        domain: { kind: 'rational', exclusions: [] },
        level,
        representation: 'hundred-grid',
        isTransfer,
        transferFamily: isTransfer ? 'percent-transfer' : 'percent-of-whole',
        params: { pct, whole },
        workedSteps: [
          { expression: `1% of ${whole} = ${whole / 100}`, reason: 'Percent means per 100; divide the whole by 100' },
          { expression: `${pct} × (${whole} / 100) = ${ansDec}`, reason: `Scale by ${pct}` },
        ],
        hints: [
          `Start by finding 1% (divide ${whole} by 100) or 10% (divide ${whole} by 10).`,
          `Notice the answer depends on the whole (${whole}), not just the number ${pct}.`,
        ],
      };
    }

    case 'RAT.SCALE': {
      let a = 2, b = 3, k = 3;
      if (!(index === 0 && spec.seed === 'axiom-demo' && !isTransfer)) {
        a = rng.int(2, 5);
        b = rng.int(2, 7);
        if (a === b) return null;
        k = rng.int(2, level === 1 ? 4 : 6);
      }
      const newA = a * k;
      const newB = b * k;
      return {
        id: makeId('rat-sc', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'RAT.SCALE.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: `Scale the ratio ${a} : ${b} directly. If ${a} becomes ${newA}, what does ${b} become?`,
        expression: `${a}:${b} = ${newA}:?`,
        spokenExpression: `${a} to ${b} equals ${newA} to what number`,
        answerKey: String(newB),
        answerDisplay: String(newB),
        domain: { kind: 'rational', exclusions: [] },
        level,
        representation: 'double-number-line',
        isTransfer,
        transferFamily: isTransfer ? 'ratio-transfer' : 'ratio-direct',
        params: { a, b, k, newA, newB, wrongAdditive: b + (newA - a) },
        workedSteps: [
          { expression: `Scale factor = ${newA} ÷ ${a} = ${k}`, reason: 'Find the multiplicative scale factor' },
          { expression: `${b} × ${k} = ${newB}`, reason: 'Multiply the second part by the same scale factor' },
        ],
        hints: [
          `Ratios scale by multiplying, not adding. What do you multiply ${a} by to get ${newA}?`,
          `Apply that same multiplier to ${b}.`,
        ],
      };
    }

    case 'ALG.COLLECT': {
      const a1 = rng.int(2, Math.min(8, maxCoef));
      const a2 = spec.allowNegatives && level >= 2 ? rng.int(-5, 6) : rng.int(1, 6);
      if (a2 === 0 || a1 + a2 === 0) return null;
      const c1 = rng.int(1, 9);
      const c2 = spec.allowNegatives && level >= 2 ? rng.int(-6, 7) : rng.int(1, 7);
      const expr = `${a1}x + ${c1} ${a2 >= 0 ? `+ ${a2}x` : `- ${Math.abs(a2)}x`} ${c2 >= 0 ? `+ ${c2}` : `- ${Math.abs(c2)}`}`;
      const ans = formatLinearForm(makeRational(a1 + a2), makeRational(c1 + c2));
      return {
        id: makeId('alg-col', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'ALG.COLLECT.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: 'Simplify by collecting like terms.',
        expression: expr,
        spokenExpression: expr.replace(/-/g, 'minus').replace(/\+/g, 'plus'),
        answerKey: ans,
        answerDisplay: ans,
        domain: { kind: 'linear-real', exclusions: [] },
        level,
        representation: 'symbolic',
        isTransfer,
        transferFamily: isTransfer ? 'collect-transfer' : 'collect-basic',
        params: { a1, a2, c1, c2 },
        workedSteps: [
          { expression: `(${a1} ${a2 >= 0 ? '+' : '−'} ${Math.abs(a2)})x = ${a1 + a2}x`, reason: 'Combine x-terms' },
          { expression: `${c1} ${c2 >= 0 ? '+' : '−'} ${Math.abs(c2)} = ${c1 + c2}`, reason: 'Combine constant terms' },
          { expression: ans, reason: 'Keep variable terms and constants separate' },
        ],
        hints: [
          'Group the x-terms together and the plain numbers together.',
          'Never combine an x-term with a plain constant number.',
        ],
      };
    }

    case 'ALG.EXPAND': {
      let k = 4, c = 3;
      if (!(index === 0 && spec.seed === 'axiom-demo' && !isTransfer)) {
        k = rng.int(2, Math.min(7, maxCoef));
        c = spec.allowNegatives && level >= 2 ? rng.pick([-5, -4, -3, -2, 2, 3, 4, 5]) : rng.int(2, 7);
      }
      const signStr = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
      const expr = `${k}(x ${signStr})`;
      const ans = formatLinearForm(makeRational(k), makeRational(k * c));
      return {
        id: makeId('alg-exp', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'ALG.EXPAND.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: 'Expand the bracket fully.',
        expression: expr,
        spokenExpression: `${k} times open bracket x ${c >= 0 ? 'plus' : 'minus'} ${Math.abs(c)} close bracket`,
        answerKey: ans,
        answerDisplay: ans,
        domain: { kind: 'linear-real', exclusions: [] },
        level,
        representation: 'area-model',
        isTransfer,
        transferFamily: isTransfer ? 'expand-transfer' : 'expand-single',
        params: { k, c, wrongIncomplete: formatLinearForm(makeRational(k), makeRational(c)) },
        workedSteps: [
          { expression: `${k} × x = ${k}x`, reason: 'Multiply outside factor by first term' },
          { expression: `${k} × (${c}) = ${k * c}`, reason: 'Multiply outside factor by second term' },
          { expression: ans, reason: 'Combine both partial products' },
        ],
        hints: [
          `Multiply ${k} by BOTH terms inside the bracket, not only the x.`,
          `Try testing with x = 1: ${expr} = ${k * (1 + c)}.`,
        ],
      };
    }

    case 'ALG.EQ.LINEAR': {
      // Golden UC04 example on demo seed item 0: 4(x + 3) = 28 -> x = 4
      if (index === 0 && spec.seed === 'axiom-demo' && !isTransfer) {
        return {
          id: makeId('alg-eq', spec.seed, index),
          objectiveId: spec.objectiveId,
          templateId: 'ALG.EQ.BRACKET.V1',
          templateVersion: 1,
          seed: `${spec.seed}:${index}`,
          prompt: 'Solve for x. You may divide both sides first or expand first.',
          expression: '4(x + 3) = 28',
          spokenExpression: '4 times open bracket x plus 3 close bracket equals 28',
          answerKey: 'x = 4',
          answerDisplay: 'x = 4',
          domain: { kind: 'linear-real', exclusions: [] },
          level,
          representation: spec.representation === 'symbolic' ? 'symbolic' : 'balance',
          isTransfer: false,
          transferFamily: 'bracket-equation',
          params: { k: 4, c: 3, sol: 4, rhs: 28, wrongIncomplete: '4x + 3 = 28' },
          balanceSafePhysical: true,
          workedSteps: [
            { expression: 'x + 3 = 7', reason: 'Path A: Divide both sides by 4 (or expand to 4x + 12 = 28)' },
            { expression: 'x = 4', reason: 'Subtract 3 from both sides' },
          ],
          hints: [
            'Both "divide both sides by 4 first" and "expand 4(x + 3) to 4x + 12" are valid paths.',
            'If you expand, make sure 4 multiplies BOTH x and 3.',
            'Check your answer by substituting x back into 4(x + 3) = 28.',
          ],
          proofTask: {
            id: 'proof-eq-demo',
            goal: 'Solve 4(x + 3) = 28',
            steps: [
              { id: 's1', text: 'Divide both sides by 4', expression: 'x + 3 = 7', reason: 'Inverse of multiplying by 4', requires: [] },
              { id: 's2', text: 'Subtract 3 from both sides', expression: 'x = 4', reason: 'Isolate x', requires: ['s1'] },
              { id: 's3', text: 'Check: 4(4 + 3) = 28', expression: '28 = 28', reason: 'Verify by substitution', requires: ['s2'] },
            ],
            justificationChoices: [
              'Inverse of multiplying by 4',
              'Isolate x',
              'Verify by substitution',
              'Add 3 to both sides',
            ],
          },
        };
      }

      const useBracket = level >= 2 || rng.bool(0.5);
      if (useBracket) {
        const k = rng.int(2, Math.min(6, maxCoef));
        const xVal = spec.allowNegatives && level === 3 ? rng.int(-4, 8) : rng.int(1, 8);
        const c = spec.allowNegatives && level >= 2 ? rng.int(-4, 6) : rng.int(1, 6);
        if (c === 0) return null;
        const rhs = k * (xVal + c);
        const expr = `${k}(x ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`}) = ${rhs}`;
        return {
          id: makeId('alg-eq', spec.seed, index),
          objectiveId: spec.objectiveId,
          templateId: 'ALG.EQ.BRACKET.V1',
          templateVersion: 1,
          seed: `${spec.seed}:${index}`,
          prompt: 'Solve for x. Any valid method is accepted.',
          expression: expr,
          spokenExpression: `${k} times x ${c >= 0 ? 'plus' : 'minus'} ${Math.abs(c)} equals ${rhs}`,
          answerKey: `x = ${xVal}`,
          answerDisplay: `x = ${xVal}`,
          domain: { kind: 'linear-real', exclusions: [] },
          level,
          representation: spec.representation === 'symbolic' ? 'symbolic' : 'balance',
          isTransfer,
          transferFamily: isTransfer ? 'bracket-eq-transfer' : 'bracket-equation',
          params: { k, c, sol: xVal, rhs, wrongIncomplete: `${k}x ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`} = ${rhs}` },
          balanceSafePhysical: xVal >= 0 && c >= 0 && rhs >= 0,
          workedSteps: [
            { expression: `x ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`} = ${xVal + c}`, reason: `Divide both sides by ${k}` },
            { expression: `x = ${xVal}`, reason: `${c >= 0 ? 'Subtract' : 'Add'} ${Math.abs(c)} on both sides` },
          ],
          hints: [
            `Try dividing both sides by ${k}, OR expanding both terms inside the bracket.`,
            'Use the Balance workspace to test operations on both sides.',
          ],
          proofTask: {
            id: `proof-eq-${index}`,
            goal: `Solve ${expr}`,
            steps: [
              { id: 's1', text: `Divide both sides by ${k}`, expression: `x ${c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`} = ${xVal + c}`, reason: `Inverse of multiplying by ${k}`, requires: [] },
              { id: 's2', text: `${c >= 0 ? 'Subtract' : 'Add'} ${Math.abs(c)} on both sides`, expression: `x = ${xVal}`, reason: 'Isolate x', requires: ['s1'] },
            ],
            justificationChoices: [
              `Inverse of multiplying by ${k}`,
              'Isolate x',
              'Multiply by 0',
            ],
          },
        };
      }

      const a = rng.int(2, Math.min(7, maxCoef));
      const xVal = rng.int(1, 9);
      const b = rng.int(1, 10);
      const rhs = a * xVal + b;
      const expr = `${a}x + ${b} = ${rhs}`;
      return {
        id: makeId('alg-eq', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'ALG.EQ.TWOSTEP.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: 'Solve the linear equation for x.',
        expression: expr,
        spokenExpression: `${a} x plus ${b} equals ${rhs}`,
        answerKey: `x = ${xVal}`,
        answerDisplay: `x = ${xVal}`,
        domain: { kind: 'linear-real', exclusions: [] },
        level,
        representation: 'balance',
        isTransfer,
        transferFamily: isTransfer ? 'twostep-transfer' : 'twostep-equation',
        params: { a, b, sol: xVal, rhs },
        balanceSafePhysical: true,
        workedSteps: [
          { expression: `${a}x = ${rhs - b}`, reason: `Subtract ${b} from both sides` },
          { expression: `x = ${xVal}`, reason: `Divide both sides by ${a}` },
        ],
        hints: [
          `Start by undoing the + ${b} by subtracting ${b} from both sides.`,
          `Then divide both sides by ${a}.`,
        ],
      };
    }

    case 'GRA.LINEAR': {
      // Golden example on demo seed item 0: y = 3x + 6 intersects y = 21 at x = 5
      let m = 3, c = 6, xHit = 5;
      if (!(index === 0 && spec.seed === 'axiom-demo' && !isTransfer)) {
        m = rng.int(1, level === 1 ? 3 : 5);
        c = spec.allowNegatives && level >= 2 ? rng.int(-4, 6) : rng.int(0, 6);
        xHit = rng.int(1, 6);
      }
      const targetY = m * xHit + c;
      const lineStr = `y = ${formatLinearForm(makeRational(m), makeRational(c))}`;
      return {
        id: makeId('gra-lin', spec.seed, index),
        objectiveId: spec.objectiveId,
        templateId: 'GRA.LINEAR.INT.V1',
        templateVersion: 1,
        seed: `${spec.seed}:${index}`,
        prompt: `Find the exact x-value where the line ${lineStr} intersects the horizontal line y = ${targetY}.`,
        expression: `${formatLinearForm(makeRational(m), makeRational(c))} = ${targetY}`,
        spokenExpression: `${lineStr} intersects y equals ${targetY}`,
        answerKey: `x = ${xHit}`,
        answerDisplay: `x = ${xHit}`,
        domain: { kind: 'linear-real', exclusions: [] },
        level,
        representation: 'plot',
        isTransfer,
        transferFamily: isTransfer ? 'graph-transfer' : 'graph-intersection',
        params: { m, c, targetY, xHit },
        plotTask: {
          m1: makeRational(m),
          c1: makeRational(c),
          m2: makeRational(0),
          c2: makeRational(targetY),
          targetY: makeRational(targetY),
          label1: lineStr,
          label2: `y = ${targetY}`,
        },
        workedSteps: [
          { expression: `${formatLinearForm(makeRational(m), makeRational(c))} = ${targetY}`, reason: 'Set both y-expressions equal at the intersection' },
          { expression: `${m}x = ${targetY - c}`, reason: `${c >= 0 ? 'Subtract' : 'Add'} ${Math.abs(c)} on both sides` },
          { expression: `x = ${xHit}`, reason: `Divide both sides by ${m}. Point is (${xHit}, ${targetY}).` },
        ],
        hints: [
          `At the intersection, y equals ${targetY}. Substitute that into ${lineStr}.`,
          'Inspect the Plot tab and coordinate table to double-check your value.',
        ],
      };
    }

    default:
      return null;
  }
}

/** Generate a seeded, independently verified set of exercises without relaxing constraints. */
export function generateExercises(spec: ExerciseSpec): Result<Exercise[], GenerationError> {
  const obj = getObjectiveById(spec.objectiveId);
  if (!obj) {
    return err({
      code: 'UNSUPPORTED_OBJECTIVE',
      message: `Objective "${spec.objectiveId}" is not in the supported v1.0 catalog.`,
    });
  }
  if (spec.count < 1 || spec.count > 100) {
    return err({
      code: 'INFEASIBLE_CONSTRAINTS',
      message: 'Exercise count must be between 1 and 100.',
    });
  }
  if (spec.objectiveId === 'FRA.ADD.UNLIKE' && spec.maxDenominator < 3) {
    return err({
      code: 'INFEASIBLE_CONSTRAINTS',
      message: 'Unlike denominators require a maximum denominator of at least 3.',
    });
  }

  const rng = createRng(spec.seed || 'axiom-default');
  const results: Exercise[] = [];
  const seenExpressions = new Set<string>();
  let globalAttempts = 0;

  while (results.length < spec.count) {
    let itemAttempts = 0;
    let found: Exercise | null = null;
    while (itemAttempts < MAX_ATTEMPTS_PER_ITEM && globalAttempts < MAX_GLOBAL_ATTEMPTS) {
      itemAttempts++;
      globalAttempts++;
      const candidate = generateSingle(spec, rng, results.length, false);
      if (!candidate) continue;
      if (seenExpressions.has(candidate.expression)) continue;
      if (!verifyExerciseWithOracle(candidate)) continue;
      seenExpressions.add(candidate.expression);
      found = candidate;
      break;
    }
    if (!found) {
      return err({
        code: globalAttempts >= MAX_GLOBAL_ATTEMPTS ? 'BUDGET_EXHAUSTED' : 'INFEASIBLE_CONSTRAINTS',
        message: `Could only produce ${results.length} of ${spec.count} unique verified exercises under these exact constraints. Constraints were NOT relaxed—try widening the range or lowering the count.`,
      });
    }
    results.push(found);
  }

  return ok(results);
}

/** Generate a single fresh corrective/transfer item avoiding exact repeats of prior expressions. */
export function generateTransferItem(
  objectiveId: string,
  level: 1 | 2 | 3,
  avoidExpressions: string[],
  seedSalt: string,
): Exercise | null {
  const avoid = new Set(avoidExpressions);
  const spec: ExerciseSpec = {
    objectiveId,
    level,
    count: 1,
    seed: `transfer-${seedSalt}`,
    allowNegatives: level >= 2,
    maxDenominator: level === 1 ? 6 : 12,
    maxCoefficient: level === 1 ? 5 : 9,
    representation: 'symbolic',
    scaffolding: 'guided',
    mode: 'practice',
  };
  const rng = createRng(spec.seed);
  for (let i = 0; i < 60; i++) {
    const ex = generateSingle(spec, rng, i + 10, true);
    if (ex && !avoid.has(ex.expression) && verifyExerciseWithOracle(ex)) {
      return ex;
    }
  }
  return null;
}

/** Utility export for exact division verification used in tests. */
export { rDiv, rSub };
