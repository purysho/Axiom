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
- [x] `.github/workflows/pages.yml` — deploys `dist/` to GitHub Pages on `main` (owner set **Pages → Source: GitHub Actions** on 26 Dec 2026; manual dispatch run `51907637139` succeeded and <https://purysho.github.io/Axiom/> returns HTTP 200).
- [x] `.github/workflows/desktop-release.yml` — Windows (nsis x64), macOS arm64 (`macos-15` arm64 runner) and x64 (`macos-15-intel`), Linux (AppImage + deb x64); each job builds on its native runner, runs the unpacked app with `--smoke` (hidden window, must print `AXIOM_SMOKE_OK` and exit 0), then collects the exact filename.

## 4. Browser tests

- [x] `playwright.config.js`: `testDir: './tests'`, `testMatch: /e2e\.spec\.js/`, base URL `http://127.0.0.1:4173`, webServer `node scripts/serve-dist.mjs` (`reuseExistingServer: false`), viewport 1280×800.
- [x] `tests/e2e.spec.js` covers: exact `h1`/heading "Axiom" (collision check with `exact: true`), zero external requests, no console/page errors, UC03 `3/7` → `candidate` → probe → `supported`, UC04 `4x + 3 = 28` / `4x = 25` → First error + Consistent with prev, alternative valid method accepted, download panel six URLs + status note, freeze revision increments (`Frozen r1` → `Frozen r2`).
- [x] `scripts/serve-dist.mjs` serves the production `dist/` fallback; `npm run build` is required first (CI builds before e2e).
- [x] **Run in a Linux sandbox job (Chromium headless shell, Playwright 1.66.1)** after `npx playwright install --with-deps chromium`: `npm run build` then `npx playwright test` → **5 passed (3.3s)**, exit 0. GitHub Actions CI remains the authoritative e2e run, and push run `51906744233` on `main` passed both the web job and the Playwright e2e job. `HANDOFF.md` records the exact output.

## 5. Brand artwork — PWA icons, README hero and social preview

- [x] `scripts/generate-icons.mjs` (`npm run generate:icons`) generates `public/icons/icon-192.png`, `icon-512.png` and `icon.svg` using pure Node (zlib PNG encoder, no dependencies). It no longer writes `social-preview.png`.
- [x] `scripts/templates/brand.html` holds two cards in Axiom's product palette (navy `#173047`, cream `#F7F5EF`, teal `#187D78`, amber `#E9B44C`): `#hero` at 1600×720 and `#social` at 1600×900, with the brand lockup, an exercise-book grid background and the real Student Player capture in a browser frame. Local system fonts and repository images only — no network requests.
- [x] `scripts/capture-brand.mjs` (`npm run capture:brand`, Playwright/Chromium) renders `#hero` to `docs/assets/hero.png` (1600×720) and `#social` to `public/icons/social-preview.png` (1600×900), asserting each card's rendered box size before writing. Prerequisites: `docs/screenshots/student-diagnosis.jpg` (from `npm run capture:screenshots`) and `public/icons/icon.svg`.
- [x] `tests/release-contract.test.ts` asserts the `capture:brand` script, the README hero link, the 1600×720 hero PNG header/dimensions, the 1600×900 social preview PNG header/dimensions and the manifest icon files.
- [ ] Owner: upload `public/icons/social-preview.png` in the GitHub repository's About panel (social preview cannot be set from workflows with the default token).

## 6. README (EduBoard-style front page)

- [x] `# Axiom` title, one-line pitch ("Every mistake is an opportunity to understand."), plain description, hero image `docs/assets/hero.png` immediately after the intro, and a "**Try it:**" line linking the live web app, the help doc and the Download section.
- [x] Audience sections: **For students**, **For teachers**, **For the classroom**.
- [x] `## Download`: badges with download links — Windows text-only (`Windows_x64`, `#0067c0`, **no logo**), macOS `logo=apple`, Linux AppImage `logo=linux` on `#fcc624`, Debian `logo=debian` on `#a80030`; `for-the-badge` style. Status note directly below the badges: download links return **404 until the `v0.1.0` tag is pushed**; links are release-first, buttons-second.
- [x] Screenshot grid from four actual 1280×800 captures in `docs/screenshots/` (`student-diagnosis.jpg`, `teacher-studio.jpg`, `coverage.jpg`, `classroom-mode.jpg`), produced by `npm run capture:screenshots` against the production `dist/` in Chromium. The hero and social preview are derived from the real capture by `npm run capture:brand`. Regenerate with those commands; do not hand-edit or fabricate captures.
- [x] `## Everyday use`, "What is inside", the five engines, exactness/safety, baseline review-pending warning, Development, Documentation, Licence, and the `<!-- purysho-education-collection -->` footer linking the [classroom tool catalogue](https://purysho.github.io/#tools) and <https://github.com/purysho>.
- [x] First-launch notes (unsigned SmartScreen / Gatekeeper / `chmod +x`), docs links, licence: code MIT in `LICENSE`; proposed CC BY 4.0 content note in `docs/CONTENT-LICENCE.md` (keeps `LICENSE` pure MIT so GitHub detects MIT instead of "Other").

## 7. Repo hygiene (handoff ZIP allowlist)

Included: `.github/`, `docs/` (including `docs/assets/hero.png`, `docs/CONTENT-LICENCE.md`, `docs/SHIPPING-PLAYBOOK.md` and the four real `docs/screenshots/*.jpg`), `electron/`, `public/` (manifest + icons + social preview), `scripts/` (including `templates/brand.html` and `capture-brand.mjs`), `tests/`, `src/`, `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `HANDOFF.md`, `LICENSE`, `README.md`, `SECURITY.md`, `electron-builder.yml`, `index.html`, `package.json`, `package-lock.json`, `playwright.config.js`, `release.mjs`, `tsconfig.json`, `vite.config.ts` (`marketing/` is not created — nothing to ship yet; test config lives in `vite.config.ts`).

Excluded: `node_modules/`, `dist/`, `release/`, `out/`, `coverage/`, `test-results/`, `playwright-report/`, `artifacts/`, `wrangler.jsonc`, `freecode.jsonc`, `.freecode-source-ready`, `*.zip`, `*.log`, `.env*`, `AGENTS.md` (workspace file), `uploads/`.

The handoff ZIP build asserts these rules against the archive itself (integrity, forbidden absent, required present, brand PNG dimensions).

## 8. Honest reporting

- Never state e2e is green without a run printing it. The e2e suite printed `5 passed (3.3s)` on chromium in a Linux sandbox job using `npx playwright install --with-deps chromium`; CI re-runs it on every push and pull request and is authoritative (push run `51906744233` on `main`: web job and Playwright e2e job both passed).
- GitHub state (26 Dec 2026): repository public at `purysho/Axiom`, `main` at commit `7323566`; Pages live (`https://purysho.github.io/Axiom/` → HTTP 200); Pages dispatch run `51907637139` succeeded; Desktop Release dispatch run `51907650419` built Windows x64, macOS arm64, macOS x64 and Linux AppImage + `.deb` and passed `--smoke` on the native runners (candidate artifacts only). The original push-triggered Pages run `51906744145` failed at `configure-pages` before Pages was enabled — re-run it or let the next push supersede it. 0 tags / 0 releases: the six download URLs still return 404 until `v0.1.0` is pushed. About description/topics and the social preview upload are still owner actions; GitHub currently detects the licence as "Other" until the `LICENSE` split is pushed.
- Native installers cannot be built in a Linux-only environment; the Desktop Release workflow builds them on native runners. Unsigned status is documented everywhere.
- The Electron `--smoke` launch check has not been run in the authoring sandbox (the Electron binary is skipped there); the Desktop Release workflow runs it on each native runner before collecting artifacts.
- Baseline rules remain labelled review-pending; nothing in the repo claims educator approval.
