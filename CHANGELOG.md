# Changelog

All notable changes to Axiom are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project intends to follow [Semantic Versioning](https://semver.org/) once it leaves technical preview. Versions below 1.0 may change behaviour between minor releases; the content pack schema is versioned separately (`schemaVersion: 1`).

## [Unreleased]

### Added
- Post-release download copy: README and the in-app Download panel now point at the latest published GitHub Release and explain a **404** as "the release is still publishing or that asset is missing", instead of the pre-tag "404 by design" wording. The README adds a **Verify your download** block with SHA-256 commands for PowerShell, macOS and Linux, and `docs/release.md` gains a "Verifying downloads" section.
- Printable baseline content review pack: `npm run review:pack` (`scripts/build-review-pack.mjs`) renders `docs/review/baseline-review-pack.html` from `src/content/rules.ts` and `src/content/objectives.ts` through Vite's SSR loader. It is deterministic (content fingerprint in `data-fingerprint`), self-contained (no scripts, no network requests, local system fonts), has A4 print CSS, per-rule evidence / probe / intervention / curriculum-mapping cards and a sign-off sheet for the two reviewers. `docs/review/README.md` documents the sign-off process.
- `tests/review-pack.test.ts` (2 tests): fails if the committed pack is stale against `src/content`, embeds a script or external URL, or drops the explicit "not evidence of review", "review pending" or no-coded-guard warnings.
- Human-follow-up kits: `docs/CLASSROOM-PILOT.md` (25–30 minute pilot plan, observation notes, feedback questions, privacy rules, what one session can and cannot show) and `docs/ACCESSIBILITY.md` (status **not audited**; 10-row manual WCAG 2.2 AA checklist and result table).
- Repository maintenance files: `.github/dependabot.yml` (weekly grouped npm and GitHub Actions updates; **npm semver-major updates ignored** — majors are deliberate migrations, while minor/patch and security updates keep coming), issue templates (bug report, feature/content request, classroom pilot/content feedback) and a pull-request template.
- Release-contract assertions for the new download-panel wording (`latest published GitHub Release` present, `Before tagging` absent) and e2e assertions for the same copy.
- EduBoard-style README front page: hero banner, one-line pitch, "Try it" line, For students / For teachers / For the classroom sections, real screenshot grid, Download badges + table, Everyday use, architecture, licence and the Purysho education collection footer. Release-contract badge URLs, the six download links and the 404-until-`v0.1.0` status note are unchanged.
- Brand artwork pipeline: `scripts/templates/brand.html` (two cards, 1600×720 hero and 1600×900 social preview) rendered by `scripts/capture-brand.mjs` (`npm run capture:brand`, Playwright/Chromium) from real production captures into `docs/assets/hero.png` and `public/icons/social-preview.png`.
- `docs/CONTENT-LICENCE.md`: proposed CC BY 4.0 note for original educational content (ADR-007 pending).
- Release-contract test assertions for the `capture:brand` script, the README hero link and the 1600×720 hero PNG.
- GitHub Actions: **CI** (typecheck, content validation, unit/oracle/contract tests, production build, Playwright e2e on `dist/` with Chromium installed via `--with-deps`), **Deploy GitHub Pages**, and **Desktop Release** (`workflow_dispatch` builds candidates only; `v*` tags verify version, generate and verify `SHA256SUMS.txt`, refuse overwrites and publish).
- Electron desktop shell (`electron/main.cjs`, `electron/preload.cjs`) with hardened `webPreferences`, permission denial, navigation blocking and a hidden `--smoke` launch check.
- `electron-builder.yml` and `release.mjs` for the five-artifact contract: `Axiom-Windows-x64-Setup.exe`, `Axiom-macOS-arm64.dmg`, `Axiom-macOS-x64.dmg`, `Axiom-Linux-x64.AppImage`, `Axiom-Linux-x64.deb`, plus `SHA256SUMS.txt`.
- Playwright configuration and e2e spec covering exact heading, no external requests, UC03 candidate→probe flow, UC04 first-error/consistent-line/alternative-method flow, Teacher Studio freeze revisions and the six download URLs.
- `scripts/capture-screenshots.mjs` (real 1280px JPEG captures, only referenced after they exist) and `scripts/generate-icons.mjs` (PWA icons + 1600×900 social preview, pure Node).
- Expanded tests: generator oracle over every objective/level (including a 1,100-item soak), transfer-item checks, infeasible-constraint checks, evidence heuristics M0–M4, content-pack validation, IndexedDB storage/migration/merge (fake-indexeddb), release-contract checks.
- IndexedDB storage backend (`axiom` v2: `meta`, `assignments`, `attempts`) with atomic snapshot saves, one-time migration from legacy `localStorage` key `axiom.local.v1` (kept as backup), localStorage fallback and guest-mode no-write.
- Content-pack validator (`src/content/pack.ts`), Web Worker for bounded exercise generation with stale-result ignoring and timeout fallback, SVG/PNG item card export, in-app desktop download panel.

### Changed
- Dependabot now ignores **all npm semver-major updates** (`dependency-name: "*"`, `version-update:semver-major`) instead of only Electron/electron-builder. When the config first went live, Dependabot immediately opened four major-version PRs (Vite 6→8, @vitejs/plugin-react 4→6, TypeScript 5→7, @types/node 22→26); three failed CI because those majors need coupled migrations. Minor and patch updates (and security updates) are unaffected.
- GitHub Actions bumped to current Node-24 majors after checking each action's `action.yml`: `actions/checkout@v7` (v7.0.1), `actions/setup-node@v7` (v7.2.0), `actions/configure-pages@v6` (v6.0.0), `actions/upload-pages-artifact@v5` (v5.0.1), `actions/deploy-pages@v5` (v5.0.1), `actions/upload-artifact@v7` (v7.0.2) and `actions/download-artifact@v8` (v8.0.2). The inputs in use (`node-version`, `cache`, `name`, `path`, `if-no-files-found`, `retention-days`) are compatible. The tag-only Publish job — which uses `download-artifact@v8` without `name` — ran green on the first `v*` tag (Desktop Release run `51926671080`): checksums generated and verified, release published.
- README release status, Documentation list, project layout and Development commands updated for the review pack, review process, classroom pilot kit and accessibility checklist.
- `docs/release.md` download-badge section now describes release links generically (latest published Release; 404 while publishing or if an asset is missing). All six `releaseDownloadUrl(...)` links, every badge URL and the `404` substring stay asserted by `tests/release-contract.test.ts`.
- `docs/DECISIONS.md`, `docs/SHIPPING-PLAYBOOK.md` and `HANDOFF.md` synchronised with the live GitHub state (`main` at `9eee76a`, Pages + CI green, licence detected as MIT, description fixed, tag `v0.1.0` and Release "Axiom v0.1.0" published as Latest with all six assets and six URLs returning 200).
- `npm run generate:icons` now generates PWA icons only; it no longer overwrites `public/icons/social-preview.png`.
- `LICENSE` is pure MIT again — the appended content note moved to `docs/CONTENT-LICENCE.md` so GitHub detects MIT instead of "Other".

## [0.1.0] — technical preview (released 26 December 2026)

Published as GitHub Release "Axiom v0.1.0" from tag `v0.1.0` on commit `9eee76a` (Desktop Release run `51926671080`). The 11 rules remain `baseline-seed`, review pending, and the installers are unsigned.

### Added
- Initial Axiom workbench per AX-SRS-001: exact BigInt rational/linear kernel, parser and equivalence checking, first-error vs. propagated step analysis.
- Five engines: Variant (seeded bounded generation), Misstep (guarded rules + discriminating probes), Balance, Plot (exact intersections), Proof.
- Student Player, Teacher Studio (generate, freeze revisions, export HTML/JSON/CSV/print, import with validation, annotate attempts, backup/delete), Classroom Mode and Coverage view.
- 11 baseline seed misconception rules across 11 objective families with curriculum discovery mappings. **Status: `baseline-seed`, review pending — not reviewed curriculum content.**
- Evidence heuristics M0–M4 and review intervals (pending educator calibration).
- Offline PWA: web manifest, generated service worker with versioned cache, standalone HTML export, CSP with no external origins.
- Vitest golden tests for the AX-SRS-001 §12 cases.

### Known limitations
- Baseline rules are unreviewed; the public content-pack validator rejects them until signed off.
- Installers are unsigned; no signing or notarisation is configured.
- Evidence states are heuristics, not validated mastery measures.
- 100% WCAG 2.2 AA conformance has not been audited by hand yet.
- Real-browser e2e (Playwright, 5 tests) passed in Chromium headless shell on a Linux sandbox job; GitHub Actions CI re-runs it and is authoritative.
- Native installers and the Electron `--smoke` check were not run in the authoring sandbox; GitHub Actions Desktop Release builds and smoke-checks them on native runners.
