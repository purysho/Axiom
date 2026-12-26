# Shipping Playbook — operative checklist for Axiom

> **About this file.** The project owner supplied `SHIPPING-PLAYBOOK.md` as an attachment in chat during the build session. This file is the operative checklist extracted from that attachment and the status of each item in this repository. **The owner should paste the attached playbook verbatim here** if the repository must carry the original wording — the wording below is a faithful summary of the requirements that were implemented, not a verbatim copy.

## 1. Artifact contract (checksum contract)

Five installer artifacts plus checksums, identical everywhere the contract appears:

| Platform | Arch | Filename |
|---|---|---|
| Windows | x64 | `Axiom-Windows-x64-Setup.exe` |
| macOS | arm64 | `Axiom-macOS-arm64.dmg` |
| macOS | x64 | `Axiom-macOS-x64.dmg` |
| Linux | x64 | `Axiom-Linux-x64.AppImage` |
| Debian / Ubuntu | x64 | `Axiom-Linux-x64.deb` |
| Integrity | — | `SHA256SUMS.txt` |

Single source of truth: `src/config/release.ts` (`ARTIFACTS`, `CHECKSUMS_FILENAME`, `ALL_RELEASE_FILENAMES`, `releaseDownloadUrl`, `shieldsBadgeUrl`).

Mirrored in:

- [x] `electron-builder.yml` (`artifactName` per platform; appId `org.purysho.axiom`, productName `Axiom`)
- [x] `.github/workflows/desktop-release.yml` (collect, assemble, hash, verify, upload names)
- [x] In-app Download panel (`src/app/components/DownloadPanel.tsx`, rendered in Teacher Studio; imports the contract, hardcodes no filenames)
- [x] `README.md` (badge links + download table)
- [x] `tests/release-contract.test.ts` (asserts every location), `tests/e2e.spec.js` (asserts the six hrefs), `release.mjs` (`--check` drift detector)
- [x] `docs/release.md`

## 2. Release trigger and publish policy

- [x] `workflow_dispatch` builds candidates and uploads workflow artifacts only; it never creates a Release (`publish` job gated on `github.ref_type == 'tag'`).
- [x] Only a `v*` tag publishes; tag must equal `v<package.json version>`.
- [x] Published tags/Releases are never overwritten — the workflow fails if the Release already exists; bad releases are deleted, the version bumped, a new tag pushed.
- [x] `SHA256SUMS.txt` is generated (`node release.mjs --write-sums`) **and** verified against the archived files (`node release.mjs --verify`) before publishing.
- [x] `gh release create` runs only in the "Publish Release (tags only)" job.

## 3. Workflows

- [x] `.github/workflows/ci.yml` — web job: `npm ci` → typecheck → content validation → unit tests → build → service-worker cache check; separate browser job: `npx playwright install --with-deps chromium` then `npm run test:e2e` against production `dist/`; Playwright report uploaded on failure. `ELECTRON_SKIP_BINARY_DOWNLOAD: "1"` on web-only jobs.
- [x] `.github/workflows/pages.yml` — deploys `dist/` to GitHub Pages on `main` (Pages source must be set to "GitHub Actions" once by the owner).
- [x] `.github/workflows/desktop-release.yml` — Windows (nsis x64), macOS arm64 (`macos-15` arm64 runner) and x64 (`macos-15-intel`), Linux (AppImage + deb x64); each job builds on its native runner, runs the unpacked app with `--smoke` (hidden window, must print `AXIOM_SMOKE_OK` and exit 0), then collects the exact filename.

## 4. Browser tests

- [x] `playwright.config.js`: `testDir: './tests'`, `testMatch: /e2e\.spec\.js/`, base URL `http://127.0.0.1:4173`, webServer `node scripts/serve-dist.mjs` (`reuseExistingServer: false`), viewport 1280×800.
- [x] `tests/e2e.spec.js` covers: exact `h1`/heading "Axiom" (collision check with `exact: true`), zero external requests, no console/page errors, UC03 `3/7` → `candidate` → probe → `supported`, UC04 `4x + 3 = 28` / `4x = 25` → First error + Consistent with prev, alternative valid method accepted, download panel six URLs + status note, freeze revision increments (`Frozen r1` → `Frozen r2`).
- [x] `scripts/serve-dist.mjs` serves the production `dist/` fallback; `npm run build` is required first (CI builds before e2e).
- [x] **Run in a Linux sandbox job (Chromium headless shell, Playwright 1.66.1)** after `npx playwright install --with-deps chromium`: `npm run build` then `npx playwright test` → **5 passed (3.3s)**, exit 0. GitHub Actions CI remains the authoritative e2e run. `HANDOFF.md` records the exact output.

## 5. Icons and social preview

- [x] `scripts/generate-icons.mjs` (`npm run generate:icons`) generates `public/icons/icon-192.png`, `icon-512.png`, `icon.svg` and `public/icons/social-preview.png` at **1600×900**, using pure Node (zlib PNG encoder, no dependencies).
- [x] `tests/release-contract.test.ts` asserts the PNG header, 1600×900 dimensions and manifest icon files.
- [ ] Owner: upload `public/icons/social-preview.png` in the GitHub repository's About panel (social preview cannot be set from workflows with the default token).

## 6. README

- [x] Title, one-line pitch, live URL, status/version, hero image `public/icons/social-preview.png`.
- [x] Badges with download links: Windows text-only (`Windows_x64`, `#0067c0`, **no logo**), macOS `logo=apple`, Linux AppImage `logo=linux` on `#fcc624`, Debian `logo=debian` on `#a80030`; `for-the-badge` style.
- [x] Status note: download links return **404 until the `v0.1.0` tag is pushed**; links are release-first, buttons-second.
- [x] Real screenshot table in `README.md` from four actual 1280×800 captures in `docs/screenshots/` (`student-diagnosis.jpg`, `teacher-studio.jpg`, `coverage.jpg`, `classroom-mode.jpg`), produced by `npm run capture:screenshots` against the production `dist/` in Chromium. Regenerate with that command; do not hand-edit or fabricate captures.
- [x] First-launch notes (unsigned SmartScreen / Gatekeeper / `chmod +x`), baseline rules review-pending warning, docs links, licence.

## 7. Repo hygiene (handoff ZIP allowlist)

Included: `.github/`, `docs/`, `electron/`, `marketing/` (not created — nothing to ship yet), `public/`, `scripts/`, `tests/`, `src/`, `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `HANDOFF.md`, `LICENSE`, `README.md`, `SECURITY.md`, `electron-builder.yml`, `index.html`, `package.json`, `package-lock.json`, `playwright.config.js`, `release.mjs`, `tsconfig.json`, `vite.config.ts`, `vitest.config.*` (test config lives in `vite.config.ts`), `docs/SHIPPING-PLAYBOOK.md`.

Excluded: `node_modules/`, `dist/`, `release/`, `test-results/`, `playwright-report/`, `wrangler.jsonc`, `freecode.jsonc`, `*.zip`, `*.log`, `AGENTS.md` (workspace file), `docs/screenshots/` unless real captures exist.

The handoff ZIP build asserts these rules against the archive itself (integrity, forbidden absent, required present).

## 8. Honest reporting

- Never state e2e is green without a run printing it. The e2e suite printed `5 passed (3.3s)` on chromium in a Linux sandbox job using `npx playwright install --with-deps chromium`; CI re-runs it on every push and pull request and is authoritative.
- Native installers cannot be built in a Linux-only environment; the Desktop Release workflow builds them on native runners. Unsigned status is documented everywhere.
- The Electron `--smoke` launch check has not been run in the authoring sandbox (the Electron binary is skipped there); the Desktop Release workflow runs it on each native runner before collecting artifacts.
- Baseline rules remain labelled review-pending; nothing in the repo claims educator approval.
