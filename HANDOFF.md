# HANDOFF — Axiom 0.1.0 (technical preview)

Axiom is a free, local-first diagnostic mathematics workbench built to AX-SRS-001 and the Shipping Playbook. It has no backend, no accounts, no telemetry, no CDNs, no external fonts and no paid APIs. The 11 included misconception rules are **baseline seed rules pending educator review** and are labelled as such throughout the app and documentation.

## GitHub repository state and front-page review (26 December 2026)

Repository: <https://github.com/purysho/Axiom> (public, default branch `main`, single commit `7323566` "v0.0.1", 0 tags, 0 releases).

| Item | State |
|---|---|
| GitHub Pages | Source **GitHub Actions** enabled by the owner. Manual `workflow_dispatch` run `51907637139` succeeded; <https://purysho.github.io/Axiom/> returns HTTP 200 and its JS asset loads. |
| CI on push | Run `51906744233` (commit `7323566`) succeeded — web job and Playwright e2e job both green. |
| Desktop Release | Manual `workflow_dispatch` run `51907650419` succeeded: Windows x64, macOS arm64, macOS x64 and Linux AppImage + `.deb` jobs built, ran the `--smoke` check and uploaded workflow artifacts. The **Publish** job was skipped as designed because the run was not a tag. |
| Downloads | 0 releases, so all six `releases/latest/download/...` URLs return **404 by design** until the `v0.1.0` tag is pushed and the workflow completes. |
| Stale red X | The push-triggered Pages run `51906744145` (06:04) failed at `actions/configure-pages@v5` with `Get Pages site failed … Not Found`, because Pages was not yet enabled at that time. It stays attached to commit `7323566` until re-run (now succeeds) or superseded by the next push. |

### Review findings and what this update changes

1. **About panel is mostly empty** — `description: null`, `topics: []`, no social preview, licence detected as "Other" (`NOASSERTION`). Only the website (`https://purysho.github.io/Axiom/`) is set. The README was a single wall of text with no hero, no audience sections, no "Try it" line and no collection footer.
2. **Licence detection fixed** — `LICENSE` previously had the content-licence note appended, which made GitHub report "Other". `LICENSE` is now pure MIT; the proposed CC BY 4.0 note for original educational content lives in [`docs/CONTENT-LICENCE.md`](docs/CONTENT-LICENCE.md). GitHub should detect **MIT** once this is pushed.
3. **README rebuilt in EduBoard style** — title, pitch, plain description, hero image, "**Try it:**" line, For students / For teachers / For the classroom, real screenshot grid, Download (badges, 404 note, table, unsigned note), Everyday use, What is inside, engines, exactness/safety, baseline status, Development, Documentation, Licence, and the `<!-- purysho-education-collection -->` footer. All release-contract strings (badge URLs, six download URLs, `404` note) are unchanged and test-asserted.
4. **New brand artwork** — `docs/assets/hero.png` (1600×720 README hero) and a new `public/icons/social-preview.png` (1600×900) rendered from the real Student Player capture by `npm run capture:brand` (`scripts/capture-brand.mjs` + `scripts/templates/brand.html`, Playwright/Chromium, local files only). `npm run generate:icons` now writes PWA icons only and no longer overwrites the social preview.
5. **Not a code defect, left unchanged** — the Node 20 deprecation notices on `actions/checkout@v4`, `actions/setup-node@v4` and `actions/configure-pages@v5` are warnings only. Newer majors exist (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5); upgrading actions is a separate change and was not made here.
6. **`enablement: true` is not the fix for Pages** — creating a Pages site needs `administration: write`, which `GITHUB_TOKEN` cannot be granted. Enabling Pages once in repository settings was the correct fix.

### Owner actions still pending

- **Apply this update**: extract the refreshed `Axiom-source.zip` over your `purysho/Axiom` checkout (or copy the changed files) and commit + push `main`. Freecode Cloud cannot push to GitHub.
- **About panel → Description** (suggested, 213 characters — GitHub's limit is 350):
  `Free, local-first diagnostic maths workbench: exact arithmetic, line-by-line working checks, and candidate-only misconception hints — never guessing. Web PWA + Electron desktop; no accounts, no telemetry, no CDNs.`
- **About panel → Topics**: `education`, `mathematics`, `maths`, `classroom`, `diagnostic-assessment`, `local-first`, `offline-first`, `pwa`, `react`, `typescript`, `electron`
- **About panel → Social preview**: upload `public/icons/social-preview.png` (1600×900 PNG). Workflows cannot set it with the default token.
- **Website**: already `https://purysho.github.io/Axiom/` — no change.
- **Optional**: re-run the stale failed Pages run `51906744145`, or simply let the next push replace the red X.
- **Tag `v0.1.0`** only when you want the desktop downloads to go live; the six links stay 404 until then.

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
- **Docs**: `README.md` (EduBoard-style front page), `docs/HELP.md`, `docs/DECISIONS.md`, `docs/adr/README.md` (ADR-001…010), `docs/release.md`, `docs/SHIPPING-PLAYBOOK.md` (operative checklist — paste the owner's original attachment verbatim here if the repo should carry the original wording), `LICENSE` (MIT, code only), `docs/CONTENT-LICENCE.md` (proposed CC BY 4.0 note for original educational content), `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`.
- **Real screenshots**: `docs/screenshots/{student-diagnosis,teacher-studio,coverage,classroom-mode}.jpg`, each 1280×800, captured from the production `dist/` in Chromium by `npm run capture:screenshots`; shown in the README screenshot grid.
- **Brand artwork**: `docs/assets/hero.png` (1600×720 README hero) and `public/icons/social-preview.png` (1600×900 repository social preview), rendered by `npm run capture:brand` from `scripts/templates/brand.html` using the real Student Player capture; PWA icons (`icon-192.png`, `icon-512.png`, `icon.svg`) come from `npm run generate:icons`.

## Verification evidence

### Final runs, 26 December 2026, fresh Linux jobs (after README, brand and licence edits)

| Check | Command | Result |
|---|---|---|
| Lockfile install | `npm ci --no-audit --no-fund` (with `ELECTRON_SKIP_BINARY_DOWNLOAD=1`) | exit 0 — `package-lock.json` in sync |
| Types | `npm run typecheck` | exit 0 |
| Unit/oracle/contract tests | `npm test` (Vitest 3.2.7) | **6 files passed, 37/37 tests passed** — release-contract 6 (now also asserts `capture:brand`, the README hero link and the 1600×720 hero PNG), generator-oracle 5, storage 6, core-golden 10, evidence 6, content-pack 4 |
| Production build | `npm run build` | exit 0 — `index.html` 1.97 kB, CSS 10.68 kB (2.74 kB gzip), JS 374.77 kB (113.43 kB gzip, `index-DvzWKUEI.js`), worker 65.18 kB |
| Content pack | `npm run validate:content` | `Content pack structure: VALID` — 11 rules, `review: pending` (baseline/draft guards relaxation only) |
| Release contract drift | `node release.mjs --check` | exit 0 — all five artifacts + `SHA256SUMS.txt` referenced consistently |
| Icons generator | `npm run generate:icons`, SHA-256 before/after | exit 0 — writes `icon-192.png` (192×192), `icon-512.png` (512×512), `icon.svg`; `public/icons/social-preview.png` and `docs/assets/hero.png` unchanged (hashes identical) |
| Brand cards | `npm run capture:brand` (Chromium headless shell 161.0.8219.4, Playwright 1.66.1) | exit 0 — `docs/assets/hero.png` 1600×720, 249,512 bytes, SHA-256 `c5164adebbc493fb674e336f504188e515105f4a89c1ee35b70069ab6514651a`; `public/icons/social-preview.png` 1600×900, 285,914 bytes, SHA-256 `5cc6d6e546fbd402edb9e90a517caf1a424f528057ba5ade00e9a5db3b5a74fb`; both visually inspected |
| README local links | all `docs/...` links and images in `README.md` tested for existence | all present (hero, four screenshots, docs) |
| Licence split | `LICENSE` checked for CC text; `docs/CONTENT-LICENCE.md` present | `LICENSE` is pure MIT (0 matches for Creative Commons / CC BY); content note is 1,352 bytes in `docs/CONTENT-LICENCE.md` |

### Earlier runs, 25 December 2026, fresh Linux jobs (app unchanged since)

| Check | Command | Result |
|---|---|---|
| Checksum helper | `node release.mjs --write-sums` / `--verify` on dummy artifacts in `/tmp` | 5 files OK, exit 0; tampered artifact → verification exit 1 as expected |
| Browser e2e (local sandbox) | `npx playwright install --with-deps chromium` then `npm run build && npx playwright test` | **5 passed (3.3s)**, exit 0, Chromium headless shell 161.0.8219.4 (Playwright 1.66.1) |
| Browser e2e (GitHub CI) | CI push run `51906744233` on `7323566` | Playwright e2e job succeeded (and web job succeeded) — authoritative run |
| Screenshot capture | `npm run capture:screenshots` | exit 0 — 4 real 1280×800 JPEGs in `docs/screenshots/`, inspected |
| Cloud preview | Preview + rendered check | HTTP 200, 0 console/page errors, 0 external requests; Teacher Studio showed the download panel with six links and the 404-until-tagged note; "Freeze revision" produced `Frozen r1` (run before the README/brand/licence edits; app code unchanged) |

### Notes on the e2e run

- Playwright/Chromium did **not** run without installing browser system libraries; `npx playwright install --with-deps chromium` was required in the sandbox (CI does the same).
- The first version of `tests/e2e.spec.js` had two wrong expectations, fixed against the real UI rather than changing app behaviour:
  1. Fractions render stacked, so the spec asserts the accessible spoken `aria-label` (e.g. `2 over 3 plus 1 over 4`) instead of literal `2/3 + 1/4` text.
  2. For `4(x + 3) = 28` with working `4x + 3 = 28`, `4x = 25` and answer `x = 6`, no baseline rule matches, so the honest diagnosis is `unknown` with general guidance; the spec asserts that (plus `First error`, `Consistent with prev` and `Misstep note:`) rather than forcing `candidate`.
- The e2e suite was **not** re-run in the sandbox after the README/brand/licence edits because no application code, test spec or workflow changed; CI on the next push re-runs it and is authoritative.

## Not verified in the authoring sandbox — do not claim otherwise

- **Electron runtime / `--smoke` locally**: not run here (Electron's binary download is skipped with `ELECTRON_SKIP_BINARY_DOWNLOAD=1`). The GitHub Desktop Release dispatch `51907650419` ran the `--smoke` check on each native runner and all four build jobs succeeded.
- **Published installers**: none exist yet. `workflow_dispatch` produced candidate artifacts only; the `.exe`, `.dmg`, `.AppImage` and `.deb` are **not published** and return 404 until `v0.1.0` is tagged. No installer has been installed or launched on a real Windows/macOS/Linux machine here. Installers are **unsigned** (ADR-010); no signature is claimed. SmartScreen/Gatekeeper first-launch behaviour is documented but not observed on real machines.
- **GitHub About metadata and social preview**: owner-only UI actions; not applied by this update. The API currently reports description `null` and topics `[]`, and the licence as "Other" until the licence split is pushed.
- **Browser matrix**: e2e ran in headless Chromium only, not Firefox/WebKit; CI runs Chromium.
- **Accessibility**: keyboard/focus styles and reduced-motion handling are implemented, but no manual WCAG 2.2 AA audit or screen-reader session has been done.
- **Content review**: 11 rules and curriculum mappings remain `baseline-seed` with `review: pending`. Evidence states M0–M4 are heuristics pending educator calibration. Nothing in the repo claims educator approval.
- **Storage**: browser storage is not encrypted at rest (documented). The 100,000-attempt scale target has not been load-tested.

## What is needed from the owner first

1. **Educator sign-off on the 11 baseline rules and their curriculum mappings**, plus a **target rule count** for the first public milestone — 11 now (technical preview), then 25 (prototype) / 50 (MVP) / 100 (v1.0.0) per `docs/DECISIONS.md`. This is the main release blocker; keep the version below 1.0.0 until it is resolved.
2. **Confirm the repository name `purysho/Axiom` and the licence split** — MIT for code, CC BY 4.0 for original educational content (ADR-007 is pending; the split is now implemented as `LICENSE` + `docs/CONTENT-LICENCE.md`).
3. **Confirm Electron as the desktop target** (provisional per ADR-002; alternatives are web-only or Tauri — the web app works either way).

Then, in order (current status in brackets):

4. ~~Create the GitHub repo `purysho/Axiom`, push `main`~~ — **done** (public, commit `7323566`). Push the updated README, brand artwork, licence split and docs from the refreshed `Axiom-source.zip`.
5. ~~Settings → Pages → Source: GitHub Actions~~ — **done** and live. Still open: About panel description + topics + upload `public/icons/social-preview.png` (copy above).
6. CI and Pages — CI push run `51906744233` passed; Pages manual run `51907637139` passed; the earlier failed Pages run `51906744145` is stale (re-run it or ignore).
7. Push the tag `v0.1.0` only when `package.json` version is `0.1.0`; the Desktop Release workflow builds on native runners, smoke-checks each app, generates and verifies `SHA256SUMS.txt`, then publishes. Until then the download links return **404 by design** (stated in the README and the in-app download panel).
8. After the Release appears, verify the six URLs return HTTP 200 and install/launch on at least one real machine per OS you can reach; record unsigned-installer behaviour here.

See `docs/DECISIONS.md` for the decision log and `docs/adr/README.md` for decisions and reversal paths.

## Handoff archive (`Axiom-source.zip`)

The archive is built from an explicit allowlist, then verified **against the archive itself**: `zipfile.testzip()` integrity, forbidden paths absent, required paths present, and brand PNG dimensions (hero 1600×720, social preview 1600×900).

- **Included**: `.github/workflows/{ci,pages,desktop-release}.yml`, `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `HANDOFF.md`, `LICENSE`, `README.md`, `SECURITY.md`, `docs/` (including `CONTENT-LICENCE.md`, `SHIPPING-PLAYBOOK.md`, `HELP.md`, `DECISIONS.md`, `release.md`, `adr/README.md`, `assets/hero.png` and the four real `screenshots/*.jpg`), `electron/{main,preload}.cjs`, `electron-builder.yml`, `index.html`, `package.json`, `package-lock.json`, `playwright.config.js`, `public/` (manifest, icons, `social-preview.png`), `release.mjs`, `scripts/` (serve-dist, generate-icons, capture-screenshots, capture-brand, validate-content, `templates/brand.html`), `src/**`, `tests/**` (6 Vitest suites + Playwright spec), `tsconfig.json`, `vite.config.ts`.
- **Excluded**: `node_modules/`, `dist/`, `release/`, `out/`, `test-results/`, `playwright-report/`, `coverage/`, `artifacts/`, `uploads/`, `wrangler.jsonc`, `freecode.jsonc`, `.freecode-source-ready`, `AGENTS.md` (workspace file), `*.zip`, `*.log`, `.env*`, `.pw-browsers/`.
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
npm run capture:brand                                           # after capture:screenshots + generate:icons
npm run desktop:pack   # Electron unpacked app for the current OS (needs Electron binary)
```
