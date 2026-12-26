import { describe, expect, it } from 'vitest';
import { getBuiltInSeedPack, PACK_SCHEMA_VERSION, REGISTERED_TRANSFORM_IDS, validateBuiltInSeedPack, validateContentPack, type ContentPack } from '../src/content/pack';
import { MISCONCEPTION_RULES } from '../src/content/rules';

function approvedClone(): ContentPack {
  const pack = getBuiltInSeedPack();
  return {
    ...pack,
    review: { math: 'approved', pedagogy: 'approved' },
    rules: pack.rules.map((r) => ({
      ...r,
      status: 'reviewed' as const,
      review: { math: 'approved' as const, pedagogy: 'approved' as const },
      // A reviewed rule must carry concrete guards; the baseline seeds do not.
      guards: r.guards.length > 0 ? r.guards : ['answer equals denominator-sum output'],
    })),
  };
}

describe('Content pack validation (AX-F24 / §7.3)', () => {
  it('keeps the built-in seed pack explicitly review-pending and valid only as a non-public pack', () => {
    const pack = getBuiltInSeedPack();
    expect(pack.schemaVersion).toBe(PACK_SCHEMA_VERSION);
    expect(pack.rules).toHaveLength(11);
    expect(pack.review).toEqual({ math: 'pending', pedagogy: 'pending' });
    for (const rule of pack.rules) {
      expect(rule.status).toBe('baseline-seed');
      expect(rule.review).toEqual({ math: 'pending', pedagogy: 'pending' });
    }

    const draftCheck = validateBuiltInSeedPack();
    expect(draftCheck.valid).toBe(true);
    expect(draftCheck.errors).toEqual([]);
    expect(draftCheck.warnings.length).toBe(11);

    // Public pack validation must refuse unreviewed rules.
    const publicCheck = validateContentPack(pack);
    expect(publicCheck.valid).toBe(false);
    expect(publicCheck.errors.some((e) => e.includes('cannot enter a public pack'))).toBe(true);
  });

  it('accepts a fully reviewed pack with registered transforms only', () => {
    const res = validateContentPack(approvedClone());
    expect(res.errors).toEqual([]);
    expect(res.valid).toBe(true);
    expect(res.warnings).toEqual([]);
  });

  it('registers every transform id used by the seed rules and rejects unknown transforms', () => {
    for (const rule of MISCONCEPTION_RULES) {
      expect(REGISTERED_TRANSFORM_IDS.has(rule.errorTransformId), `${rule.id}: ${rule.errorTransformId}`).toBe(true);
    }
    const pack = approvedClone();
    pack.rules[0] = { ...pack.rules[0], errorTransformId: 'eval-arbitrary-javascript' };
    const res = validateContentPack(pack);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('unknown errorTransformId'))).toBe(true);
  });

  it('rejects malformed structures, duplicate ids, bad probes and oversized packs', () => {
    expect(validateContentPack(null).valid).toBe(false);
    expect(validateContentPack([]).valid).toBe(false);
    expect(validateContentPack({ schemaVersion: 99, rules: [] }).valid).toBe(false);

    const dup = approvedClone();
    dup.rules[1] = { ...dup.rules[1], id: dup.rules[0].id };
    const dupRes = validateContentPack(dup);
    expect(dupRes.valid).toBe(false);
    expect(dupRes.errors.some((e) => e.includes('duplicate rule id'))).toBe(true);

    const badId = approvedClone();
    badId.rules[0] = { ...badId.rules[0], id: 'rule-1' };
    expect(validateContentPack(badId).errors.some((e) => e.includes('AX-MIS'))).toBe(true);

    const tinyProbe = approvedClone();
    tinyProbe.rules[0] = { ...tinyProbe.rules[0], probe: { ...tinyProbe.rules[0].probe, options: [tinyProbe.rules[0].probe.options[0]] } };
    expect(validateContentPack(tinyProbe).errors.some((e) => e.includes('probe'))).toBe(true);

    const noGuards = approvedClone();
    noGuards.rules[0] = { ...noGuards.rules[0], guards: [] };
    expect(validateContentPack(noGuards).errors.some((e) => e.includes('guards'))).toBe(true);

    const huge = approvedClone();
    huge.name = 'x'.repeat(250_000);
    expect(validateContentPack(huge).valid).toBe(false);

    const badLicence = approvedClone();
    badLicence.licence = { code: '' };
    expect(validateContentPack(badLicence).errors.some((e) => e.includes('licence'))).toBe(true);
  });
});
