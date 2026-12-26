# HANDOFF — Axiom 0.1.0 (technical preview)

Axiom is a free, local-first diagnostic mathematics workbench built to AX-SRS-001 and the Shipping Playbook. It has no backend, no accounts, no telemetry, no CDNs, no external fonts and no paid APIs. The 11 included misconception rules are **baseline seed rules pending educator review** and are labelled as such throughout the app and documentation.

## What is in the tree

- **Exact core** (`src/core/`): BigInt rational/linear kernel, bounded parser, equivalence checking, first-error vs. propagated step analysis.
- **Five engines** (`src/engines/`): Variant (seeded, reproducible generation; infeasible constraints rejected, never relaxed), Misstep (guarded rules + discriminating probes; a wrong answer alone is only ever `candidate`), Balance, Plot (exact rational intersections), Proof.
- **Content** (`src/content/`): 11 objectives, 11 baseline rule families (`baseline-seed`, `review: pending`), content-pack validator (public packs require `status: "reviewed"` with both approvals and non-empty guards).
- **Learning evidence** (`src/learning/`): M0–M4 heuristics with 1/3/7/14-day review schedule — heuristics pending educator calibration, not mastery percentages.
- **Storage** (`src/storage/`): IndexedDB `axiom` v2 (`meta`, `assignments`, `attempts`), one-time migration from legacy `localStorage` key `axiom.local.v1` (kept as a backup), localStorage fallback, guest mode writes nothing, conflict-aware response merge.
- **App** (`src/app/`): Student Player, Teacher Studio (generator in a Web Worker with timeout fallback, freeze revisions, exports, imports, annotations, backup/delete, in-app download panel), Classroom Mode, Coverage, SVG/PNG item card export, Help.
- **Offline/PWA**: `public/manifest.webmanifest`, generated `dist/sw.js` with a versioned cache (`axiom-<version>-<hash>`), strict CSP, zero external requests.
- **Desktop (provisional Electron target, ADR-002)**: `electron/main.cjs` + `electron/preload.cjs` (hardened `webPreferences`, permission denial, navigation blocking, `--smoke` hidden-window check), `electron-builder.yml`.
- **Release contract** (single source `src/config/release.ts`): `Axiom-Windows-x64-Setup.exe`, `Axiom-macOS-arm64.dmg`, `Axiom-macOS-x64.dmg`, `Axiom-Linux-x64.AppImage`, `Axiom-Linux-x64.deb`, `SHA256SUMS.txt`; mirrored in `electron-builder.yml`, `.github/workflows/desktop-release.yml`, README badges/table, `docs/release.md`, `release.mjs`, the in-app Download panel, `tests/e2e.spec.js` and `tests/release-contract.test.ts`.
- **Workflows**: `.github/workflows/ci.yml` (typecheck, content validation, unit tests, build, SW cache check; separate Chromium e2e job with `npx playwright install --with-deps chromium`), `pages.yml` (deploy `dist/` to GitHub Pages from `main`), `desktop-release.yml` (`workflow_dispatch` = candidate artifacts only; only `v*` tags publish, version must match, existing Releases are never overwritten, checksums generated and verified).
- **Docs**: `README.md`, `docs/HELP.md`, `docs/DECISIONS.md`, `docs/adr/README.md` (ADR-001…010), `docs/release.md`, `docs/SHIPPING-PLAYBOOK.md` (operative checklist — paste the owner's original attachment verbatim here if the repo should carry the original wording), `LICENSE` (MIT code + proposed CC BY 4.0 content), `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`.
- **Real screenshots**: `docs/screenshots/{student-diagnosis,teacher-studio,coverage,classroom-mode}.jpg`, each 1280×800, captured from the production `dist/` in Chromium by `npm run capture:screenshots`; referenced in the README table.

## Verification evidence (final runs, 25 December 2026, fresh Linux jobs)

| Check | Command | Result |
|---|---|---|
| Lockfile install | `npm ci --no-audit --no-fund` (with `ELECTRON_SKIP_BINARY_DOWNLOAD=1`) | exit 0 |
| Types | `npm run typecheck` | exit 0 |
| Unit/oracle/contract tests | `npm test` (Vitest 3.2.7) | **6 files passed, 37/37 tests passed** — generator-oracle 5, storage 6, release-contract 6, core-golden 10, evidence 6, content-pack 4 |
| Production build | `npm run build` | exit 0 — `index.html` 1.97 kB, CSS 10.68 kB (2.74 kB gzip), JS 374.77 kB (113.43 kB gzip), worker 65.18 kB, generated `dist/sw.js` cache `axiom-0.1.0-600e00bd08d2` |
| Content pack | `npm run validate:content` | `Content pack structure: VALID` — 11 rules, `review: pending` (baseline/draft guards relaxation only) |
| Release contract drift | `node release.mjs --check` | exit 0 — all five artifacts + `SHA256SUMS.txt` referenced consistently |
| Checksum helper | `node release.mjs --write-sums` / `--verify` on dummy artifacts in `/tmp` | 5 files OK, exit 0; tampered artifact → verification exit 1 as expected |
| Icons + social preview | `npm run generate:icons` | exit 0 — `icon-192.png`, `icon-512.png`, `icon.svg`, `social-preview.png` 1600×900 |
| Browser e2e | `npx playwright install --with-deps chromium` then `npm run build && npx playwright test` | **5 passed (3.3s)**, exit 0, Chromium headless shell 161.0.8219.4 (Playwright 1.66.1) |
| Screenshot capture | `npm run capture:screenshots` | exit 0 — 4 real 1280×800 JPEGs in `docs/screenshots/`, inspected |
| Cloud preview | Preview + rendered check | HTTP 200, 0 console/page errors, 0 external requests; Teacher Studio shows the download panel with six links and the 404-until-tagged note; "Freeze revision" produced `Frozen r1` |

### Notes on the e2e run

- Playwright/Chromium did **not** run without installing browser system libraries; `npx playwright install --with-deps chromium` was required in the sandbox (CI does the same).
- The first version of `tests/e2e.spec.js` had two wrong expectations, fixed against the real UI rather than changing app behaviour:
  1. Fractions render stacked, so the spec now asserts the accessible spoken `aria-label` (e.g. `2 over 3 plus 1 over 4`) instead of literal `2/3 + 1/4` text.
  2. For `4(x + 3) = 28` with working `4x + 3 = 28`, `4x = 25` and answer `x = 6`, no baseline rule matches, so the honest diagnosis is `unknown` with general guidance; the spec asserts that (plus `First error`, `Consistent with prev` and `Misstep note:`) rather than forcing `candidate`.
- The green run above is the final spec (after those edits). CI re-runs the same suite and is authoritative.

## Not verified in the authoring sandbox — do not claim otherwise

- **Electron runtime / `--smoke`**: not run here. Electron's binary download is skipped in this workspace (`ELECTRON_SKIP_BINARY_DOWNLOAD=1`). The desktop workflow runs `--smoke` on each native runner.
- **Native installers**: none were built, installed or launched here (no Windows/macOS and no electron-builder packaging run). `.exe`, `.dmg`, `.AppImage` and `.deb` exist only after the Desktop Release workflow runs on its native runners. Installers are **unsigned** (ADR-010); no signature is claimed. SmartScreen/Gatekeeper first-launch behaviour is documented but not observed on real machines.
- **GitHub Actions workflows**: not executed here (no GitHub repo/token in the sandbox). First real run is after the owner pushes `main`.
- **Browser matrix**: e2e ran in headless Chromium only, not Firefox/WebKit; CI runs Chromium.
- **Accessibility**: keyboard/focus styles and reduced-motion handling are implemented, but no manual WCAG 2.2 AA audit or screen-reader session has been done.
- **Content review**: 11 rules and curriculum mappings remain `baseline-seed` with `review: pending`. Evidence states M0–M4 are heuristics pending educator calibration. Nothing in the repo claims educator approval.
- **Storage**: browser storage is not encrypted at rest (documented). The 100,000-attempt scale target has not been load-tested.

## What is needed from the owner first

1. **Educator sign-off on the 11 baseline rules and their curriculum mappings**, plus a **target rule count** for the first public milestone — 11 now (technical preview), then 25 (prototype) / 50 (MVP) / 100 (v1.0.0) per `docs/DECISIONS.md`. This is the main release blocker; keep the version below 1.0.0 until it is resolved.
2. **Confirm the repository name `purysho/Axiom` and the licence split** — MIT for code, CC BY 4.0 for original educational content (ADR-007 is pending).
3. **Confirm Electron as the desktop target** (provisional per ADR-002; alternatives are web-only or Tauri — the web app works either way).

Then, in order:

4. Create the GitHub repo `purysho/Axiom`, extract `Axiom-source.zip` into it and push `main`.
5. **Settings → Pages → Source: GitHub Actions**. In the About panel set the website `https://purysho.github.io/Axiom/`, topics, and upload `public/icons/social-preview.png` as the social preview (workflows cannot set it with the default token).
6. Wait for **CI** to pass (the e2e job installs Chromium `--with-deps`). Confirm the **Deploy GitHub Pages** workflow succeeded.
7. Push the tag `v0.1.0` only when `package.json` version is `0.1.0`; the Desktop Release workflow builds on native runners, smoke-checks each app, generates and verifies `SHA256SUMS.txt`, then publishes. Until then the download links return **404 by design** (stated in the README and the in-app download panel).
8. After the Release appears, verify the six URLs return HTTP 200 and install/launch on at least one real machine per OS you can reach; record unsigned-installer behaviour here.

See `docs/DECISIONS.md` for the decision log and `docs/adr/README.md` for decisions and reversal paths.

## Handoff archive (`Axiom-source.zip`)

The archive is built from an explicit allowlist, then verified **against the archive itself**: `zipfile.testzip()` integrity, forbidden paths absent, required paths present.

- **Included**: `.github/workflows/{ci,pages,desktop-release}.yml`, `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `HANDOFF.md`, `LICENSE`, `README.md`, `SECURITY.md`, `docs/` (including `SHIPPING-PLAYBOOK.md`, `HELP.md`, `DECISIONS.md`, `release.md`, `adr/README.md` and the four real `screenshots/*.jpg`), `electron/{main,preload}.cjs`, `electron-builder.yml`, `index.html`, `package.json`, `package-lock.json`, `playwright.config.js`, `public/` (manifest + icons), `release.mjs`, `scripts/` (serve-dist, generate-icons, capture-screenshots, validate-content), `src/**`, `tests/**` (6 Vitest suites + Playwright spec), `tsconfig.json`, `vite.config.ts`.
- **Excluded**: `node_modules/`, `dist/`, `release/`, `out/`, `test-results/`, `playwright-report/`, `coverage/`, `wrangler.jsonc`, `freecode.jsonc`, `.freecode-source-ready`, `AGENTS.md` (workspace file), `*.zip`, `*.log`, `.env*`, `.pw-browsers/`.
- The archive's file count and SHA-256 are printed by the packaging command and reported in the handoff message (a file cannot contain its own hash).

## Quick local commands

```bash
npm ci
npm run dev            # Vite dev server
npm run typecheck && npm test && npm run build
npm run validate:content
npm run check:release
npx playwright install --with-deps chromium && npm run test:e2e   # after npm run build
npm run capture:screenshots                                     # after npm run build
npm run desktop:pack   # Electron unpacked app for the current OS (needs Electron binary)
```
