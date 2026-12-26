import { describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MISCONCEPTION_RULES } from '../src/content/rules';
import { OBJECTIVES } from '../src/content/objectives';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACK_PATH = path.join(ROOT, 'docs/review/baseline-review-pack.html');
const html = fs.readFileSync(PACK_PATH, 'utf8');
const fingerprint = crypto
  .createHash('sha256')
  .update(JSON.stringify({ rules: MISCONCEPTION_RULES, objectives: OBJECTIVES }))
  .digest('hex')
  .slice(0, 12);

describe('Baseline content review pack', () => {
  it('is generated from the current src/content rules and objectives, not hand-copied', () => {
    expect(MISCONCEPTION_RULES.length).toBe(11);
    expect(html, 're-run `npm run review:pack` after changing src/content').toContain(`data-fingerprint="${fingerprint}"`);
    for (const rule of MISCONCEPTION_RULES) {
      expect(html, `rule ${rule.id} missing from the pack`).toContain(`id="${rule.id}"`);
      expect(html, `probe ${rule.probe.id} missing from the pack`).toContain(rule.probe.id);
      expect(html, `label for ${rule.id} missing from the pack`).toContain(rule.label);
    }
    for (const objective of OBJECTIVES) {
      expect(html, `objective ${objective.id} missing from the pack`).toContain(objective.title);
    }
  });

  it('is self-contained, declares review-pending status and carries a sign-off sheet', () => {
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<link[^>]+href=/i);
    expect(html).not.toMatch(/@import/i);
    expect(html).not.toMatch(/href=["']https?:/i);
    expect(html).not.toMatch(/src=["']https?:/i);
    expect(html).toContain('not evidence of review');
    expect(html).toContain('Sign-off sheet');
    expect(html).toContain('review pending');
    // Rules with no coded guard must be flagged explicitly, never hidden.
    for (const rule of MISCONCEPTION_RULES.filter((r) => r.guards.length === 0)) {
      expect(html).toContain(`Rules without a coded guard: ${MISCONCEPTION_RULES.filter((r) => r.guards.length === 0).length}`);
      expect(html).toContain(rule.id);
    }
  });
});
