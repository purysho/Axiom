# Changelog

All notable changes to Axiom are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project intends to follow [Semantic Versioning](https://semver.org/) once it leaves technical preview. Versions below 1.0 may change behaviour between minor releases; the content pack schema is versioned separately (`schemaVersion: 1`).

## [Unreleased]

### Added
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
- `npm run generate:icons` now generates PWA icons only; it no longer overwrites `public/icons/social-preview.png`.
- `LICENSE` is pure MIT again — the appended content note moved to `docs/CONTENT-LICENCE.md` so GitHub detects MIT instead of "Other".

## [0.1.0] — technical preview (unreleased)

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
