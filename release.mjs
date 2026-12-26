#!/usr/bin/env node
/**
 * Axiom release artifact contract helper (node release.mjs <mode> [dir])
 *
 *   --contract        print the five artifacts + SHA256SUMS.txt and their URLs (default)
 *   --write-sums DIR  require all five artifacts in DIR and write DIR/SHA256SUMS.txt
 *   --verify DIR      re-hash the five artifacts in DIR and verify them against SHA256SUMS.txt
 *   --check           assert the contract strings agree across repo files
 *
 * Mirrors src/config/release.ts. No network access; never uploads anything.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

export const ARTIFACTS = [
  'Axiom-Windows-x64-Setup.exe',
  'Axiom-macOS-arm64.dmg',
  'Axiom-macOS-x64.dmg',
  'Axiom-Linux-x64.AppImage',
  'Axiom-Linux-x64.deb',
];
export const CHECKSUMS = 'SHA256SUMS.txt';
const REPO_SLUG = 'purysho/Axiom';

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function printContract() {
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  console.log(`Axiom desktop release contract (v${version})`);
  for (const name of [...ARTIFACTS, CHECKSUMS]) {
    console.log(`  ${name.padEnd(32)} https://github.com/${REPO_SLUG}/releases/latest/download/${name}`);
  }
  console.log('  workflow_dispatch = artifacts only; pushing a matching v* tag publishes the Release.');
}

function writeSums(dir) {
  const missing = ARTIFACTS.filter((name) => !fs.existsSync(path.join(dir, name)));
  if (missing.length > 0) {
    console.error(`Cannot write ${CHECKSUMS}: missing ${missing.join(', ')} in ${dir}`);
    process.exit(1);
  }
  const lines = ARTIFACTS.map((name) => `${sha256File(path.join(dir, name))}  ${name}`);
  fs.writeFileSync(path.join(dir, CHECKSUMS), `${lines.join('\n')}\n`, 'utf8');
  console.log(`Wrote ${path.join(dir, CHECKSUMS)} (${ARTIFACTS.length} files)`);
}

function verifySums(dir) {
  const sumsFile = path.join(dir, CHECKSUMS);
  if (!fs.existsSync(sumsFile)) {
    console.error(`Missing ${sumsFile}`);
    process.exit(1);
  }
  const entries = fs
    .readFileSync(sumsFile, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = /^([0-9a-f]{64})\s+\*?(.+)$/.exec(line);
      return match ? { hash: match[1], name: match[2] } : null;
    });
  if (entries.some((e) => e === null)) {
    console.error(`${CHECKSUMS} contains a malformed line`);
    process.exit(1);
  }
  const names = entries.map((e) => e.name).sort();
  const expected = [...ARTIFACTS].sort();
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    console.error(`${CHECKSUMS} must list exactly: ${ARTIFACTS.join(', ')}`);
    process.exit(1);
  }
  let failed = 0;
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (!fs.existsSync(file)) {
      console.error(`MISSING ${entry.name}`);
      failed += 1;
      continue;
    }
    const actual = sha256File(file);
    if (actual !== entry.hash) {
      console.error(`MISMATCH ${entry.name}`);
      failed += 1;
    } else {
      console.log(`OK ${entry.name} ${actual.slice(0, 12)}…`);
    }
  }
  if (failed > 0) {
    console.error(`Checksum verification failed for ${failed} file(s).`);
    process.exit(1);
  }
  console.log(`All ${entries.length} checksums verified in ${dir}`);
}

function checkContract() {
  const files = {
    'electron-builder.yml': ['Axiom-Windows-x64-Setup.${ext}', 'Axiom-macOS-${arch}.${ext}', 'Axiom-Linux-x64.${ext}'],
    '.github/workflows/desktop-release.yml': ARTIFACTS,
    'README.md': ARTIFACTS.map((name) => `releases/latest/download/${name}`),
    'docs/release.md': [...ARTIFACTS, CHECKSUMS],
    'tests/release-contract.test.ts': ARTIFACTS,
    'tests/e2e.spec.js': [...ARTIFACTS, CHECKSUMS],
  };
  const missing = [];
  for (const [rel, needles] of Object.entries(files)) {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) {
      missing.push(`${rel} (file missing)`);
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    for (const needle of needles) {
      if (!text.includes(needle)) missing.push(`${rel} is missing "${needle}"`);
    }
  }
  if (missing.length > 0) {
    console.error('Release contract drift detected:');
    for (const m of missing) console.error(`  - ${m}`);
    process.exit(1);
  }
  console.log('Release contract check: all 5 artifacts (+ SHA256SUMS.txt) referenced consistently.');
}

const [mode = '--contract', dir = 'release'] = process.argv.slice(2);
if (mode === '--contract') printContract();
else if (mode === '--write-sums') writeSums(dir);
else if (mode === '--verify') verifySums(dir);
else if (mode === '--check') checkContract();
else {
  console.error(`Unknown mode "${mode}". Use --contract, --write-sums DIR, --verify DIR or --check.`);
  process.exit(2);
}
