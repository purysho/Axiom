import { type Assignment, type AttemptRecord } from '../content/schemas';
import { type StoredWorkspace } from '../storage/repository';

export const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10 MB

function sanitiseFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 80);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function triggerDownload(filename: string, content: string, mimeType: string): void {
  const safeName = sanitiseFilename(filename);
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Export a versioned .axiom.json assignment file. */
export function exportAssignmentJson(assignment: Assignment): void {
  const payload = {
    schema: 'axiom.assignment.v1',
    exportedAt: new Date().toISOString(),
    assignment,
  };
  triggerDownload(
    `Axiom-${assignment.id}-r${assignment.revision}.axiom.json`,
    JSON.stringify(payload, null, 2),
    'application/json',
  );
}

/** Export student response JSON for manual return to teacher. */
export function exportResponseJson(
  assignment: Assignment,
  attempts: AttemptRecord[],
  alias: string,
): void {
  const payload = {
    schema: 'axiom.response.v1',
    assignmentId: assignment.id,
    assignmentRevision: assignment.revision,
    alias: alias || 'Guest',
    exportedAt: new Date().toISOString(),
    note: 'Formative local evidence only. Not tamper-proof or a secure exam record.',
    attempts,
  };
  triggerDownload(
    `Axiom-${assignment.id}-response.json`,
    JSON.stringify(payload, null, 2),
    'application/json',
  );
}

/** Export full workspace backup JSON. */
export function exportBackupJson(workspace: StoredWorkspace): void {
  const date = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `Axiom-backup-${date}.json`,
    JSON.stringify(workspace, null, 2),
    'application/json',
  );
}

/** Neutralise spreadsheet formula prefixes before CSV quoting (§9.1). */
function csvCell(value: string | number | boolean | undefined | null): string {
  const raw = String(value ?? '');
  const neutralised = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralised.replace(/"/g, '""')}"`;
}

export function exportAttemptsCsv(attempts: AttemptRecord[]): void {
  const header = ['Attempt ID', 'Timestamp', 'Objective', 'Exercise', 'Raw Answer', 'Verdict', 'Hints Used', 'Diagnosis Status', 'Transfer', 'Teacher Override'];
  const rows = attempts.map((a) => [
    a.id,
    a.timestamp,
    a.objectiveId,
    a.exerciseId,
    a.rawAnswer,
    a.verdict,
    a.hintsUsed,
    a.diagnosis.status,
    a.isTransfer ? 'yes' : 'no',
    a.teacherOverride?.note ?? '',
  ]);
  const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
  const date = new Date().toISOString().slice(0, 10);
  triggerDownload(`Axiom-evidence-${date}.csv`, csv, 'text/csv;charset=utf-8');
}

/** Export a standalone, offline-ready interactive HTML assignment with ZERO external CDNs or fonts. */
export function exportStandaloneHtml(assignment: Assignment): void {
  const dataJson = safeJsonForScript(assignment);
  const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Axiom Activity — ${escapeHtml(assignment.title)}</title>
<style>
  :root{--navy:#173047;--cream:#F7F5EF;--teal:#187D78;--amber:#E9B44C;--ink:#173047;--muted:#4A5F72;--border:#D8D3C7}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:var(--cream);color:var(--ink);line-height:1.5;padding:1.25rem}
  .wrap{max-width:760px;margin:0 auto}
  header{border-bottom:2px solid var(--navy);padding-bottom:.75rem;margin-bottom:1.25rem;display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:.5rem}
  h1{margin:0;font-size:1.35rem}
  .badge{background:var(--amber);color:var(--navy);padding:.15rem .55rem;border-radius:999px;font-size:.78rem;font-weight:700}
  .card{background:#fff;border:1px solid var(--border);border-radius:10px;padding:1rem 1.2rem;margin-bottom:1rem}
  .expr{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:1.35rem;font-weight:700;padding:.6rem .8rem;background:var(--cream);border-radius:6px;margin:.6rem 0}
  label{display:block;font-size:.9rem;font-weight:600;margin:.5rem 0 .25rem}
  input,textarea{width:100%;padding:.6rem .75rem;font-size:1rem;border:1px solid var(--muted);border-radius:6px;font-family:ui-monospace,monospace}
  button{background:var(--teal);color:#fff;border:0;border-radius:6px;padding:.55rem 1rem;font-size:.95rem;font-weight:600;cursor:pointer;margin-top:.6rem;margin-right:.5rem}
  button.sec{background:var(--navy)}
  button.ghost{background:transparent;color:var(--navy);border:1px solid var(--navy)}
  .fb{margin-top:.6rem;padding:.55rem .75rem;border-radius:6px;font-size:.9rem;background:#E8F4F3;border-left:4px solid var(--teal)}
  .note{font-size:.82rem;color:var(--muted)}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${escapeHtml(assignment.title)}</h1>
      <div class="note">Axiom standalone offline activity · Revision ${assignment.revision} · Seed: ${escapeHtml(assignment.spec.seed)}</div>
    </div>
    <span class="badge">Offline · No account needed</span>
  </header>
  <p class="note">Work through the problems below. Export your response JSON when finished to return it to your teacher.</p>
  <div id="items"></div>
  <div class="card">
    <label for="alias">Optional alias (no full real name required)</label>
    <input id="alias" placeholder="e.g. Desk-4" />
    <button id="exportBtn" class="sec">Export response JSON</button>
    <button id="printBtn" class="ghost">Print</button>
  </div>
</div>
<script id="axiom-data" type="application/json">${dataJson}</script>
<script>
(function(){
  const assignment = JSON.parse(document.getElementById('axiom-data').textContent);
  const host = document.getElementById('items');
  const responses = {};
  assignment.exercises.forEach((ex, i) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = '<strong>Problem ' + (i+1) + '</strong><p style="margin:.25rem 0">' +
      ex.prompt.replace(/</g,'&lt;') + '</p>' +
      '<div class="expr">' + ex.expression.replace(/</g,'&lt;') + '</div>' +
      '<label>Your answer</label><input data-i="' + i + '" class="ans" placeholder="Type your answer..." />' +
      '<label>Optional working</label><textarea data-i="' + i + '" class="wrk" rows="2" placeholder="One step per line..."></textarea>' +
      '<button data-h="' + i + '" class="ghost">Hint</button>' +
      '<div class="fb" id="fb-' + i + '" hidden></div>';
    host.appendChild(card);
  });
  host.addEventListener('click', (e) => {
    const h = e.target.getAttribute && e.target.getAttribute('data-h');
    if (h !== null) {
      const i = Number(h);
      const ex = assignment.exercises[i];
      const fb = document.getElementById('fb-' + i);
      fb.hidden = false;
      fb.textContent = ex.hints && ex.hints[0] ? ex.hints[0] : 'Try checking your steps carefully.';
    }
  });
  document.getElementById('exportBtn').addEventListener('click', () => {
    const alias = document.getElementById('alias').value || 'Guest';
    const attempts = assignment.exercises.map((ex, i) => {
      const ans = document.querySelector('.ans[data-i="' + i + '"]').value.trim();
      const wrk = document.querySelector('.wrk[data-i="' + i + '"]').value.split('\\n').map(s=>s.trim()).filter(Boolean);
      return {
        id: 'offline-' + (i+1) + '-' + Date.now(),
        assignmentId: assignment.id,
        assignmentRevision: assignment.revision,
        exerciseId: ex.id,
        objectiveId: ex.objectiveId,
        timestamp: new Date().toISOString(),
        rawAnswer: ans,
        workingLines: wrk,
        verdict: 'unknown',
        hintsUsed: 0,
        probeResponses: [],
        diagnosis: { status: 'unknown', candidates: [], unknownRetained: true, explanation: 'Pending teacher import recomputation.', firstErrorLine: null, probeBudgetUsed: 0, recommendedInterventionId: null, ruleVersion: 'standalone', policyVersion: 'standalone' },
        isTransfer: Boolean(ex.isTransfer)
      };
    });
    const payload = { schema: 'axiom.response.v1', assignmentId: assignment.id, assignmentRevision: assignment.revision, alias, exportedAt: new Date().toISOString(), attempts };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Axiom-' + assignment.id + '-response.json';
    a.click();
  });
  document.getElementById('printBtn').addEventListener('click', () => window.print());
})();
</script>
</body>
</html>`;
  triggerDownload(`Axiom-${assignment.id}-r${assignment.revision}.html`, html, 'text/html;charset=utf-8');
}

/** Generate printable worksheet + separate answer key page (opened in new print window). */
export function exportPrintableWorksheet(assignment: Assignment, includeKey: boolean): void {
  const win = window.open('', '_blank', 'width=860,height=900');
  if (!win) return;
  const rows = assignment.exercises
    .map(
      (ex, i) => `
      <div class="q">
        <div class="qh"><strong>${i + 1}.</strong> ${escapeHtml(ex.prompt)}</div>
        <div class="expr">${escapeHtml(ex.expression)}</div>
        <div class="lines"></div>
      </div>`,
    )
    .join('');
  const keySection = includeKey
    ? `<div class="page-break"></div>
      <h2>Teacher Answer Key — ${escapeHtml(assignment.title)} (r${assignment.revision})</h2>
      <p class="note">Separate key sheet. Do not hand out with the student worksheet.</p>
      <ol>
        ${assignment.exercises
          .map(
            (ex) => `<li><strong>${escapeHtml(ex.expression)}</strong> → <span class="mono">${escapeHtml(ex.answerDisplay)}</span>
            <div class="note">${ex.workedSteps.map((s) => `${escapeHtml(s.expression)} (${escapeHtml(s.reason)})`).join(' → ')}</div></li>`,
          )
          .join('')}
      </ol>`
    : '';
  win.document.write(`<!doctype html><html><head><title>Print — ${escapeHtml(assignment.title)}</title>
  <style>
    body{font-family:system-ui,sans-serif;color:#173047;margin:24px;line-height:1.45}
    h1,h2{margin:0 0 6px}
    .note{font-size:12px;color:#4A5F72;margin-bottom:16px}
    .q{border-bottom:1px solid #D8D3C7;padding:12px 0;page-break-inside:avoid}
    .expr{font-family:ui-monospace,monospace;font-size:18px;font-weight:700;margin:6px 0}
    .lines{height:58px;border:1px dashed #B8B2A5;border-radius:4px;margin-top:6px}
    .mono{font-family:ui-monospace,monospace;font-weight:700}
    .page-break{page-break-before:always;padding-top:16px}
    @media print{button{display:none}}
  </style></head><body>
  <button onclick="window.print()" style="margin-bottom:12px;padding:8px 14px">Print / Save as PDF</button>
  <h1>${escapeHtml(assignment.title)}</h1>
  <div class="note">Axiom printable worksheet · Revision ${assignment.revision} · Seed: ${escapeHtml(assignment.spec.seed)} · Name/Alias: ______________________</div>
  ${rows}
  ${keySection}
  </body></html>`);
  win.document.close();
}

export function validateAssignmentImport(rawText: string): { ok: true; assignment: Assignment } | { ok: false; error: string } {
  if (rawText.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'File exceeds the 10 MB safety limit.' };
  }
  try {
    const parsed = JSON.parse(rawText);
    const assignment = parsed.assignment ?? parsed;
    if (!assignment || !assignment.id || !Array.isArray(assignment.exercises)) {
      return { ok: false, error: 'Missing required assignment fields (id, exercises).' };
    }
    if (assignment.exercises.length > 100) {
      return { ok: false, error: 'Assignment exceeds the 100-exercise safety limit.' };
    }
    return { ok: true, assignment: assignment as Assignment };
  } catch {
    return { ok: false, error: 'Could not parse JSON file. Check that the file is not corrupted.' };
  }
}

export function validateResponseImport(
  rawText: string,
): { ok: true; alias: string; assignmentId: string; attempts: AttemptRecord[] } | { ok: false; error: string } {
  if (rawText.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'File exceeds the 10 MB safety limit.' };
  }
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || !Array.isArray(parsed.attempts)) {
      return { ok: false, error: 'Invalid response JSON: missing attempts array.' };
    }
    return {
      ok: true,
      alias: String(parsed.alias ?? 'Guest'),
      assignmentId: String(parsed.assignmentId ?? 'unknown'),
      attempts: parsed.attempts as AttemptRecord[],
    };
  } catch {
    return { ok: false, error: 'Could not parse response JSON file.' };
  }
}
