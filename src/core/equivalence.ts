import { normaliseLinearNode, solveLinearEquationAst } from './normalise';
import { extractLiteralFraction, parseMath } from './parser';
import { bigGcd, formatLinearForm, formatRational, rEq, rIsZero } from './rational';
import { type Ast, type Check, type Domain, type SolutionSet } from './types';

function solutionSetEqual(a: SolutionSet, b: SolutionSet): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'singleton' && b.kind === 'singleton') {
    return rEq(a.value, b.value);
  }
  return true;
}

function formatSolutionSet(s: SolutionSet): string {
  switch (s.kind) {
    case 'singleton':
      return `x = ${formatRational(s.value)}`;
    case 'all-real':
      return 'all real values';
    case 'none':
      return 'no solution';
  }
}

/** Check mathematical equivalence between two parsed ASTs within a declared domain. */
export function equivalent(a: Ast, b: Ast, _domain: Domain): Check {
  if (a.kind !== b.kind) {
    return {
      verdict: 'invalid',
      reasonCode: 'KIND_MISMATCH',
      evidence: [`left=${a.kind}`, `right=${b.kind}`],
      message: 'One entry is an equation and the other is an expression.',
    };
  }

  if (a.kind === 'expression' && b.kind === 'expression') {
    const la = normaliseLinearNode(a.root);
    const lb = normaliseLinearNode(b.root);
    if (!la.ok || !lb.ok) {
      const errCode = !la.ok ? la.error.code : (!lb.ok ? lb.error.code : 'UNKNOWN');
      if (errCode === 'DIVISION_BY_ZERO') {
        return {
          verdict: 'invalid',
          reasonCode: 'DIVISION_BY_ZERO',
          evidence: [a.raw, b.raw],
          message: 'Division by zero is undefined.',
        };
      }
      return {
        verdict: 'unknown',
        reasonCode: `OUT_OF_DOMAIN_${errCode}`,
        evidence: [(!la.ok ? la.error.message : (!lb.ok ? lb.error.message : 'Unsupported'))],
        message: 'This expression is outside the supported exact linear/rational domain.',
      };
    }

    const eq = rEq(la.value.a, lb.value.a) && rEq(la.value.b, lb.value.b);
    return {
      verdict: eq ? 'valid' : 'invalid',
      reasonCode: eq ? 'EXACT_EQUIVALENT' : 'VALUE_MISMATCH',
      evidence: [
        `before=${formatLinearForm(la.value.a, la.value.b)}`,
        `after=${formatLinearForm(lb.value.a, lb.value.b)}`,
      ],
      message: eq
        ? 'Equivalent under exact rational/linear simplification.'
        : `These do not have the same exact value (${formatLinearForm(la.value.a, la.value.b)} ≠ ${formatLinearForm(lb.value.a, lb.value.b)}).`,
    };
  }

  // Equation vs equation: compare exact solution sets
  const sa = solveLinearEquationAst(a);
  const sb = solveLinearEquationAst(b);
  if (!sa.ok || !sb.ok) {
    const errCode = !sa.ok ? sa.error.code : (!sb.ok ? sb.error.code : 'UNKNOWN');
    if (errCode === 'DIVISION_BY_ZERO') {
      return {
        verdict: 'invalid',
        reasonCode: 'DIVISION_BY_ZERO',
        evidence: [a.raw, b.raw],
        message: 'Division by zero is undefined.',
      };
    }
    return {
      verdict: 'unknown',
      reasonCode: `OUT_OF_DOMAIN_${errCode}`,
      evidence: [(!sa.ok ? sa.error.message : (!sb.ok ? sb.error.message : 'Unsupported'))],
      message: 'This equation is outside the supported exact linear domain.',
    };
  }

  const same = solutionSetEqual(sa.value, sb.value);
  return {
    verdict: same ? 'valid' : 'invalid',
    reasonCode: same ? 'SAME_SOLUTION_SET' : 'DIFFERENT_SOLUTION_SET',
    evidence: [
      `before={${formatSolutionSet(sa.value)}}`,
      `after={${formatSolutionSet(sb.value)}}`,
    ],
    message: same
      ? `Both equations have the same solution (${formatSolutionSet(sa.value)}).`
      : `Solution set changed from ${formatSolutionSet(sa.value)} to ${formatSolutionSet(sb.value)}.`,
  };
}

/** Check whether a raw string matches a canonical rational in simplest fraction form. */
export function checkSimplestForm(rawInput: string): { isSimplest: boolean; reason?: string } {
  const parsed = parseMath(rawInput);
  if (!parsed.ok || parsed.value.kind !== 'expression') {
    return { isSimplest: false, reason: 'Could not inspect fraction form.' };
  }
  const frac = extractLiteralFraction(parsed.value.root);
  if (!frac) {
    return { isSimplest: true }; // integer or decimal handled elsewhere
  }
  if (frac.den === 0n) return { isSimplest: false, reason: 'Denominator cannot be zero.' };
  if (frac.den < 0n) return { isSimplest: false, reason: 'Move the negative sign to the numerator or front.' };
  if (frac.den === 1n) return { isSimplest: false, reason: 'This simplifies to a whole number.' };
  const g = bigGcd(frac.num, frac.den);
  if (g > 1n) {
    return { isSimplest: false, reason: `Numerator and denominator share a common factor of ${g.toString()}.` };
  }
  return { isSimplest: true };
}

/**
 * Validate a single transition step between `before` and `after`.
 * Distinguishes equation equivalence from expression equality and detects
 * invalid transformations such as multiplying both sides by 0 (0 = 0).
 */
export function checkStep(before: Ast, after: Ast, domain: Domain): Check {
  if (before.kind === 'equation' && after.kind === 'equation') {
    const sb = solveLinearEquationAst(before);
    const sa = solveLinearEquationAst(after);
    if (!sb.ok || !sa.ok) {
      return equivalent(before, after, domain);
    }
    // Trap: multiplying an equation with a unique solution by 0 yields 0=0 (all-real), NOT equivalence-preserving.
    if (sb.value.kind === 'singleton' && sa.value.kind === 'all-real') {
      return {
        verdict: 'invalid',
        reasonCode: 'NON_EQUIVALENT_MULTIPLY_BY_ZERO',
        evidence: [`before={${formatSolutionSet(sb.value)}}`, 'after={all real values}'],
        message: 'Turning an equation into an always-true statement (like 0 = 0) loses the solution.',
      };
    }
  }
  return equivalent(before, after, domain);
}

/** Helper to check if a user expression string equals a target canonical answer string or equation solution. */
export function checkAnswerString(
  rawInput: string,
  expectedCanonical: string,
  domain: Domain,
  options?: { requireSimplestForm?: boolean },
): {
  check: Check;
  unsimplifiedEquivalent?: boolean;
  simplificationNote?: string;
} {
  const userParsed = parseMath(rawInput);
  if (!userParsed.ok) {
    return {
      check: {
        verdict: 'syntax-error',
        reasonCode: userParsed.error.code,
        evidence: [rawInput],
        message: userParsed.error.message,
      },
    };
  }

  const expParsed = parseMath(expectedCanonical);
  if (!expParsed.ok) {
    return {
      check: {
        verdict: 'unknown',
        reasonCode: 'INTERNAL_KEY_PARSE_ERROR',
        evidence: [expectedCanonical],
        message: 'Internal reference key could not be parsed.',
      },
    };
  }

  // Allow student to type just "4" when expected answer is "x = 4"
  let userAst = userParsed.value;
  if (expParsed.value.kind === 'equation' && userAst.kind === 'expression') {
    const wrapped = parseMath(`x = ${rawInput}`);
    if (wrapped.ok) userAst = wrapped.value;
  }
  // Allow student to type "x = 4" when expected is "4" and it's a linear equation question
  if (expParsed.value.kind === 'expression' && userAst.kind === 'equation') {
    const l = normaliseLinearNode(userAst.left);
    const r = normaliseLinearNode(userAst.right);
    if (l.ok && r.ok && rIsZero(l.value.a) && !rIsZero(r.value.a)) {
      const check = equivalent(expParsed.value, { kind: 'expression', root: userAst.left, raw: rawInput, nodeCount: 1 }, domain);
      if (check.verdict === 'valid') return { check };
    }
  }

  const check = equivalent(expParsed.value, userAst, domain);
  if (check.verdict === 'valid' && options?.requireSimplestForm) {
    const form = checkSimplestForm(rawInput);
    if (!form.isSimplest) {
      return {
        check: {
          verdict: 'valid',
          reasonCode: 'EQUIVALENT_NOT_SIMPLEST',
          evidence: [...check.evidence, form.reason ?? 'Not in simplest form'],
          message: `Mathematically equivalent, but not yet in simplest form. ${form.reason ?? ''}`.trim(),
        },
        unsimplifiedEquivalent: true,
        simplificationNote: form.reason,
      };
    }
  }
  return { check };
}
