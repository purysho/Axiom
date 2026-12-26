import { CONTENT_VERSION } from './objectives';
import { MISCONCEPTION_RULES } from './rules';
import { type MisconceptionRule } from './schemas';

export const PACK_SCHEMA_VERSION = 1;
export const PUBLIC_PACK_MAX_BYTES = 200_000;

/** Transform IDs that are compiled into the app as pure functions (§7.3). */
export const REGISTERED_TRANSFORM_IDS = new Set([
  'sum-numerators-and-denominators',
  'left-to-right-no-precedence',
  'subtract-negative-as-positive',
  'decimal-scale-error',
  'percent-as-absolute',
  'ratio-additive-scaling',
  'combine-unlike-terms',
  'incomplete-distribution',
  'unbalanced-inverse',
  'invert-gradient',
  'scale-one-part-only',
]);

export type ContentPack = {
  schemaVersion: number;
  packId: string;
  name: string;
  contentVersion: string;
  licence: { code: string; attribution?: string };
  review: { math: string; pedagogy: string };
  rules: MisconceptionRule[];
};

export type PackValidationResult = {
  valid: boolean;
  errors: string[];
  warnings: string[];
};

/**
 * Validate a data-only content pack (AX-F24 / §9).
 * Imported JSON is never executed; transforms must resolve to registered pure
 * functions. Public packs must not contain draft rules (§7.3).
 */
export function validateContentPack(raw: unknown, options?: { allowDraft?: boolean }): PackValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['Pack must be a JSON object.'], warnings };
  }
  const pack = raw as Partial<ContentPack>;

  if (pack.schemaVersion !== PACK_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion (expected ${PACK_SCHEMA_VERSION}).`);
  }
  if (!pack.packId || typeof pack.packId !== 'string') errors.push('Missing packId.');
  if (!pack.name || typeof pack.name !== 'string') errors.push('Missing pack name.');
  if (!pack.licence || typeof pack.licence.code !== 'string' || !pack.licence.code) {
    errors.push('Missing licence.code (e.g. CC-BY-4.0).');
  }
  if (!pack.review || typeof pack.review.math !== 'string' || typeof pack.review.pedagogy !== 'string') {
    errors.push('Missing review metadata (math / pedagogy).');
  }
  if (!Array.isArray(pack.rules)) {
    errors.push('rules must be an array.');
    return { valid: errors.length === 0, errors, warnings };
  }
  if (pack.rules.length > 500) errors.push('Pack contains too many rules (max 500).');

  try {
    const size = JSON.stringify(raw).length;
    if (size > PUBLIC_PACK_MAX_BYTES) errors.push(`Pack exceeds ${PUBLIC_PACK_MAX_BYTES} bytes.`);
  } catch {
    errors.push('Pack is not serialisable.');
  }

  const seenIds = new Set<string>();
  pack.rules.forEach((rule, idx) => {
    const where = `rules[${idx}]${rule?.id ? ` (${rule.id})` : ''}`;
    if (!rule || typeof rule !== 'object') {
      errors.push(`${where}: must be an object.`);
      return;
    }
    if (!rule.id || !/^AX-MIS-[A-Z]{3,4}-\d{3}$/.test(rule.id)) {
      errors.push(`${where}: id must match AX-MIS-<DOMAIN>-<NNN>.`);
    } else if (seenIds.has(rule.id)) {
      errors.push(`${where}: duplicate rule id.`);
    } else {
      seenIds.add(rule.id);
    }
    if (!REGISTERED_TRANSFORM_IDS.has(rule.errorTransformId)) {
      errors.push(`${where}: unknown errorTransformId "${rule.errorTransformId}". Imported JSON cannot execute code.`);
    }
    if (!Array.isArray(rule.guards)) {
      errors.push(`${where}: guards must be an array.`);
    } else if (rule.guards.length === 0 && !options?.allowDraft) {
      // Baseline seed rules without an explicit guard are tolerated only in a
      // non-public preview pack; reviewed public content needs concrete guards.
      errors.push(`${where}: guards must be a non-empty array.`);
    }
    if (!rule.probe || !Array.isArray(rule.probe.options) || rule.probe.options.length < 2) {
      errors.push(`${where}: probe with at least two options is required.`);
    }
    if (!rule.intervention || !rule.intervention.id || !Array.isArray(rule.intervention.steps)) {
      errors.push(`${where}: intervention with steps is required.`);
    }
    if (!rule.licence) errors.push(`${where}: licence is required.`);
    if (!rule.review || typeof rule.review.math !== 'string' || typeof rule.review.pedagogy !== 'string') {
      errors.push(`${where}: review metadata is required.`);
    }
    if (!options?.allowDraft) {
      if (rule.status !== 'reviewed') {
        errors.push(`${where}: status "${String(rule.status)}" cannot enter a public pack (must be "reviewed").`);
      }
      if (rule.review && (rule.review.math !== 'approved' || rule.review.pedagogy !== 'approved')) {
        errors.push(`${where}: unreviewed rule cannot enter a public pack.`);
      }
    } else if (rule.status !== 'reviewed') {
      warnings.push(`${where}: draft/baseline rule included (allowed only in non-public preview packs).`);
    }
  });

  return { valid: errors.length === 0, errors, warnings };
}

/** Built-in baseline seed pack (explicitly non-public / review pending). */
export function getBuiltInSeedPack(): ContentPack {
  return {
    schemaVersion: PACK_SCHEMA_VERSION,
    packId: 'axiom.baseline-seed',
    name: 'Axiom Baseline Seed Rules (review pending)',
    contentVersion: CONTENT_VERSION,
    licence: { code: 'CC-BY-4.0', attribution: 'Purysho / Axiom contributors (proposed baseline)' },
    review: { math: 'pending', pedagogy: 'pending' },
    rules: MISCONCEPTION_RULES,
  };
}

/** Built-in seed rules are inside the app bundle only while status is baseline-seed. */
export function validateBuiltInSeedPack(): PackValidationResult {
  return validateContentPack(getBuiltInSeedPack(), { allowDraft: true });
}
