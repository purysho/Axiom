#!/usr/bin/env node
/**
 * Generates Axiom's PWA icons and the 1600×900 social preview with zero
 * dependencies: a tiny RGBA canvas, a 5×7 pixel font and a zlib PNG encoder.
 * Outputs: public/icons/icon-192.png, icon-512.png, icon.svg, social-preview.png
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public', 'icons');

const NAVY = [23, 48, 71];
const TEAL = [24, 125, 120];
const AMBER = [233, 180, 76];
const CREAM = [247, 245, 239];
const WHITE = [255, 255, 255];
const MUTED = [74, 95, 114];
const BORDER = [214, 208, 194];

/* ----------------------------- 5×7 pixel font ----------------------------- */
const FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '/': ['00001', '00001', '00010', '00100', '01000', '10000', '10000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00000', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

/* ------------------------------- PNG encoder ------------------------------ */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter: none
    Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------ Tiny RGBA canvas --------------------------- */
class Canvas {
  constructor(w, h, bg = [0, 0, 0, 0]) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h * 4);
    if (bg[3] !== 0) this.fillRect(0, 0, w, h, bg);
  }

  blend(x, y, [r, g, b, a]) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return;
    const i = (y * this.w + x) * 4;
    const sa = a / 255;
    const da = this.data[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    this.data[i] = Math.round((r * sa + this.data[i] * da * (1 - sa)) / oa);
    this.data[i + 1] = Math.round((g * sa + this.data[i + 1] * da * (1 - sa)) / oa);
    this.data[i + 2] = Math.round((b * sa + this.data[i + 2] * da * (1 - sa)) / oa);
    this.data[i + 3] = Math.round(oa * 255);
  }

  /** Fill pixels whose 2×2 subsamples satisfy `inside(px, py)`. Gives light AA. */
  fillShape(x0, y0, x1, y1, inside, color) {
    const minX = Math.max(0, Math.floor(x0) - 1);
    const maxX = Math.min(this.w - 1, Math.ceil(x1) + 1);
    const minY = Math.max(0, Math.floor(y0) - 1);
    const maxY = Math.min(this.h - 1, Math.ceil(y1) + 1);
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        let hits = 0;
        for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
          if (inside(x + ox, y + oy)) hits++;
        }
        if (hits > 0) this.blend(x, y, [color[0], color[1], color[2], (color[3] ?? 255) * (hits / 4)]);
      }
    }
  }

  fillRect(x, y, w, h, color) {
    this.fillShape(x, y, x + w, y + h, (px, py) => px >= x && px <= x + w && py >= y && py <= y + h, color);
  }

  fillRoundRect(x, y, w, h, r, color) {
    const x1 = x + w;
    const y1 = y + h;
    this.fillShape(x, y, x1, y1, (px, py) => {
      if (px < x || px > x1 || py < y || py > y1) return false;
      const nx = Math.min(Math.max(px, x + r), x1 - r);
      const ny = Math.min(Math.max(py, y + r), y1 - r);
      return (px - nx) ** 2 + (py - ny) ** 2 <= r * r;
    }, color);
  }

  fillCircle(cx, cy, r, color) {
    this.fillShape(cx - r, cy - r, cx + r, cy + r, (px, py) => (px - cx) ** 2 + (py - cy) ** 2 <= r * r, color);
  }

  stroke(x1, y1, x2, y2, thickness, color) {
    const r = thickness / 2;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    this.fillShape(
      Math.min(x1, x2) - r,
      Math.min(y1, y2) - r,
      Math.max(x1, x2) + r,
      Math.max(y1, y2) + r,
      (px, py) => {
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
        const qx = x1 + t * dx;
        const qy = y1 + t * dy;
        return (px - qx) ** 2 + (py - qy) ** 2 <= r * r;
      },
      color,
    );
  }

  textWidth(text, scale, spacing = 1) {
    return (text.length * (5 + spacing) - spacing) * scale;
  }

  text(text, x, y, scale, color, spacing = 1) {
    let cursor = x;
    for (const ch of text.toUpperCase()) {
      const glyph = FONT[ch] ?? FONT[' '];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] === '1') {
            this.fillRect(cursor + col * scale, y + row * scale, scale, scale, color);
          }
        }
      }
      cursor += (5 + spacing) * scale;
    }
    return cursor - x;
  }
}

/* -------------------------------- Icon art -------------------------------- */
function drawMark(c, cx, cy, unit, opts = {}) {
  // unit = full mark height; A spans unit tall and ~0.72*unit wide.
  const apex = [cx, cy - unit * 0.42];
  const left = [cx - unit * 0.36, cy + unit * 0.36];
  const right = [cx + unit * 0.36, cy + unit * 0.36];
  const legT = unit * 0.1;
  c.stroke(apex[0], apex[1], left[0], left[1], legT, WHITE);
  c.stroke(apex[0], apex[1], right[0], right[1], legT, WHITE);
  const barY = cy + unit * 0.1;
  const f = (barY - apex[1]) / (left[1] - apex[1]);
  c.stroke(apex[0] - unit * 0.36 * f, barY, apex[0] + unit * 0.36 * f, barY, unit * 0.085, WHITE);
  if (opts.underline !== false) {
    c.stroke(cx - unit * 0.3, cy + unit * 0.5, cx + unit * 0.3, cy + unit * 0.5, unit * 0.055, opts.underlineColor ?? TEAL);
  }
  c.fillCircle(apex[0], apex[1], unit * 0.075, AMBER);
}

function buildIcon(size) {
  const c = new Canvas(size, size);
  const r = size * 0.21;
  c.fillRoundRect(0, 0, size, size, r, NAVY);
  // Subtle teal glow block in the lower-left corner of the tile.
  c.fillCircle(size * 0.16, size * 0.86, size * 0.22, [24, 125, 120, 70]);
  drawMark(c, size * 0.5, size * 0.5, size * 0.62);
  return c;
}

function buildSocialPreview() {
  const W = 1600;
  const H = 900;
  const c = new Canvas(W, H, CREAM);
  c.fillRect(0, 0, W, 18, NAVY);

  // Left hero tile
  c.fillRoundRect(84, 120, 620, 610, 44, NAVY);
  c.fillCircle(150, 660, 150, [24, 125, 120, 60]);
  drawMark(c, 394, 400, 440);
  c.text('BASELINE SEED RULES - REVIEW PENDING', 128, 780, 3, MUTED);

  // Title block
  const tx = 770;
  c.text('AXIOM', tx, 128, 24, NAVY);
  c.fillRect(tx, 330, 170, 10, TEAL);
  c.fillRect(tx + 184, 330, 46, 10, AMBER);
  c.fillRect(tx + 244, 330, 24, 10, NAVY);
  c.text('DIAGNOSTIC MATHEMATICS', tx, 372, 5, NAVY);
  c.text('WORKBENCH', tx, 428, 5, TEAL);

  // Sample exercise cards
  const cardY = 512;
  const cardH = 158;
  c.fillRoundRect(tx, cardY, 356, cardH, 16, WHITE);
  c.fillRoundRect(tx, cardY, 356, cardH, 16, BORDER);
  c.fillRoundRect(tx + 2, cardY + 2, 352, cardH - 4, 14, WHITE);
  c.fillRoundRect(tx, cardY, 12, cardH, 6, TEAL);
  c.text('3/4 + 1/6', tx + 34, cardY + 30, 6, NAVY);
  c.text('EXACT ARITHMETIC', tx + 34, cardY + 104, 3, MUTED);

  const tx2 = tx + 384;
  c.fillRoundRect(tx2, cardY, 356, cardH, 16, BORDER);
  c.fillRoundRect(tx2 + 2, cardY + 2, 352, cardH - 4, 14, WHITE);
  c.fillRoundRect(tx2, cardY, 12, cardH, 6, AMBER);
  c.text('4(X + 3) = 28', tx2 + 34, cardY + 34, 4, NAVY);
  c.text('STEP ANALYSIS', tx2 + 34, cardY + 104, 3, MUTED);

  c.text('LOCAL-FIRST - OFFLINE - NO TRACKING', tx, 720, 4, TEAL);
  c.text('FREE + OPEN SOURCE - NO ACCOUNTS - NO TELEMETRY', tx, 766, 3, MUTED);

  // Bottom tagline
  c.fillRect(84, 824, W - 168, 2, BORDER);
  c.text('EVERY MISTAKE IS AN OPPORTUNITY TO UNDERSTAND', 84, 846, 4, NAVY);
  return c;
}

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" role="img" aria-label="Axiom app icon">
  <rect width="512" height="512" rx="108" fill="#173047"/>
  <circle cx="82" cy="440" r="112" fill="#187D78" opacity="0.28"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M256 110 L146 392" stroke="#FFFFFF" stroke-width="52"/>
    <path d="M256 110 L366 392" stroke="#FFFFFF" stroke-width="52"/>
    <path d="M191 350 H321" stroke="#FFFFFF" stroke-width="44"/>
    <path d="M177 464 H335" stroke="#187D78" stroke-width="28"/>
  </g>
  <circle cx="256" cy="110" r="33" fill="#E9B44C"/>
</svg>
`;

/* --------------------------------- Output --------------------------------- */
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const size of [192, 512]) {
  const canvas = buildIcon(size);
  const file = path.join(OUT_DIR, `icon-${size}.png`);
  fs.writeFileSync(file, encodePng(size, size, canvas.data));
  console.log(`wrote ${path.relative(ROOT, file)} (${size}x${size})`);
}

fs.writeFileSync(path.join(OUT_DIR, 'icon.svg'), ICON_SVG, 'utf8');
console.log('wrote public/icons/icon.svg');

const preview = buildSocialPreview();
const previewFile = path.join(OUT_DIR, 'social-preview.png');
fs.writeFileSync(previewFile, encodePng(1600, 900, preview.data));
console.log('wrote public/icons/social-preview.png (1600x900)');
