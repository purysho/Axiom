#!/usr/bin/env node
/**
 * Builds docs/review/baseline-review-pack.html — a printable, self-contained
 * review pack generated from the real content in src/content/ (rules and
 * objectives), loaded through Vite's SSR module loader so there is no second
 * copy of the content to drift.
 *
 *   npm run review:pack
 *
 * The HTML uses local system fonts, inline CSS only and no scripts or network
 * requests. Output is deterministic: the same content always produces the same
 * bytes (no build timestamp; a content fingerprint is embedded instead).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', 'review', 'baseline-review-pack.html');

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const RULE_COUNT_OPTIONS = [
  ['Technical preview', '11 (current)', 'Keep the 11 baseline seed rules, clearly labelled review-pending. No public reviewed pack; version stays below 1.0.0.'],
  ['Prototype', '25', 'Add 14 seed rules, prioritising fraction comparison, decimal place value, ratio unit rate, algebra substitution and graph gradient.'],
  ['MVP', '50', 'Requires a named mathematics educator and a pedagogy reviewer to approve rules in batches before they enter the default public pack.'],
  ['v1.0.0', '100', 'Only after the T06 diagnostic evaluation (≥300 educator-labelled traces, precision ≥95%, coverage ≥70% on sufficiently evidenced in-scope cases) and a classroom pilot.'],
];

function optionTag(rule, option) {
  if ((option.supportsRuleIds ?? []).includes(rule.id)) return '<span class="tag tag-amber">Supports rule</span>';
  if ((option.contradictsRuleIds ?? []).includes(rule.id)) return '<span class="tag tag-teal">Rules out</span>';
  return '<span class="tag tag-ghost">Neutral</span>';
}

function ruleSection(rule, index, objectiveById) {
  const objective = objectiveById.get(rule.conceptId);
  const no = String(index + 1).padStart(2, '0');
  const guards = rule.guards.length
    ? rule.guards.map((g) => `<code>${esc(g)}</code>`).join(' ')
    : '<span class="tag tag-danger">No coded guard yet</span> <span class="small muted">a concrete guard is required before a public reviewed pack</span>';
  const prereqs = rule.prerequisiteIds.length ? rule.prerequisiteIds.map((p) => `<code>${esc(p)}</code>`).join(' ') : '<span class="muted">none</span>';
  const options = rule.probe.options
    .map(
      (o) =>
        `<tr><td>${esc(o.label)}</td><td class="nowrap">${optionTag(rule, o)}</td></tr>`,
    )
    .join('\n          ');
  const steps = rule.intervention.steps.map((s) => `<li>${esc(s)}</li>`).join('');
  const objectiveLine = objective
    ? `<code>${esc(objective.id)}</code> — ${esc(objective.title)} <span class="muted">(${esc(objective.ageBand)})</span>`
    : `<code>${esc(rule.conceptId)}</code> <span class="muted">(objective record not found)</span>`;
  const mapping = objective
    ? `<dl>
          <dt>UK discovery mapping</dt><dd>${esc(objective.ukMapping)}</dd>
          <dt>US discovery mapping</dt><dd>${esc(objective.usMapping)}</dd>
          <dt>Objective limits</dt><dd>${esc(objective.limitations)}</dd>
        </dl>`
    : '<p class="muted">No objective record found for this concept.</p>';

  return `
      <article class="rule" id="${esc(rule.id)}">
        <div class="rule-head">
          <div class="rule-title"><span class="rule-no">${no}</span><h3>${esc(rule.id)} · ${esc(rule.family)}</h3></div>
          <span class="tag tag-warn">${esc(rule.status)} · review pending</span>
        </div>
        <p class="claim"><span class="lbl">Claimed misconception</span>${esc(rule.label)}</p>
        <p class="student"><span class="lbl">How the student sees it</span><q>${esc(rule.studentFriendlyLabel)}</q></p>
        <div class="cols">
          <div class="box">
            <h4>Evidence and guards</h4>
            <dl>
              <dt>Objective</dt><dd>${objectiveLine}</dd>
              <dt>Category · domain</dt><dd>${esc(rule.category)} · ${esc(rule.domain)}</dd>
              <dt>Error transform</dt><dd><code>${esc(rule.errorTransformId)}</code> <span class="muted">(pure function, revision ${esc(rule.revision)})</span></dd>
              <dt>Guards</dt><dd>${guards}</dd>
              <dt>Evidence policy</dt><dd>answer match → <code>${esc(rule.evidencePolicy.answerMatch)}</code> · explicit wrong step → <code>${esc(rule.evidencePolicy.explicitStepMatch)}</code></dd>
              <dt>Prerequisites</dt><dd>${prereqs}</dd>
            </dl>
          </div>
          <div class="box">
            <h4>Diagnostic probe <span class="mono muted">${esc(rule.probe.id)}</span></h4>
            <p class="prompt">${esc(rule.probe.prompt)}</p>
            ${rule.probe.expression ? `<p class="expr">${esc(rule.probe.expression)}</p>` : ''}
            <table class="opts">
              <thead><tr><th>Response option</th><th>Meaning</th></tr></thead>
              <tbody>
          ${options}
              </tbody>
            </table>
            <p class="small muted">Skipping is allowed: ${rule.probe.skipAllowed ? 'yes' : 'no'}.</p>
          </div>
        </div>
        <div class="box">
          <h4>Intervention — ${esc(rule.intervention.title)} <span class="tag tag-ghost">${esc(rule.intervention.kind)} · ${esc(rule.intervention.representation)}</span></h4>
          <p>${esc(rule.intervention.summary)}</p>
          <ol class="steps">${steps}</ol>
          <p class="small"><strong>Transfer hint:</strong> ${esc(rule.transferHint)}</p>
        </div>
        <div class="box mapping">
          <h4>Curriculum discovery mapping</h4>
          ${mapping}
          <p class="small muted">Discovery mappings only — not endorsements by any examination board or standards body.</p>
        </div>
      </article>`;
}

const STYLE = `
  :root {
    --navy: #173047; --cream: #F7F5EF; --paper: #FFFFFF; --teal: #187D78; --teal-soft: #E5F3F2;
    --amber: #E9B44C; --amber-soft: #FBF1D9; --amber-ink: #6B4E0C; --danger: #A63A3A; --danger-soft: #FBEAEA;
    --muted: #4A5F72; --border: #D6D0C2; --ink: #173047;
    --serif: 'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, 'DejaVu Serif', serif;
    --sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'DejaVu Sans', sans-serif;
    --mono: ui-monospace, 'Cascadia Mono', 'SFMono-Regular', Menlo, Consolas, 'DejaVu Sans Mono', monospace;
  }
  * { box-sizing: border-box; }
  html { background: #E9E4D8; }
  body { margin: 0; color: var(--ink); font-family: var(--sans); font-size: 14.5px; line-height: 1.5; -webkit-font-smoothing: antialiased; }
  .sheet { max-width: 1040px; margin: 28px auto; background: var(--cream); box-shadow: 0 18px 50px -24px rgba(23, 48, 71, 0.45); }
  .masthead { background: var(--navy); color: var(--cream); padding: 40px 52px 34px; border-bottom: 8px solid var(--amber); }
  .kicker { font-size: 12.5px; letter-spacing: 0.14em; text-transform: uppercase; color: #A9C3D6; font-weight: 700; }
  h1 { font-family: var(--serif); font-weight: 600; font-size: 40px; line-height: 1.08; letter-spacing: -0.015em; margin: 12px 0 10px; }
  .lede { margin: 0; max-width: 760px; font-size: 16.5px; color: #DCE7EF; }
  .meta { list-style: none; display: flex; flex-wrap: wrap; gap: 8px 10px; padding: 0; margin: 22px 0 0; }
  .meta li { font-size: 12.5px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 999px; padding: 5px 12px; }
  .meta code { color: #F6D58E; }
  main { padding: 34px 52px 44px; }
  section { margin-top: 34px; }
  section:first-child { margin-top: 0; }
  h2 { font-family: var(--serif); font-size: 26px; line-height: 1.15; letter-spacing: -0.01em; margin: 0 0 12px; padding-bottom: 8px; border-bottom: 2px solid var(--navy); }
  h3 { font-size: 17px; margin: 0; letter-spacing: -0.005em; }
  h4 { font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); margin: 0 0 9px; }
  p { margin: 0 0 10px; }
  code { font-family: var(--mono); font-size: 0.9em; background: rgba(23, 48, 71, 0.07); border-radius: 4px; padding: 1px 5px; }
  .muted { color: var(--muted); }
  .small { font-size: 12.5px; }
  .mono { font-family: var(--mono); }
  .nowrap { white-space: nowrap; }
  .callout { border-radius: 10px; padding: 13px 16px; font-size: 13.5px; }
  .callout-warn { background: var(--amber-soft); border: 1px solid rgba(233, 180, 76, 0.7); color: #4E3A0B; }
  ol.howto { margin: 0 0 14px; padding-left: 22px; }
  ol.howto li { margin-bottom: 7px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); padding: 7px 9px; border-bottom: 2px solid var(--navy); vertical-align: bottom; }
  td { padding: 7px 9px; border-bottom: 1px solid var(--border); vertical-align: top; }
  tbody tr:nth-child(even) td { background: rgba(255, 255, 255, 0.5); }
  .tag { display: inline-block; font-size: 11px; font-weight: 700; letter-spacing: 0.03em; border-radius: 999px; padding: 3px 9px; line-height: 1.35; white-space: nowrap; }
  .tag-warn { background: var(--amber-soft); color: var(--amber-ink); border: 1px solid rgba(233, 180, 76, 0.7); }
  .tag-amber { background: var(--amber-soft); color: var(--amber-ink); border: 1px solid rgba(233, 180, 76, 0.7); }
  .tag-teal { background: var(--teal-soft); color: #0E5A56; border: 1px solid rgba(24, 125, 120, 0.4); }
  .tag-ghost { background: var(--paper); color: var(--muted); border: 1px solid var(--border); font-weight: 600; }
  .tag-danger { background: var(--danger-soft); color: #7E2727; border: 1px solid rgba(166, 58, 58, 0.45); }
  .rule { background: var(--paper); border: 1px solid var(--border); border-radius: 14px; padding: 22px 24px 20px; margin-top: 18px; box-shadow: 0 1px 2px rgba(23, 48, 71, 0.05); }
  .rule-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 12px; }
  .rule-title { display: flex; align-items: baseline; gap: 12px; }
  .rule-no { font-family: var(--serif); font-size: 28px; font-weight: 700; color: var(--teal); line-height: 1; }
  .claim, .student { font-size: 15px; margin: 0 0 6px; }
  .lbl { display: block; font-size: 11px; letter-spacing: 0.09em; text-transform: uppercase; color: var(--muted); font-weight: 700; }
  .student q { font-family: var(--serif); font-size: 17px; font-style: italic; color: var(--navy); }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 14px; }
  .box { background: var(--cream); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; margin-top: 12px; }
  .cols .box { margin-top: 0; }
  dl { display: grid; grid-template-columns: max-content 1fr; gap: 5px 12px; margin: 0; font-size: 13px; }
  dt { color: var(--muted); font-weight: 600; }
  dd { margin: 0; }
  .prompt { font-size: 14.5px; font-weight: 600; }
  .expr { font-family: var(--mono); font-size: 16px; background: var(--paper); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; display: inline-block; margin: 2px 0 10px; }
  table.opts th { border-bottom-width: 1px; }
  table.opts td { padding: 6px 8px; }
  ol.steps { margin: 6px 0 10px; padding-left: 22px; }
  ol.steps li { margin-bottom: 3px; }
  .mapping dl { grid-template-columns: 160px 1fr; }
  table.sign th, table.sign td { border: 1px solid var(--border); }
  table.sign td { background: var(--paper) !important; height: 38px; }
  table.sign td.check { font-size: 12px; white-space: nowrap; letter-spacing: 0.01em; }
  table.decision td:first-child { font-weight: 700; white-space: nowrap; }
  .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 16px; }
  .sig { background: var(--paper); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; font-size: 13px; }
  .sig h4 { margin-bottom: 4px; }
  .sig .role { color: var(--muted); font-size: 12px; margin-bottom: 20px; }
  .sig .line { border-bottom: 1px solid var(--navy); height: 22px; margin-bottom: 4px; }
  .sig .cap { font-size: 11px; color: var(--muted); letter-spacing: 0.05em; text-transform: uppercase; }
  footer { border-top: 1px solid var(--border); margin-top: 34px; padding-top: 16px; font-size: 12px; color: var(--muted); display: flex; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
  @media (max-width: 820px) { .masthead, main { padding-left: 22px; padding-right: 22px; } .cols, .signatures { grid-template-columns: 1fr; } .mapping dl { grid-template-columns: 1fr; } }
  @media print {
    @page { size: A4; margin: 14mm; }
    html, body { background: #fff; }
    body { font-size: 10.5pt; }
    .sheet { max-width: none; margin: 0; box-shadow: none; background: #fff; }
    .masthead { padding: 22px 26px 20px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    main { padding: 18px 4px 0; }
    .rule, .box, .sig, .tag, .callout, .meta li, thead th { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .rule { break-inside: auto; box-shadow: none; }
    .box, tr, .callout { break-inside: avoid; }
    h2, h3, h4 { break-after: avoid; }
    section { break-before: auto; }
    #signoff { break-before: page; }
    footer { break-inside: avoid; }
  }
`;

async function main() {
  const server = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });
  try {
    const rulesMod = await server.ssrLoadModule('/src/content/rules.ts');
    const objectivesMod = await server.ssrLoadModule('/src/content/objectives.ts');
    const rules = rulesMod.MISCONCEPTION_RULES;
    const objectives = objectivesMod.OBJECTIVES;
    const contentVersion = objectivesMod.CONTENT_VERSION;
    if (!Array.isArray(rules) || !Array.isArray(objectives)) throw new Error('Content modules did not export rules/objectives.');

    const objectiveById = new Map(objectives.map((o) => [o.id, o]));
    const fingerprint = crypto
      .createHash('sha256')
      .update(JSON.stringify({ rules, objectives }))
      .digest('hex')
      .slice(0, 12);
    const noGuard = rules.filter((r) => !r.guards || r.guards.length === 0);
    const pendingMath = rules.filter((r) => r.review?.math !== 'approved').length;
    const pendingPedagogy = rules.filter((r) => r.review?.pedagogy !== 'approved').length;

    const summaryRows = rules
      .map((r, i) => {
        const objective = objectiveById.get(r.conceptId);
        const guards = r.guards.length ? r.guards.length : '<span class="tag tag-danger">none</span>';
        return `<tr><td>${String(i + 1).padStart(2, '0')}</td><td><code>${esc(r.id)}</code></td><td>${esc(r.family)}</td><td>${objective ? esc(objective.shortTitle) : esc(r.conceptId)}</td><td>${esc(r.category)}</td><td>${guards}</td><td>${r.probe.options.length}</td><td>${esc(r.status)}</td></tr>`;
      })
      .join('\n            ');

    const decisionRows = RULE_COUNT_OPTIONS.map(
      ([stage, count, detail]) => `<tr><td>${esc(stage)}</td><td><strong>${esc(count)}</strong></td><td>${esc(detail)}</td></tr>`,
    ).join('\n            ');

    const signRows = rules
      .map(
        (r, i) =>
          `<tr><td>${String(i + 1).padStart(2, '0')}</td><td><code>${esc(r.id)}</code><br><span class="small muted">${esc(r.family)}</span></td><td class="check">☐ Approve<br>☐ Revise<br>☐ Reject</td><td class="check">☐ Approve<br>☐ Revise<br>☐ Reject</td><td></td></tr>`,
      )
      .join('\n            ');

    const html = `<!doctype html>
<html lang="en" data-fingerprint="${fingerprint}" data-content-version="${esc(contentVersion)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Axiom — Baseline content review pack (review pending)</title>
<!--
  GENERATED FILE — do not hand-edit. Rebuild with: npm run review:pack
  Source of truth: src/content/rules.ts and src/content/objectives.ts
  Content version: ${esc(contentVersion)} · fingerprint: ${fingerprint}
-->
<style>${STYLE}</style>
</head>
<body>
<div class="sheet">
  <header class="masthead">
    <div class="kicker">Axiom · Diagnostic mathematics workbench · Content review</div>
    <h1>Baseline content review pack</h1>
    <p class="lede">${rules.length} misconception rules across ${objectives.length} objectives, prepared for an independent mathematics educator and an independent pedagogy reviewer. Every rule in this pack is <strong>baseline seed content, review pending</strong> — none of it is reviewed curriculum content.</p>
    <ul class="meta">
      <li>Content version <code>${esc(contentVersion)}</code></li>
      <li>${rules.length} rules · ${objectives.length} objectives</li>
      <li>Content fingerprint <code>${fingerprint}</code></li>
      <li>Math review pending: ${pendingMath} · Pedagogy review pending: ${pendingPedagogy}</li>
      <li>Rules without a coded guard: ${noGuard.length}</li>
    </ul>
  </header>
  <main>
    <section id="how-to-review">
      <h2>How to review this pack</h2>
      <ol class="howto">
        <li><strong>Mathematical accuracy (mathematics educator).</strong> For each rule, check that the claimed misconception is a real and recognisable error pattern, that the error transform describes it correctly, that the probe option marked <span class="tag tag-amber">Supports rule</span> is what a student holding that misconception would actually choose, and that the option marked <span class="tag tag-teal">Rules out</span> is mathematically correct and would distinguish the two.</li>
        <li><strong>Pedagogy (pedagogy reviewer).</strong> Check that the student-friendly wording is age-appropriate and non-judgemental, that the probe is fair and unambiguous, that the intervention and its steps are actionable in a classroom, and that the transfer hint is useful.</li>
        <li><strong>Guards.</strong> ${noGuard.length} of the ${rules.length} rules currently have <em>no coded guard</em> (${noGuard.map((r) => `<code>${esc(r.id)}</code>`).join(', ')}). A rule can only enter a public reviewed pack once its guards are non-empty and both reviews are approved — record a concrete guard or an explicit scope decision (for example, removing the rule from the public pack) on the sign-off sheet.</li>
        <li><strong>Record the decision.</strong> Mark every rule Approve / Revise / Reject on the sign-off sheet, choose a target rule count, and sign. Approval is recorded in <code>src/content/rules.ts</code> only after both reviewers approve the same rule: <code>status: 'reviewed'</code>, <code>review.math: 'approved'</code>, <code>review.pedagogy: 'approved'</code>. <code>npm test</code> and <code>npm run validate:content</code> verify the pack structure.</li>
      </ol>
      <div class="callout callout-warn"><strong>This pack is not evidence of review.</strong> Generating, printing or sharing it does not approve anything. Until both reviewers sign and the code is updated, the rules stay <code>baseline-seed</code> with <code>review: pending</code> and are labelled that way in the app.</div>
    </section>

    <section id="rule-count">
      <h2>Decision 1 — target rule count</h2>
      <p>The first public milestone needs an explicit target. The options below are the working path recorded in <code>docs/DECISIONS.md</code>; the owner records the choice in the decision log.</p>
      <table class="decision">
        <thead><tr><th>Milestone</th><th>Target</th><th>What it means</th></tr></thead>
        <tbody>
            ${decisionRows}
        </tbody>
      </table>
      <p class="small muted">Owner decision: ☐ Technical preview (11) &nbsp;&nbsp; ☐ Prototype (25) &nbsp;&nbsp; ☐ MVP (50) &nbsp;&nbsp; ☐ v1.0.0 (100) &nbsp;&nbsp; ☐ Other: ______________________</p>
    </section>

    <section id="summary">
      <h2>Decision 2 — summary of the ${rules.length} baseline rules</h2>
      <table>
        <thead><tr><th>#</th><th>Rule ID</th><th>Family</th><th>Objective</th><th>Category</th><th>Guards</th><th>Probe options</th><th>Status</th></tr></thead>
        <tbody>
            ${summaryRows}
        </tbody>
      </table>
    </section>

    <section id="rules">
      <h2>Decision 3 — rule-by-rule review</h2>
      <p class="small muted">Each rule below shows the claimed misconception, the evidence it can produce, its guard conditions, the diagnostic probe with how each option is interpreted, the intervention, and the curriculum discovery mapping. Rule text is reproduced verbatim from <code>src/content/rules.ts</code> and <code>src/content/objectives.ts</code>.</p>${rules.map((r, i) => ruleSection(r, i, objectiveById)).join('')}
    </section>

    <section id="signoff">
      <h2>Sign-off sheet</h2>
      <p>Both reviewers mark each rule. A rule is approved for a public pack only when <strong>both</strong> columns show Approve and its guards are non-empty.</p>
      <table class="sign">
        <thead><tr><th>#</th><th>Rule</th><th>Mathematics review</th><th>Pedagogy review</th><th>Notes / required changes</th></tr></thead>
        <tbody>
            ${signRows}
        </tbody>
      </table>
      <div class="signatures">
        <div class="sig">
          <h4>Mathematics educator</h4>
          <div class="role">Confirms mathematical accuracy of rules, probes and interventions</div>
          <div class="line"></div><div class="cap">Name</div>
          <div class="line"></div><div class="cap">Signature &amp; date</div>
        </div>
        <div class="sig">
          <h4>Pedagogy reviewer</h4>
          <div class="role">Confirms age-appropriateness, fairness and classroom usability</div>
          <div class="line"></div><div class="cap">Name</div>
          <div class="line"></div><div class="cap">Signature &amp; date</div>
        </div>
        <div class="sig">
          <h4>Project owner</h4>
          <div class="role">Records the scope decision and the target rule count</div>
          <div class="line"></div><div class="cap">Target rule count</div>
          <div class="line"></div><div class="cap">Name &amp; date</div>
        </div>
      </div>
    </section>

    <footer>
      <span>Generated from <code>src/content/rules.ts</code> and <code>src/content/objectives.ts</code> by <code>npm run review:pack</code> · content version ${esc(contentVersion)} · fingerprint ${fingerprint}. Do not hand-edit.</span>
      <span>Not evidence of review · proposed content licence CC BY 4.0 (<code>docs/CONTENT-LICENCE.md</code>)</span>
    </footer>
  </main>
</div>
</body>
</html>
`;

    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, html, 'utf8');
    console.log(`wrote ${path.relative(ROOT, OUT)} (${rules.length} rules, ${objectives.length} objectives, ${html.length} chars, fingerprint ${fingerprint})`);
    console.log(`review pending — math: ${pendingMath}, pedagogy: ${pendingPedagogy}; rules without a coded guard: ${noGuard.length}`);
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
