import { checkStep } from './equivalence';
import { parseMath } from './parser';
import { type Check, type Domain } from './types';

export type StepAnalysis = {
  index: number;
  raw: string;
  check: Check;
  role: 'starting-state' | 'valid' | 'first-error' | 'propagated-consistent' | 'independent-error' | 'syntax-error' | 'unknown';
};

export type WorkingTraceResult = {
  steps: StepAnalysis[];
  firstInvalidIndex: number | null;
  independentErrorIndices: number[];
  propagatedCount: number;
  allValid: boolean;
};

/**
 * Analyse a sequence of working lines following AX-F06 / UC04:
 * - Identify the FIRST invalid transition against the problem's starting state.
 * - For subsequent lines after an error, compare line[i] against line[i-1]:
 *   - If valid relative to line[i-1], mark as 'propagated-consistent' (do NOT double-count!).
 *   - If invalid even relative to line[i-1], record as 'independent-error'.
 */
export function analyseWorkingSteps(
  startingExpression: string,
  studentLines: string[],
  domain: Domain,
): WorkingTraceResult {
  const cleanedLines = studentLines.map((l) => l.trim()).filter((l) => l.length > 0);
  const startParsed = parseMath(startingExpression);
  const steps: StepAnalysis[] = [];

  if (!startParsed.ok || cleanedLines.length === 0) {
    return {
      steps,
      firstInvalidIndex: null,
      independentErrorIndices: [],
      propagatedCount: 0,
      allValid: true,
    };
  }

  let prevAst = startParsed.value;
  let errorSeen = false;
  let firstInvalidIndex: number | null = null;
  const independentErrorIndices: number[] = [];
  let propagatedCount = 0;

  for (let i = 0; i < cleanedLines.length; i++) {
    const raw = cleanedLines[i];
    const parsed = parseMath(raw);

    if (!parsed.ok) {
      steps.push({
        index: i,
        raw,
        check: {
          verdict: 'syntax-error',
          reasonCode: parsed.error.code,
          evidence: [raw],
          message: parsed.error.message,
        },
        role: 'syntax-error',
      });
      continue;
    }

    const stepCheck = checkStep(prevAst, parsed.value, domain);

    if (stepCheck.verdict === 'valid') {
      if (errorSeen) {
        propagatedCount++;
        steps.push({
          index: i,
          raw,
          check: {
            ...stepCheck,
            reasonCode: 'PROPAGATED_CONSISTENT',
            message: 'Arithmetic/algebra matches your previous line (not counted as a new error).',
          },
          role: 'propagated-consistent',
        });
      } else {
        steps.push({
          index: i,
          raw,
          check: stepCheck,
          role: 'valid',
        });
      }
      prevAst = parsed.value;
    } else if (stepCheck.verdict === 'unknown') {
      steps.push({ index: i, raw, check: stepCheck, role: 'unknown' });
      prevAst = parsed.value;
    } else {
      // Invalid transition
      if (!errorSeen) {
        errorSeen = true;
        firstInvalidIndex = i;
        steps.push({
          index: i,
          raw,
          check: stepCheck,
          role: 'first-error',
        });
      } else {
        independentErrorIndices.push(i);
        steps.push({
          index: i,
          raw,
          check: {
            ...stepCheck,
            message: `Independent error on this line: ${stepCheck.message}`,
          },
          role: 'independent-error',
        });
      }
      prevAst = parsed.value;
    }
  }

  return {
    steps,
    firstInvalidIndex,
    independentErrorIndices,
    propagatedCount,
    allValid: firstInvalidIndex === null && steps.every((s) => s.role === 'valid' || s.role === 'unknown'),
  };
}
