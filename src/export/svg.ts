import { type Exercise } from '../content/schemas';
import { formatLinearForm, formatRational, makeRational, rToNumber } from '../core/rational';

function xmlEscape(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Build a self-contained SVG card for any exercise (with graph plot when applicable). */
export function buildExerciseSvg(ex: Exercise): string {
  const width = 960;
  const height = 540;
  const title = ex.prompt.length > 84 ? `${ex.prompt.slice(0, 81)}…` : ex.prompt;
  const lines: string[] = [];
  lines.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${xmlEscape(ex.spokenExpression)}">`);
  lines.push(`<title>Axiom exercise: ${xmlEscape(ex.expression)}</title>`);
  lines.push(`<rect width="${width}" height="${height}" fill="#F7F5EF"/>`);
  lines.push(`<rect x="0" y="0" width="${width}" height="12" fill="#173047"/>`);
  lines.push(`<text x="48" y="70" font-family="system-ui,sans-serif" font-size="22" font-weight="700" fill="#173047">Axiom · ${xmlEscape(ex.objectiveId)}</text>`);
  lines.push(`<text x="48" y="104" font-family="system-ui,sans-serif" font-size="17" fill="#4A5F72">${xmlEscape(title)}</text>`);
  lines.push(`<rect x="48" y="130" width="864" height="112" rx="10" fill="#FFFFFF" stroke="#D6D0C2"/>`);
  lines.push(`<rect x="48" y="130" width="8" height="112" rx="4" fill="#187D78"/>`);
  lines.push(`<text x="80" y="198" font-family="ui-monospace,Consolas,monospace" font-size="38" font-weight="700" fill="#173047">${xmlEscape(ex.expression)}</text>`);

  if (ex.plotTask) {
    const m = Number(ex.plotTask.m1.n) / Number(ex.plotTask.m1.d);
    const c = Number(ex.plotTask.c1.n) / Number(ex.plotTask.c1.d);
    const m2 = ex.plotTask.m2 ? Number(ex.plotTask.m2.n) / Number(ex.plotTask.m2.d) : 0;
    const c2 = ex.plotTask.c2 ? Number(ex.plotTask.c2.n) / Number(ex.plotTask.c2.d) : 21;
    const xMin = -1, xMax = 8, yMin = -2, yMax = Math.max(24, c2 + 4);
    const px = (x: number) => 60 + ((x - xMin) / (xMax - xMin)) * 360;
    const py = (y: number) => 474 - ((y - yMin) / (yMax - yMin)) * 280;
    lines.push(`<rect x="48" y="262" width="430" height="226" rx="10" fill="#FFFFFF" stroke="#D6D0C2"/>`);
    lines.push(`<line x1="${px(xMin)}" y1="${py(0)}" x2="${px(xMax)}" y2="${py(0)}" stroke="#173047" stroke-width="2"/>`);
    lines.push(`<line x1="${px(0)}" y1="${py(yMin)}" x2="${px(0)}" y2="${py(yMax)}" stroke="#173047" stroke-width="2"/>`);
    lines.push(`<line x1="${px(xMin)}" y1="${py(m * xMin + c)}" x2="${px(xMax)}" y2="${py(m * xMax + c)}" stroke="#187D78" stroke-width="3"/>`);
    lines.push(`<line x1="${px(xMin)}" y1="${py(m2 * xMin + c2)}" x2="${px(xMax)}" y2="${py(m2 * xMax + c2)}" stroke="#E9B44C" stroke-width="3" stroke-dasharray="7 4"/>`);
    lines.push(`<text x="66" y="288" font-family="ui-monospace,monospace" font-size="14" fill="#187D78">${xmlEscape(ex.plotTask.label1)}</text>`);
    if (ex.plotTask.label2) {
      lines.push(`<text x="66" y="308" font-family="ui-monospace,monospace" font-size="14" fill="#8a6410">${xmlEscape(ex.plotTask.label2)}</text>`);
    }
    if (ex.plotTask.targetY && ex.plotTask.m1) {
      const xHit = (rToNumber(ex.plotTask.targetY) - c) / m;
      lines.push(`<circle cx="${px(xHit)}" cy="${py(rToNumber(ex.plotTask.targetY))}" r="6" fill="#173047" stroke="#E9B44C" stroke-width="2.5"/>`);
    }
  }

  const stepsX = ex.plotTask ? 500 : 48;
  const stepsW = ex.plotTask ? 412 : 864;
  lines.push(`<rect x="${stepsX}" y="262" width="${stepsW}" height="226" rx="10" fill="#FFFFFF" stroke="#D6D0C2"/>`);
  lines.push(`<text x="${stepsX + 20}" y="292" font-family="system-ui,sans-serif" font-size="15" font-weight="700" fill="#173047">Worked steps</text>`);
  ex.workedSteps.slice(0, 4).forEach((st, i) => {
    const y = 322 + i * 42;
    const expr = st.expression.length > 44 ? `${st.expression.slice(0, 41)}…` : st.expression;
    const reason = st.reason.length > 54 ? `${st.reason.slice(0, 51)}…` : st.reason;
    lines.push(`<text x="${stepsX + 20}" y="${y}" font-family="ui-monospace,monospace" font-size="16" font-weight="700" fill="#173047">${i + 1}. ${xmlEscape(expr)}</text>`);
    lines.push(`<text x="${stepsX + 20}" y="${y + 18}" font-family="system-ui,sans-serif" font-size="13" fill="#4A5F72">${xmlEscape(reason)}</text>`);
  });
  lines.push(`<text x="48" y="520" font-family="system-ui,sans-serif" font-size="12" fill="#4A5F72">Exact key: ${xmlEscape(ex.answerDisplay)} · Seed ${xmlEscape(ex.seed)} · Formative use only — not an exam record</text>`);
  lines.push(`</svg>`);
  return lines.join('\n');
}

/** Build a standalone SVG graph for a linear equation exercise like y = mx + c. */
export function buildLineGraphSvg(m: number, c: number, label: string): string {
  const xMin = -4, xMax = 6, yMin = -6, yMax = 12;
  const px = (x: number) => 50 + ((x - xMin) / (xMax - xMin)) * 560;
  const py = (y: number) => 350 - ((y - yMin) / (yMax - yMin)) * 300;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="660" height="400" viewBox="0 0 660 400" role="img" aria-label="${xmlEscape(label)} graph">`,
    `<rect width="660" height="400" fill="#FFFFFF"/>`,
    `<rect x="0" y="0" width="660" height="6" fill="#173047"/>`,
  ];
  for (let x = -4; x <= 6; x += 1) {
    parts.push(`<line x1="${px(x)}" y1="${py(yMin)}" x2="${px(x)}" y2="${py(yMax)}" stroke="#ECE8DC" stroke-width="1"/>`);
    if (x % 2 === 0) parts.push(`<text x="${px(x)}" y="${py(0) + 16}" text-anchor="middle" font-size="11" fill="#4A5F72">${x}</text>`);
  }
  for (let y = -4; y <= 12; y += 2) {
    parts.push(`<line x1="${px(xMin)}" y1="${py(y)}" x2="${px(xMax)}" y2="${py(y)}" stroke="#ECE8DC" stroke-width="1"/>`);
    parts.push(`<text x="${px(0) - 8}" y="${py(y) + 4}" text-anchor="end" font-size="11" fill="#4A5F72">${y}</text>`);
  }
  parts.push(`<line x1="${px(xMin)}" y1="${py(0)}" x2="${px(xMax)}" y2="${py(0)}" stroke="#173047" stroke-width="2"/>`);
  parts.push(`<line x1="${px(0)}" y1="${py(yMin)}" x2="${px(0)}" y2="${py(yMax)}" stroke="#173047" stroke-width="2"/>`);
  parts.push(`<line x1="${px(xMin)}" y1="${py(m * xMin + c)}" x2="${px(xMax)}" y2="${py(m * xMax + c)}" stroke="#187D78" stroke-width="3.5"/>`);
  parts.push(`<text x="20" y="34" font-family="system-ui,sans-serif" font-size="18" font-weight="700" fill="#173047">${xmlEscape(label)}</text>`);
  parts.push(`</svg>`);
  return parts.join('\n');
}

/** Convert an SVG string to a PNG Blob using browser canvas (offline, no dependencies). */
export async function svgToPngBlob(svg: string, width = 960, height = 540): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width * 2;
        canvas.height = height * 2;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error('Canvas not available'));
          return;
        }
        ctx.fillStyle = '#F7F5EF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('PNG encoding failed'));
        }, 'image/png');
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not render SVG'));
    };
    img.src = url;
  });
}

/** Utility used by tests/UI: format y = mx + c */
export function formatLineLabel(m: number, c: number): string {
  return `y = ${formatLinearForm(makeRational(m), makeRational(c))}`;
}

/** Utility used by tests: format rational for display */
export function formatAnswer(r: { n: string; d: string }): string {
  return formatRational(r);
}
