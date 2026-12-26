export type ProofStep = {
  id: string;
  text: string;
  expression: string;
  reason: string;
  requires: string[];
};

export type ProofCheckResult = {
  valid: boolean;
  errors: string[];
  stepStatuses: Record<string, 'valid' | 'out-of-order' | 'wrong-justification'>;
};

/**
 * Validate a student's ordering of Proof steps against the dependency DAG.
 * Accepts ANY valid topological ordering (never insists on a single rigid sequence).
 */
export function validateProofOrder(
  steps: ProofStep[],
  orderedIds: string[],
  selectedJustifications: Record<string, string>,
): ProofCheckResult {
  const byId = new Map(steps.map((s) => [s.id, s]));
  const seen = new Set<string>();
  const errors: string[] = [];
  const stepStatuses: Record<string, 'valid' | 'out-of-order' | 'wrong-justification'> = {};

  if (orderedIds.length !== steps.length) {
    errors.push(`Place all ${steps.length} reasoning steps before checking.`);
    return { valid: false, errors, stepStatuses };
  }

  for (const id of orderedIds) {
    const step = byId.get(id);
    if (!step) continue;
    const missingReq = step.requires.filter((req) => !seen.has(req));
    if (missingReq.length > 0) {
      stepStatuses[id] = 'out-of-order';
      errors.push(`"${step.text}" depends on an earlier step that has not happened yet.`);
    } else if (
      selectedJustifications[id] &&
      selectedJustifications[id] !== step.reason
    ) {
      stepStatuses[id] = 'wrong-justification';
      errors.push(`Re-check the justification for "${step.text}".`);
    } else {
      stepStatuses[id] = 'valid';
    }
    seen.add(id);
  }

  return {
    valid: errors.length === 0,
    errors,
    stepStatuses,
  };
}
