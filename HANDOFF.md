# HANDOFF — Axiom 0.1.0 (technical preview)

Axiom is a free, local-first diagnostic mathematics workbench built to AX-SRS-001 and the Shipping Playbook. It has no backend, no accounts, no telemetry, no CDNs, no external fonts and no paid APIs. The 11 included misconception rules are **baseline seed rules pending educator review** and are labelled as such throughout the app and documentation.

## GitHub repository state (26 December 2026, after the first Release)

Repository: <https://github.com/purysho/Axiom> — public, default branch `main`, latest commit `9eee76a` ("v0.0.3", 07:09:57Z), **1 tag (`v0.1.0` → `9eee76a`), 1 release (`Axiom v0.1.0`, Latest, published 09:17:43Z)**.

| Item | State |
|---|---|
| Licence | GitHub detects **MIT** (pure `LICENSE`; the content note lives in [`docs/CONTENT-LICENCE.md`](docs/CONTENT-LICENCE.md)) |
| Pages | Live at <https://purysho.github.io/Axiom/> (HTTP 200); Pages run `51913616951` on `9eee76a` succeeded with the bumped actions (configure-pages@v6, upload-pages-artifact@v5, deploy-pages@v5). |
| CI on push | Run `51913616791` on `9eee76a` succeeded — web job and Playwright e2e job both green with checkout@v7, setup-node@v7 and upload-artifact@v7. |
| Desktop Release | **Tag run `51926671080` on `v0.1.0` (`9eee76a`) succeeded** — 7/7 jobs green in order: Version & tag gate → Typecheck, tests & build → Linux AppImage + .deb, macOS x64 DMG, macOS arm64 DMG, Windows x64 installer → **Publish Release (tags only)**. The Publish job ran `actions/download-artifact@v8` without `name`, assembled the files, generated and verified `SHA256SUMS.txt`, and called `gh release create v0.1.0 … --latest`. Earlier runs: manual dispatch `51907650419` on `7323566` (candidates only, Publish skipped). |
| Release | **Axiom v0.1.0** — tag `v0.1.0` on `9eee76a`; published 26 Dec 2026 09:17:43Z; **not a draft, not a pre-release**; `/releases/latest` resolves to it. Assets: `Axiom-Windows-x64-Setup.exe` (122,527,995 B), `Axiom-macOS-arm64.dmg` (122,828,103 B), `Axiom-macOS-x64.dmg` (126,970,161 B), `Axiom-Linux-x64.AppImage` (127,925,710 B), `Axiom-Linux-x64.deb` (102,605,856 B), `SHA256SUMS.txt` (445 B). |
| About panel | Homepage `https://purysho.github.io/Axiom/` set; 11 topics set (`classroom`, `diagnostic-assessment`, `education`, `electron`, `local-first`, `mathematics`, `maths`, `offline-first`, `pwa`, `react`, `typescript`); **description fixed** — verified through the API: `Free, local-first diagnostic maths workbench: exact arithmetic, line-by-line working checks, and candidate-only misconception hints — never guessing. Web PWA + Electron desktop; no accounts, no telemetry, no CDNs.`; social preview is not reported by the API — confirm `public/icons/social-preview.png` is uploaded. |
| Downloads | **All six `releases/latest/download/...` URLs return HTTP 200** (re-checked 26 Dec 2026 after the Release published). |
| Dependabot | Live. It opened four **major** PRs right after the third push: #1 TypeScript 5→7 (CI fails at typecheck: side-effect CSS import), #2 @vitejs/plugin-react 4→6 and #3 Vite 6→8 (CI fails at `npm ci`: peer conflict), #4 @types/node 22→26 (CI passes). **All four are still open on GitHub**; none merged. `main` still carries the old Electron-only ignore. |
| This workspace change | `.github/dependabot.yml` (ignore all npm semver-major updates) + docs sync to the release state — **not pushed**. The refreshed `artifacts/Axiom-source.zip` applies it; closing PRs #1–#4 afterwards is the last repo step. |

### Earlier updates (live on `main`)

1. **About panel** — homepage, topics and description are now set by the owner (the description typo from the first version was fixed on 26 Dec 2026).
2. **Licence detection** — `LICENSE` is pure MIT again and GitHub detects **MIT** (previously "Other" because the content note was appended).
3. **README rebuilt in EduBoard style** — hero, "Try it" line, For students / For teachers / For the classroom, screenshot grid, Download, Everyday use, engines, baseline status, Development, Documentation, Licence and the education-collection footer.
4. **Brand artwork** — `docs/assets/hero.png` (1600×720) and `public/icons/social-preview.png` (1600×900), rendered from the real Student Player capture by `npm run capture:brand`; `generate:icons` writes PWA icons only.
5. **Stale red X** — the Pages run `51906744145` that failed before Pages was enabled now reports success.

## What the third push delivered (now live on `9eee76a`)

1. **Post-release download copy + checksum block** — the README and the in-app Download panel now say downloads open the **latest published GitHub Release** (`v0.1.0`, technical preview) and that a **404** means the release is still publishing or that asset is missing. The README gains a **Verify your download** table (PowerShell `Get-FileHash -Algorithm SHA256`, macOS `shasum -a 256`, Linux `sha256sum` / `sha256sum -c SHA256SUMS.txt`) and `docs/release.md` gains a "Verifying downloads" section. The `404` substring, all six `releaseDownloadUrl(...)` links and every badge URL stay test-asserted.
2. **Educator review pack** — `npm run review:pack` (`scripts/build-review-pack.mjs`) loads the real content through Vite's SSR loader and writes `docs/review/baseline-review-pack.html`: a printable, self-contained (no scripts, no network, local fonts) pack with how-to-review steps, the 11 / 25 / 50 / 100 rule-count decision table, a summary table, per-rule cards (claimed misconception, student wording, evidence and guards, probe options tagged Supports rule / Rules out / Neutral, intervention, transfer hint, curriculum mapping), a sign-off sheet and three signature blocks. Deterministic: content fingerprint `data-fingerprint="b96f5cabb64a"` (content version `0.1.0-seed`). `docs/review/README.md` documents who reviews what and exactly what changes in `src/content/rules.ts` after approval. Signed copies stay in the owner's private records; the public repo records only roles or initials, date and rule IDs. The pack states it is **not evidence of review** and names the **5 rules without a coded guard**: `AX-MIS-PCT-001`, `AX-MIS-RAT-001`, `AX-MIS-ALG-001`, `AX-MIS-ALG-003`, `AX-MIS-GRA-001`.
3. **Classroom pilot kit + accessibility checklist** — `docs/CLASSROOM-PILOT.md` (25–30 minute session plan, observation notes, teacher and student feedback questions, privacy rules, what one session can and cannot show) and `docs/ACCESSIBILITY.md` (**status: not audited**; 10-row manual WCAG 2.2 AA script and a results table; explains what the automated checks do and do not cover).
4. **Maintenance files** — `.github/dependabot.yml` (weekly, grouped: npm dev minor/patch, React packages, GitHub Actions; Electron and electron-builder semver-major ignored), issue templates (`bug_report.md`, `feature_request.md`, `content_review.md`) and `.github/pull_request_template.md`.
5. **GitHub Actions bumped to Node-24 majors** — `checkout@v7` (v7.0.1), `setup-node@v7` (v7.2.0), `configure-pages@v6` (v6.0.0), `upload-pages-artifact@v5` (v5.0.1), `deploy-pages@v5` (v5.0.1), `upload-artifact@v7` (v7.0.2), `download-artifact@v8` (v8.0.2), each checked against its `action.yml`; every input in use is compatible. CI run `51913616791` and Pages run `51913616951` on `9eee76a` exercised checkout@v7, setup-node@v7, upload-artifact@v7, configure-pages@v6, upload-pages-artifact@v5 and deploy-pages@v5 successfully. **Not yet exercised:** the Desktop Release build/upload/collect path (its last run used the older majors) and the tag-only Publish job (`download-artifact@v8` without `name`), which runs for the first time on the first `v*` tag.
6. **Tests** — new `tests/review-pack.test.ts` (2 tests: the committed pack matches the content fingerprint and contains every rule id, probe id, label and objective title; the pack has no scripts/external URLs and keeps the review-pending, "not evidence of review" and no-guard warnings). `tests/e2e.spec.js` and `tests/release-contract.test.ts` assert the new Download panel wording (`latest published GitHub Release` present, `Before tagging` absent). Total: **7 Vitest files, 39 tests** + 5 Playwright tests.

## Dependabot's first run — four major PRs (config fix prepared in the workspace)

`dependabot.yml` was first evaluated the moment the third push landed. By default Dependabot proposes **major** upgrades too; the original config only ignored Electron/electron-builder majors, so four PRs appeared within a minute and three failed CI, because each bumps a single package whose major needs a coupled migration:

| PR | Bump | CI | Why |
|---|---|---|---|
| #1 | typescript 5.9.3 → 7.1.2 | failure | typecheck: `Cannot find module or type declarations for side-effect import of './app/styles.css'` — TypeScript 7 needs the CSS side-effect typing fixed first |
| #2 | @vitejs/plugin-react 4.7.0 → 6.4.0 | failure | `npm ci` — plugin-react 6 requires Vite 8, the repo is on Vite 6 |
| #3 | vite 6.4.6 → 8.4.5 | failure | `npm ci` — plugin-react 4.7 only accepts Vite ≤ 7 |
| #4 | @types/node 22.20.8 → 26.6.12 | success | types only, but they should match the Node version CI uses (22) |

**Fix applied in this workspace:** for npm, `ignore: dependency-name: "*", update-types: [version-update:semver-major]` — Dependabot keeps proposing minor/patch (and security) updates but never majors automatically; upgrade a major by hand when the coupled changes can be tested together. **Owner action:** close PRs #1–#4 and push the config change (the refreshed ZIP in this workspace). The change is not yet on GitHub, so the next Dependabot run (weekly, Monday) is the first real check that majors stop appearing.

## Owner sequence — what is left, in order

Everything up to and including the first Release is done: the About description is fixed, tag `v0.1.0` is on `9eee76a`, **Desktop Release run `51926671080` succeeded**, "Axiom v0.1.0" is published as the latest (non-pre-release) Release, and all six download URLs return 200. Only the steps below remain.

1. **Apply the Dependabot fix (this workspace change):** extract the refreshed `Axiom-source.zip` over your `purysho/Axiom` checkout — it changes `.github/dependabot.yml` to ignore all npm semver-major updates and syncs the docs to the release state — then commit and push `main`; wait for **CI** and **Deploy GitHub Pages** to go green.
2. **Close Dependabot PRs #1–#4** (Pull requests → tick each → Close; do not merge). They are major bumps that need deliberate migrations and three are red on CI. Once the ignore rule in step 1 is on `main`, Dependabot stops proposing those majors (minor/patch and security updates continue as before). If any of #1–#4 auto-close when the config lands, that is expected.
3. **Install and launch** on at least one real machine per OS you can reach (unsigned SmartScreen / Gatekeeper / `chmod +x` notes are in the README) and check each download against `SHA256SUMS.txt` (the published checksums have only been verified in CI against the built files, not yet against downloads on a real machine); record the result here.
4. **Human follow-ups after the Release** (none of these can be done by an agent): send the review pack to a mathematics educator and a pedagogy reviewer and record the target rule count (see `docs/DECISIONS.md`); run a classroom pilot with `docs/CLASSROOM-PILOT.md`; run the manual accessibility audit in `docs/ACCESSIBILITY.md`; decide on a code-signing budget (ADR-010); confirm the licence/name (ADR-007).

## What is in the tree

- **Exact core** (`src/core/`): BigInt rational/linear kernel, bounded parser, equivalence checking, first-error vs. propagated step analysis.
- **Five engines** (`src/engines/`): Variant (seeded, reproducible generation; infeasible constraints rejected, never relaxed), Misstep (guarded rules + discriminating probes; a wrong answer alone is only ever `candidate`), Balance, Plot (exact rational intersections), Proof.
- **Content** (`src/content/`): 11 objectives, 11 baseline rule families (`baseline-seed`, `review: pending`), content-pack validator (public packs require `status: "reviewed"` with both approvals and non-empty guards).
- **Learning evidence** (`src/learning/`): M0–M4 heuristics with 1/3/7/14-day review schedule — heuristics pending educator calibration, not mastery percentages.
- **Storage** (`src/storage/`): IndexedDB `axiom` v2 (`meta`, `assignments`, `attempts`), one-time migration from legacy `localStorage` key `axiom.local.v1` (kept as a backup), localStorage fallback, guest mode writes nothing, conflict-aware response merge.
- **App** (`src/app/`): Student Player, Teacher Studio (generator in a Web Worker with timeout fallback, freeze revisions, exports, imports, annotations, backup/delete, in-app download panel pointing at the latest published Release), Classroom Mode, Coverage, SVG/PNG item card export, Help.
- **Offline/PWA**: `public/manifest.webmanifest`, generated `dist/sw.js` with a versioned cache (`axiom-<version>-<hash>`), strict CSP, zero external requests.
- **Desktop (provisional Electron target, ADR-002)**: `electron/main.cjs` + `electron/preload.cjs` (hardened `webPreferences`, permission denial, navigation blocking, `--smoke` hidden-window check), `electron-builder.yml`.
- **Release contract** (single source `src/config/release.ts`): `Axiom-Windows-x64-Setup.exe`, `Axiom-macOS-arm64.dmg`, `Axiom-macOS-x64.dmg`, `Axiom-Linux-x64.AppImage`, `Axiom-Linux-x64.deb`, `SHA256SUMS.txt`; mirrored in `electron-builder.yml`, `.github/workflows/desktop-release.yml`, README badges/table, `docs/release.md`, `release.mjs`, the in-app Download panel, `tests/e2e.spec.js` and `tests/release-contract.test.ts`.
- **Workflows**: `.github/workflows/ci.yml` (typecheck, content validation, unit tests, build, SW cache check; separate Chromium e2e job with `npx playwright install --with-deps chromium`), `pages.yml` (deploy `dist/` to GitHub Pages from `main`), `desktop-release.yml` (`workflow_dispatch` = candidate artifacts only; only `v*` tags publish, version must match, existing Releases are never overwritten, checksums generated and verified) — all on checkout@v7, setup-node@v7, configure-pages@v6, upload-pages-artifact@v5, deploy-pages@v5, upload-artifact@v7, download-artifact@v8.
- **Maintenance**: `.github/dependabot.yml`, `.github/ISSUE_TEMPLATE/{bug_report,feature_request,content_review}.md`, `.github/pull_request_template.md`.
- **Docs**: `README.md` (EduBoard-style front page, checksum verification block), `docs/HELP.md`, `docs/DECISIONS.md`, `docs/adr/README.md` (ADR-001…010), `docs/release.md`, `docs/SHIPPING-PLAYBOOK.md` (operative checklist — paste the owner's original attachment verbatim here if the repo should carry the original wording), `docs/review/README.md`, `docs/review/baseline-review-pack.html` (generated), `docs/CLASSROOM-PILOT.md`, `docs/ACCESSIBILITY.md`, `LICENSE` (MIT, code only), `docs/CONTENT-LICENCE.md` (proposed CC BY 4.0 note for original educational content), `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`.
- **Real screenshots**: `docs/screenshots/{student-diagnosis,teacher-studio,coverage,classroom-mode}.jpg`, each 1280×800, captured from the production `dist/` in Chromium by `npm run capture:screenshots`; shown in the README screenshot grid.
- **Brand artwork**: `docs/assets/hero.png` (1600×720 README hero) and `public/icons/social-preview.png` (1600×900 repository social preview), rendered by `npm run capture:brand` from `scripts/templates/brand.html` using the real Student Player capture; PWA icons (`icon-192.png`, `icon-512.png`, `icon.svg`) come from `npm run generate:icons`.
- **Scripts**: `serve-dist.mjs`, `generate-icons.mjs`, `capture-screenshots.mjs`, `capture-brand.mjs`, `validate-content.mjs`, `build-review-pack.mjs`, `templates/brand.html`.

## Verification evidence

### Live GitHub checks — 26 December 2026, after the first Release (tag `v0.1.0`, `main` at `9eee76a`)

| Check | Result |
|---|---|
| `main` | `9eee76a` "v0.0.3"; **1 tag** (`v0.1.0` → `9eee76a`), **1 release** |
| Tag `v0.1.0` | points at `9eee76a`; `package.json` on that commit says `"version": "0.1.0"`, so the gate's `v` + version check passed |
| Desktop Release run `51926671080` (push tag `v0.1.0`) | **success** — 7/7 jobs: Version & tag gate, Typecheck/tests/build, Linux AppImage + .deb, macOS x64 DMG, macOS arm64 DMG, Windows x64 installer, Publish Release (tags only) |
| Publish job steps | checkout@v7, setup-node@v7, **download-artifact@v8 (no `name`)** all succeeded; `SHA256SUMS.txt` generated and verified against the archived files; `gh release create v0.1.0 … --latest` succeeded |
| Release `Axiom v0.1.0` | published 26 Dec 2026 09:17:43Z; draft: false; pre-release: false; `/releases/latest` resolves to it; six assets: Windows setup 122,527,995 B · macOS arm64 122,828,103 B · macOS x64 126,970,161 B · Linux AppImage 127,925,710 B · Linux .deb 102,605,856 B · `SHA256SUMS.txt` 445 B, all `uploaded` |
| Download URLs | all six `releases/latest/download/...` URLs return **HTTP 200** |
| CI run `51913616791` (push, on `9eee76a`) | success — web job and Playwright e2e job; checkout@v7, setup-node@v7, upload-artifact@v7 steps succeeded |
| Pages run `51913616951` (push, on `9eee76a`) | success — configure-pages@v6, upload-pages-artifact@v5, deploy-pages@v5 steps succeeded; live site HTTP 200 |
| Files on `main` | review pack (58,536 bytes), review README, pilot + accessibility kits, Dependabot config, 3 issue templates, PR template, `scripts/build-review-pack.mjs`, `tests/review-pack.test.ts` all present; README on `main` has the new wording and no "Before tagging" / "404 by design" |
| Description | **fixed** — reads `…candidate-only misconception hints — never guessing. Web PWA + Electron desktop; no accounts, no telemetry, no CDNs.` |
| Dependabot | PRs #1–#4 still open: #1 TypeScript 7 failed at typecheck, #2 plugin-react 6 and #3 Vite 8 failed at `npm ci`, #4 @types/node 26 passed CI; none merged; `main` still has the old Electron-only ignore |
| Not yet on `main` | the workspace `.github/dependabot.yml` wildcard major-ignore fix and the docs sync to the release state |

### Third update — 26 December 2026, fresh Linux jobs (after the review pack, copy, kit, workflow and template edits)

| Check | Command | Result |
|---|---|---|
| Lockfile install | `npm ci --no-audit --no-fund` (with `ELECTRON_SKIP_BINARY_DOWNLOAD=1`) | exit 0 — `package-lock.json` in sync |
| Review pack | `npm run review:pack` (run twice, hashes compared) | exit 0 — `docs/review/baseline-review-pack.html`, 11 rules, 11 objectives, 58,119 chars (58,536 bytes on disk), fingerprint `b96f5cabb64a`, SHA-256 `1c1c45b4567b62e832a93881536a57cf80e214c801643065801d15fc994daa48` identical on both runs (deterministic) |
| Types | `npm run typecheck` | exit 0 |
| Unit/oracle/contract/review-pack tests | `npm test` (Vitest 3.2.7) | **7 files passed, 39/39 tests passed** (2.09s) — release-contract 6, generator-oracle 5, storage 6, core-golden 10, evidence 6, content-pack 4, review-pack 2 |
| Content pack | `npm run validate:content` | `Content pack structure: VALID` — 11 rules, 17,094 bytes, `math=pending, pedagogy=pending`, "not eligible as a public reviewed pack yet" |
| Release contract drift | `npm run check:release` | exit 0 — all 5 artifacts (+ `SHA256SUMS.txt`) referenced consistently |
| Production build | `npm run build` | exit 0 — `index.html` 1.97 kB, CSS 10.68 kB (2.74 kB gzip), JS 374.88 kB (113.49 kB gzip, `index-Bv6RxEFI.js`), worker `math.worker-BRj8GWjv.js` 65.18 kB |
| Browser e2e | `npx playwright install --with-deps chromium` then `npx playwright test` against `dist/` | **5 passed (3.0s)**, exit 0, Chromium headless shell 161.0.8219.4 (Playwright 1.66.1) — includes the updated Download panel assertions |
| Icons generator | `npm run generate:icons`, SHA-256 of `public/icons/*` + `docs/assets/hero.png` before/after | exit 0 — unchanged (`628832415d429969bb18b78f6fd45bcdacd03f8e48e5920c7b7e6d2a368d8e6d` over the set) |
| Review pack render | Chromium 1280 px viewport, `file://` open of the generated HTML | 11 `article.rule` cards, 11 sign-off rows, no horizontal overflow (`scrollWidth == clientWidth == 1280`), 0 console/page errors, 0 external requests; screenshots `artifacts/review-pack-{top,rule,signoff}.png` inspected; print emulation produced a 293,269-byte A4 PDF (`artifacts/review-pack-print.pdf`; page-by-page print output not proofed) |

### Second update — 26 December 2026 (README, brand artwork and licence split; now live on `7207c9a`)

| Check | Command | Result |
|---|---|---|
| Types / tests | `npm run typecheck`, `npm test` | exit 0 — 6 files, 37/37 tests |
| Production build | `npm run build` | exit 0 — JS 374.77 kB (113.43 kB gzip, `index-DvzWKUEI.js`), worker 65.18 kB, CSS 10.68 kB |
| Content pack / release contract | `npm run validate:content`, `node release.mjs --check` | VALID; all artifacts referenced consistently |
| Brand cards | `npm run capture:brand` | exit 0 — `docs/assets/hero.png` 1600×720, 249,512 bytes, SHA-256 `c5164adebbc493fb674e336f504188e515105f4a89c1ee35b70069ab6514651a`; `public/icons/social-preview.png` 1600×900, 285,914 bytes, SHA-256 `5cc6d6e546fbd402edb9e90a517caf1a424f528057ba5ade00e9a5db3b5a74fb`; both visually inspected |
| README local links | all `docs/...` links and images in `README.md` checked for existence | all present |
| Licence split | `LICENSE` vs `docs/CONTENT-LICENCE.md` | `LICENSE` pure MIT; content note present; GitHub now reports **MIT** |

### Earlier runs — 25 December 2026 (app unchanged since)

| Check | Command | Result |
|---|---|---|
| Checksum helper | `node release.mjs --write-sums` / `--verify` on dummy artifacts in `/tmp` | 5 files OK, exit 0; tampered artifact → verification exit 1 as expected |
| Browser e2e (local sandbox) | `npx playwright install --with-deps chromium` then `npm run build && npx playwright test` | **5 passed (3.3s)**, exit 0 |
| Browser e2e (GitHub CI) | CI push runs `51906744233` (`7323566`) and `51911019955` (`7207c9a`) | Playwright e2e job and web job succeeded on both — authoritative runs |
| Screenshot capture | `npm run capture:screenshots` | exit 0 — 4 real 1280×800 JPEGs in `docs/screenshots/`, inspected |
| Cloud preview | Preview + rendered check | HTTP 200, 0 console/page errors, 0 external requests; download panel showed six links; "Freeze revision" produced `Frozen r1` (run before the README/brand edits; app logic unchanged since) |

### Notes on the e2e run

- Playwright/Chromium did **not** run without installing browser system libraries; `npx playwright install --with-deps chromium` was required in the sandbox (CI does the same).
- The first version of `tests/e2e.spec.js` had two wrong expectations, fixed against the real UI rather than changing app behaviour:
  1. Fractions render stacked, so the spec asserts the accessible spoken `aria-label` (e.g. `2 over 3 plus 1 over 4`) instead of literal `2/3 + 1/4` text.
  2. For `4(x + 3) = 28` with working `4x + 3 = 28`, `4x = 25` and answer `x = 6`, no baseline rule matches, so the honest diagnosis is `unknown` with general guidance; the spec asserts that (plus `First error`, `Consistent with prev` and `Misstep note:`) rather than forcing `candidate`.
- The e2e suite was re-run for the third update because the Download panel copy and spec changed (`5 passed (3.0s)`); CI on the next push re-runs it and is authoritative.

## Not verified in the authoring sandbox — do not claim otherwise

- **Bumped workflows on GitHub**: CI, Pages and the whole `desktop-release.yml` pipeline (build, upload, collect, `download-artifact@v8` without `name`, checksum verification, publish) ran green on `9eee76a` / `v0.1.0`. Nothing there is untested any more. A `workflow_dispatch` run still builds candidates only and never publishes.
- **Dependabot config change**: the wildcard semver-major ignore prepared in this workspace is not pushed yet, and PRs #1–#4 are still open on `main`. Once pushed, Dependabot should stop proposing majors, but that is unverified on GitHub until its next run; the owner closes #1–#4 (or they auto-close when the new config lands).
- **Electron runtime / `--smoke` locally**: not run in this workspace (Electron's binary download is skipped with `ELECTRON_SKIP_BINARY_DOWNLOAD=1`). The `--smoke` check did run on each native runner in tag run `51926671080` (as it had in dispatch `51907650419`), checksums were generated and verified against the archived files, and the Release was published.
- **Published installers**: the six files are published and downloadable (all six URLs 200), and `SHA256SUMS.txt` was verified in CI against the archived files. **No installer has been installed or launched on a real Windows/macOS/Linux machine yet** — that is the owner's remaining check. Installers are **unsigned** (ADR-010); no signature is claimed. SmartScreen/Gatekeeper first-launch behaviour is documented but not observed on real machines. Checksum verification against a real *download* (not the CI copy) has not been recorded.
- **GitHub About actions**: the description fix is confirmed through the API. The social preview upload is not reported by the API and is still unconfirmed.
- **Browser matrix**: e2e ran in headless Chromium only, not Firefox/WebKit; CI runs Chromium.
- **Accessibility**: no manual WCAG 2.2 AA audit or screen-reader session has been done. `docs/ACCESSIBILITY.md` is a checklist, not a result; do not claim conformance.
- **Content review and classroom pilot**: 11 rules remain `baseline-seed` with `review: pending`; 5 have no coded guard. The review pack has been rendered and inspected, but nobody has reviewed, signed or piloted anything. Evidence states M0–M4 are heuristics pending educator calibration. Nothing in the repo claims educator approval.
- **Storage**: browser storage is not encrypted at rest (documented). The 100,000-attempt scale target has not been load-tested.

## What is needed from the owner first

1. **Educator sign-off on the 11 baseline rules and their curriculum mappings**, plus a **target rule count** for the first public milestone — 11 now (technical preview), then 25 (prototype) / 50 (MVP) / 100 (v1.0.0) per `docs/DECISIONS.md`. Use [`docs/review/baseline-review-pack.html`](docs/review/baseline-review-pack.html) and [`docs/review/README.md`](docs/review/README.md); five rules need a coded guard or a scope decision before any public reviewed pack. This is the main v1.0.0 blocker.
2. **Confirm the repository name `purysho/Axiom` and the licence split** — MIT for code, CC BY 4.0 for original educational content (ADR-007 is pending; the split is implemented as `LICENSE` + `docs/CONTENT-LICENCE.md`, and GitHub now detects MIT).
3. **Confirm Electron as the desktop target** (provisional per ADR-002; alternatives are web-only or Tauri — the web app works either way).
4. **Decide on code signing** (ADR-010) when a budget exists.

Then, in order (current status in brackets):

5. ~~Create the GitHub repo `purysho/Axiom`, push `main`, enable Pages~~ — **done** (`7323566` → `7207c9a` → `9eee76a`). The third update is live and green.
6. ~~About panel — homepage, topics and description set; fix the description typo~~ — **done**; the description fix is confirmed through the API. Still unconfirmed: the social preview upload (API cannot show it).
7. ~~Push the tag `v0.1.0` and let **Publish Release (tags only)** finish~~ — **done**: run `51926671080` green, Release "Axiom v0.1.0" published as Latest, all six URLs 200.
8. Close Dependabot PRs #1–#4 and push the `.github/dependabot.yml` ignore fix from this workspace (the only repo change still pending).
9. Install and launch on at least one real machine per OS you can reach; record unsigned-installer behaviour and a real-download checksum check here.
10. Run the classroom pilot and the manual accessibility audit; record the outcomes.

See `docs/DECISIONS.md` for the decision log and `docs/adr/README.md` for decisions and reversal paths.

## Handoff archive (`Axiom-source.zip`)

The archive is built from an explicit allowlist, then verified **against the archive itself**: `zipfile.testzip()` integrity, forbidden paths absent, required paths present, brand PNG dimensions (hero 1600×720, social preview 1600×900), pure-MIT `LICENSE`, README hero/footer/links/`404`, and the generated review pack present with its fingerprint.

- **Included**: `.github/` (the three workflows, `dependabot.yml`, three issue templates, pull-request template), `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `HANDOFF.md`, `LICENSE`, `README.md`, `SECURITY.md`, `docs/` (including `CONTENT-LICENCE.md`, `SHIPPING-PLAYBOOK.md`, `HELP.md`, `DECISIONS.md`, `release.md`, `adr/README.md`, `review/README.md`, `review/baseline-review-pack.html`, `CLASSROOM-PILOT.md`, `ACCESSIBILITY.md`, `assets/hero.png` and the four real `screenshots/*.jpg`), `electron/{main,preload}.cjs`, `electron-builder.yml`, `index.html`, `package.json`, `package-lock.json`, `playwright.config.js`, `public/` (manifest, icons, `social-preview.png`), `release.mjs`, `scripts/` (serve-dist, generate-icons, capture-screenshots, capture-brand, validate-content, build-review-pack, `templates/brand.html`), `src/**`, `tests/**` (7 Vitest suites + Playwright spec), `tsconfig.json`, `vite.config.ts`.
- **Excluded**: `node_modules/`, `dist/`, `release/`, `out/`, `test-results/`, `playwright-report/`, `coverage/`, `artifacts/` (handoff ZIP and review-pack verification screenshots), `uploads/`, `wrangler.jsonc`, `freecode.jsonc`, `.freecode-source-ready`, `AGENTS.md` (workspace file), `*.zip`, `*.log`, `.env*`, `.pw-browsers/`.
- The archive's file count, byte size and SHA-256 are printed by the packaging command and reported in the handoff message (a file cannot contain its own hash).

## Quick local commands

```bash
npm ci
npm run dev            # Vite dev server
npm run typecheck && npm test && npm run build
npm run validate:content
npm run check:release
npm run review:pack    # regenerate docs/review/baseline-review-pack.html from src/content (run before npm test)
npx playwright install --with-deps chromium && npm run test:e2e   # after npm run build
npm run capture:screenshots                                     # after npm run build
npm run capture:brand                                           # after capture:screenshots + generate:icons
npm run desktop:pack   # Electron unpacked app for the current OS (needs Electron binary)
```
