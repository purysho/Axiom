import { getRuleById, getRulesForObjective } from '../content/rules';
import {
  type CandidateMatch,
  type Diagnosis,
  type Exercise,
} from '../content/schemas';
import { checkAnswerString } from '../core/equivalence';
import { parseMath } from '../core/parser';
import { normaliseLinearNode } from '../core/normalise';
import { formatRational, rEq, rIsZero } from '../core/rational';
import { analyseWorkingSteps } from '../core/verify';

export const DIAGNOSTIC_RULE_VERSION = '0.1.0-seed';
export const DIAGNOSTIC_POLICY_VERSION = '0.1.0';

/** Registered pure error simulation functions (no dynamic eval; §7.3). */
function simulateErrorTransform(
  transformId: string,
  ex: Exercise,
): string | null {
  switch (transformId) {
    case 'sum-numerators-and-denominators': {
      const aNum = Number(ex.params.aNum);
      const aDen = Number(ex.params.aDen);
      const bNum = Number(ex.params.bNum);
      const bDen = Number(ex.params.bDen);
      if ([aNum, aDen, bNum, bDen].some(Number.isNaN)) return null;
      return `${aNum + bNum}/${aDen + bDen}`;
    }
    case 'left-to-right-no-precedence': {
      const ltr = ex.params.leftToRight;
      return ltr !== undefined ? String(ltr) : null;
    }
    case 'subtract-negative-as-positive': {
      const w = ex.params.wrongSub;
      return w !== undefined ? String(w) : null;
    }
    case 'decimal-scale-error': {
      const w = ex.params.wrongScale;
      return w !== undefined ? String(w) : null;
    }
    case 'percent-as-absolute': {
      const pct = ex.params.pct;
      return pct !== undefined ? String(pct) : null;
    }
    case 'ratio-additive-scaling': {
      const w = ex.params.wrongAdditive;
      return w !== undefined ? String(w) : null;
    }
    case 'incomplete-distribution': {
      const w = ex.params.wrongIncomplete;
      return w !== undefined ? String(w) : null;
    }
    case 'unbalanced-inverse': {
      // E.g. adding instead of subtracting in simple 2-step equations
      const a = Number(ex.params.a);
      const b = Number(ex.params.b);
      const rhs = Number(ex.params.rhs);
      if (![a, b, rhs].some(Number.isNaN) && a !== 0) {
        return formatRational({ n: String(rhs + b), d: String(a) });
      }
      return null;
    }
    case 'combine-unlike-terms': {
      const a1 = Number(ex.params.a1);
      const a2 = Number(ex.params.a2);
      const c1 = Number(ex.params.c1);
      const c2 = Number(ex.params.c2);
      if ([a1, a2, c1, c2].some(Number.isNaN)) return null;
      return `${a1 + a2 + c1 + c2}x`;
    }
    default:
      return null;
  }
}

function answerMatchesPredicted(rawAnswer: string, predicted: string, ex: Exercise): boolean {
  const res = checkAnswerString(rawAnswer, predicted, ex.domain);
  return res.check.verdict === 'valid';
}

export type AnalyseInput = {
  exercise: Exercise;
  rawAnswer: string;
  workingLines: string[];
  probeResponses?: { probeId: string; optionId: string; label: string }[];
};

/**
 * Core Misstep diagnostic analysis following AX-F07 / AX-F08 / §7.1–7.2:
 * - Never claims definitive cause from a single wrong answer alone.
 * - Retains competing hypotheses and explicit `unknown`.
 * - Explicit working steps or discriminating probe answers can elevate a candidate to `supported`.
 */
export function analyseAttempt(input: AnalyseInput): {
  verdict: 'valid' | 'invalid' | 'unknown' | 'syntax-error';
  unsimplifiedEquivalent?: boolean;
  simplificationNote?: string;
  answerMessage: string;
  stepTrace: ReturnType<typeof analyseWorkingSteps>;
  diagnosis: Diagnosis;
} {
  const { exercise, rawAnswer, workingLines, probeResponses = [] } = input;
  const answerRes = checkAnswerString(rawAnswer, exercise.answerKey, exercise.domain, {
    requireSimplestForm: exercise.requireSimplestForm,
  });

  const stepTrace = analyseWorkingSteps(exercise.expression, workingLines, exercise.domain);

  if (answerRes.check.verdict === 'syntax-error' || answerRes.check.verdict === 'unknown') {
    return {
      verdict: answerRes.check.verdict,
      answerMessage: answerRes.check.message,
      stepTrace,
      diagnosis: {
        status: 'none',
        candidates: [],
        unknownRetained: false,
        explanation:
          answerRes.check.verdict === 'syntax-error'
            ? 'Input could not be read as valid mathematics yet, so no mathematical error was recorded.'
            : 'Expression is outside the supported exact linear/rational domain.',
        firstErrorLine: null,
        probeBudgetUsed: probeResponses.length,
        recommendedInterventionId: null,
        ruleVersion: DIAGNOSTIC_RULE_VERSION,
        policyVersion: DIAGNOSTIC_POLICY_VERSION,
      },
    };
  }

  // If final answer is valid, still inspect supplied working independently (§7.1)!
  if (answerRes.check.verdict === 'valid') {
    const workingHasError = stepTrace.firstInvalidIndex !== null;
    if (!workingHasError) {
      return {
        verdict: 'valid',
        unsimplifiedEquivalent: answerRes.unsimplifiedEquivalent,
        simplificationNote: answerRes.simplificationNote,
        answerMessage: answerRes.check.message,
        stepTrace,
        diagnosis: {
          status: 'none',
          candidates: [],
          unknownRetained: false,
          explanation: answerRes.unsimplifiedEquivalent
            ? 'Your value is correct! Simplify the fraction to finish completely.'
            : 'Answer and supplied working are mathematically valid.',
          firstErrorLine: null,
          probeBudgetUsed: probeResponses.length,
          recommendedInterventionId: null,
          ruleVersion: DIAGNOSTIC_RULE_VERSION,
          policyVersion: DIAGNOSTIC_POLICY_VERSION,
        },
      };
    }
  }

  // Match applicable baseline seed rules
  const applicableRules = getRulesForObjective(exercise.objectiveId);
  const candidates: CandidateMatch[] = [];

  for (const rule of applicableRules) {
    const predicted = simulateErrorTransform(rule.errorTransformId, exercise);
    const evidence: string[] = [];
    let matchedAnswer = false;
    let matchedStep = false;
    let probeSupports = false;
    let probeContradicts = false;

    if (predicted && answerMatchesPredicted(rawAnswer, predicted, exercise)) {
      matchedAnswer = true;
      evidence.push(`Final answer matches predicted pattern (${predicted}).`);
    }

    // Check explicit working line match (e.g., UC04: writing 4x + 3 = 28)
    if (predicted && stepTrace.firstInvalidIndex !== null) {
      const badLine = stepTrace.steps[stepTrace.firstInvalidIndex];
      if (badLine) {
        const stepEq = checkAnswerString(badLine.raw, predicted, exercise.domain);
        if (stepEq.check.verdict === 'valid') {
          matchedStep = true;
          evidence.push(`Step ${stepTrace.firstInvalidIndex + 1} ("${badLine.raw}") directly exhibits this transformation.`);
        }
      }
    }

    // Special check for exact fractional answer 3/7 on 2/3+1/4 or incomplete distribution text
    if (rule.id === 'AX-MIS-ALG-002' && stepTrace.firstInvalidIndex !== null) {
      const badLine = stepTrace.steps[stepTrace.firstInvalidIndex];
      const p = badLine ? parseMath(badLine.raw) : null;
      const k = Number(exercise.params.k);
      const c = Number(exercise.params.c);
      if (p && p.ok && p.value.kind === 'equation' && !Number.isNaN(k) && !Number.isNaN(c)) {
        const ln = normaliseLinearNode(p.value.left);
        if (ln.ok && ln.value.a.n === String(k) && ln.value.b.n === String(c) && !matchedStep) {
          matchedStep = true;
          evidence.push(`Step ${stepTrace.firstInvalidIndex + 1} multiplied x by ${k} but left ${c} unchanged.`);
        }
      }
    }

    // Apply discriminating probe responses
    for (const pr of probeResponses) {
      if (pr.probeId === rule.probe.id) {
        const opt = rule.probe.options.find((o) => o.id === pr.optionId);
        if (opt?.supportsRuleIds.includes(rule.id)) {
          probeSupports = true;
          evidence.push(`Follow-up check supported this pattern ("${opt.label}").`);
        }
        if (opt?.contradictsRuleIds.includes(rule.id)) {
          probeContradicts = true;
          evidence.push(`Follow-up check contradicted this pattern ("${opt.label}").`);
        }
      }
    }

    if (matchedAnswer || matchedStep || probeSupports || probeContradicts) {
      let status: CandidateMatch['status'] = 'candidate';
      if (probeContradicts) status = 'contradicted';
      else if (matchedStep || probeSupports) status = 'supported';
      else if (matchedAnswer) status = 'candidate';

      candidates.push({
        ruleId: rule.id,
        label: rule.label,
        studentFriendlyLabel: rule.studentFriendlyLabel,
        status,
        evidence,
        predictedOutput: predicted ?? undefined,
      });
    }
  }

  // Also check if student used unsimplified equal fraction wrongly? Handled above.
  const activeSupported = candidates.filter((c) => c.status === 'supported');
  const activeCandidates = candidates.filter((c) => c.status === 'candidate');

  let overallStatus: Diagnosis['status'] = 'unknown';
  let explanation =
    'A single wrong answer does not reveal the exact cause. Share a working step or try a quick follow-up check so we can help accurately.';
  let recommendedInterventionId: string | null = null;

  if (activeSupported.length > 0) {
    overallStatus = 'supported';
    const topRule = getRuleById(activeSupported[0].ruleId);
    recommendedInterventionId = topRule?.intervention.id ?? null;
    explanation = `Observed evidence is consistent with: ${activeSupported[0].studentFriendlyLabel.toLowerCase()}. (Evidence supports a pattern—not a mind-reading claim.)`;
  } else if (activeCandidates.length > 0) {
    overallStatus = 'candidate';
    explanation = `Your answer matches a possible pattern (${activeCandidates[0].studentFriendlyLabel.toLowerCase()}), but an answer alone is not enough evidence. Try the quick check below or add a working line.`;
  } else if (candidates.some((c) => c.status === 'contradicted')) {
    overallStatus = 'contradicted';
    explanation = 'The earlier candidate pattern was ruled out by your follow-up answer. Let us look at the worked steps and try a fresh problem.';
  } else if (stepTrace.firstInvalidIndex !== null) {
    overallStatus = 'unknown';
    explanation = `The first difference appears on working line ${stepTrace.firstInvalidIndex + 1}. No specific misconception rule matched, so we offer general step-by-step guidance.`;
  }

  // Keep valid check on working error clear
  const finalVerdict =
    answerRes.check.verdict === 'valid' && stepTrace.firstInvalidIndex !== null
      ? 'invalid'
      : answerRes.check.verdict;

  // Ensure unused rEq / rIsZero warning doesn't trip strict TS
  void rEq;
  void rIsZero;

  return {
    verdict: finalVerdict,
    answerMessage:
      answerRes.check.verdict === 'valid' && stepTrace.firstInvalidIndex !== null
        ? 'Your final answer matches, but one of your working lines needs attention.'
        : answerRes.check.message,
    stepTrace,
    diagnosis: {
      status: overallStatus,
      candidates,
      unknownRetained: true,
      explanation,
      firstErrorLine: stepTrace.firstInvalidIndex,
      probeBudgetUsed: probeResponses.length,
      recommendedInterventionId,
      ruleVersion: DIAGNOSTIC_RULE_VERSION,
      policyVersion: DIAGNOSTIC_POLICY_VERSION,
    },
  };
}
