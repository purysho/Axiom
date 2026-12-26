import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALL_RELEASE_FILENAMES,
  APP_VERSION,
  ARTIFACTS,
  CHECKSUMS_FILENAME,
  RELEASES_LATEST_URL,
  REPO_SLUG,
  releaseDownloadUrl,
  shieldsBadgeUrl,
} from '../src/config/release';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel: string): boolean => fs.existsSync(path.join(ROOT, rel));

const EXPECTED_ARTIFACTS = [
  'Axiom-Windows-x64-Setup.exe',
  'Axiom-macOS-arm64.dmg',
  'Axiom-macOS-x64.dmg',
  'Axiom-Linux-x64.AppImage',
  'Axiom-Linux-x64.deb',
];

describe('Release artifact contract (single source of truth)', () => {
  it('lists exactly the five installers plus SHA256SUMS.txt', () => {
    expect(REPO_SLUG).toBe('purysho/Axiom');
    expect(ARTIFACTS.map((a) => a.filename)).toEqual(EXPECTED_ARTIFACTS);
    expect(ALL_RELEASE_FILENAMES).toEqual([...EXPECTED_ARTIFACTS, 'SHA256SUMS.txt']);
    expect(CHECKSUMS_FILENAME).toBe('SHA256SUMS.txt');
    expect(RELEASES_LATEST_URL).toBe('https://github.com/purysho/Axiom/releases/latest/download');
    for (const name of ALL_RELEASE_FILENAMES) {
      expect(releaseDownloadUrl(name)).toBe(`https://github.com/purysho/Axiom/releases/latest/download/${name}`);
    }
  });

  it('keeps package.json, electron-builder.yml, the release workflow, README, docs and tests in lockstep', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string; main?: string; scripts?: Record<string, string> };
    expect(pkg.version).toBe(APP_VERSION);
    expect(pkg.main).toBe('electron/main.cjs');
    expect(pkg.scripts?.['test:e2e']).toBeTruthy();
    expect(pkg.scripts?.['capture:screenshots']).toBeTruthy();
    expect(pkg.scripts?.['capture:brand']).toBeTruthy();
    expect(pkg.scripts?.['typecheck']).toBeTruthy();

    // electron-builder.yml
    const builder = read('electron-builder.yml');
    expect(builder).toContain('appId: org.purysho.axiom');
    expect(builder).toContain('productName: Axiom');
    expect(builder).toContain('Axiom-Windows-x64-Setup.${ext}');
    expect(builder).toContain('Axiom-macOS-${arch}.${ext}');
    expect(builder).toContain('Axiom-Linux-x64.${ext}');
    expect(builder).toMatch(/\n\s*identity:\s*null\s*\n/); // unsigned (identity: null) — no signing is claimed

    // desktop-release.yml
    const workflow = read('.github/workflows/desktop-release.yml');
    for (const name of ALL_RELEASE_FILENAMES) {
      expect(workflow, `desktop-release.yml must reference ${name}`).toContain(name);
    }

    // release.mjs helper
    const helper = read('release.mjs');
    for (const name of EXPECTED_ARTIFACTS) expect(helper).toContain(name);

    // README: real download URLs
    const readme = read('README.md');
    for (const name of ALL_RELEASE_FILENAMES) {
      expect(readme, `README must link ${name}`).toContain(releaseDownloadUrl(name));
    }
    expect(readme).toContain('404');

    // docs/release.md
    const releaseDoc = read('docs/release.md');
    for (const name of ALL_RELEASE_FILENAMES) expect(releaseDoc).toContain(name);

    // In-app Download panel consumes the contract instead of hardcoding filenames.
    const panel = read('src/app/components/DownloadPanel.tsx');
    expect(panel).toContain('releaseDownloadUrl');
    expect(panel).toContain('ARTIFACTS');
    expect(panel).toContain('latest published GitHub Release');
    expect(panel).not.toContain('Before tagging');
    for (const name of EXPECTED_ARTIFACTS) expect(panel, 'DownloadPanel must not hardcode filenames').not.toContain(name);

    // e2e spec carries the same six filenames.
    const e2e = read('tests/e2e.spec.js');
    for (const name of ALL_RELEASE_FILENAMES) expect(e2e).toContain(name);
  });

  it('uses the agreed shields badge format per platform', () => {
    const byId = (id: string) => {
      const a = ARTIFACTS.find((x) => x.id === id);
      if (!a) throw new Error(`missing artifact ${id}`);
      return a;
    };
    const win = shieldsBadgeUrl(byId('win-x64'));
    expect(win).toContain('Windows_x64-v0.1.0-0067c0');
    expect(win).not.toContain('logo=');

    for (const id of ['mac-arm64', 'mac-x64']) {
      const badge = shieldsBadgeUrl(byId(id));
      expect(badge).toContain('logo=apple');
      expect(badge).toContain('2f2f2f');
    }

    const linux = shieldsBadgeUrl(byId('linux-appimage'));
    expect(linux).toContain('fcc624');
    expect(linux).toContain('logo=linux');
    expect(linux).toContain('Linux_AppImage-v0.1.0');

    const deb = shieldsBadgeUrl(byId('linux-deb'));
    expect(deb).toContain('a80030');
    expect(deb).toContain('logo=debian');

    const readme = read('README.md');
    for (const artifact of ARTIFACTS) expect(readme, `README badge for ${artifact.id}`).toContain(shieldsBadgeUrl(artifact));
  });

  it('ships a 1600×900 social preview PNG and complete PWA manifest icons', () => {
    const pngPath = path.join(ROOT, 'public/icons/social-preview.png');
    expect(fs.existsSync(pngPath)).toBe(true);
    const buf = fs.readFileSync(pngPath);
    expect([...buf.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(buf.readUInt32BE(16)).toBe(1600);
    expect(buf.readUInt32BE(20)).toBe(900);

    // README hero: 1600×720 PNG rendered by `npm run capture:brand` and linked at the top of the README.
    const heroRel = 'docs/assets/hero.png';
    expect(read('README.md')).toContain(`](${heroRel})`);
    const hero = fs.readFileSync(path.join(ROOT, heroRel));
    expect([...hero.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(hero.readUInt32BE(16)).toBe(1600);
    expect(hero.readUInt32BE(20)).toBe(720);

    const manifest = JSON.parse(read('public/manifest.webmanifest')) as {
      name: string;
      icons: { src: string; sizes: string; type: string }[];
    };
    expect(manifest.name).toContain('Axiom');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    for (const icon of manifest.icons) {
      expect(exists(path.join('public', icon.src)), `manifest icon ${icon.src} missing`).toBe(true);
    }
    expect(manifest.icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === '512x512')).toBe(true);
  });

  it('defines the CI, Pages and release trigger policies in the workflows', () => {
    const ci = read('.github/workflows/ci.yml');
    expect(ci).toContain('npm ci');
    expect(ci).toContain('npm run typecheck');
    expect(ci).toContain('npm test');
    expect(ci).toContain('npm run build');
    expect(ci).toContain('npx playwright install --with-deps chromium');
    expect(ci).toContain('npm run test:e2e');

    const pages = read('.github/workflows/pages.yml');
    expect(pages).toContain('actions/deploy-pages');
    expect(pages).toContain('actions/upload-pages-artifact');
    expect(pages).toContain('dist');

    const release = read('.github/workflows/desktop-release.yml');
    expect(release).toContain('workflow_dispatch');
    expect(release).toMatch(/tags:\s*\n\s*-\s*'v\*'/);
    expect(release).toContain('node release.mjs --write-sums');
    expect(release).toContain('node release.mjs --verify');
    expect(release).toContain('--smoke');
    expect(release).toContain('gh release create');
    expect(release).toContain('already exists');
    expect(release).toContain('if: github.ref_type == \'tag\'');
    expect(release).toContain('--publish never');
  });

  it('Playwright serves the production dist/ build and omits workspace-only files from the repo', () => {
    const config = read('playwright.config.js');
    expect(config).toContain('node scripts/serve-dist.mjs');
    expect(config).toContain('127.0.0.1:4173');
    expect(config).toContain('testMatch');

    const gitignore = exists('.gitignore') ? read('.gitignore') : '';
    for (const ignored of ['node_modules', 'dist', 'release', 'test-results', 'playwright-report']) {
      expect(gitignore, `.gitignore should ignore ${ignored}`).toContain(ignored);
    }
  });
});
