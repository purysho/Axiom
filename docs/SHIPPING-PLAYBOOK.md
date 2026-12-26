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
- [x] `.github/workflows/desktop-release.yml` — Windows (nsis x64), macOS arm64 (`macos-15` arm64 runner) and x64 (`macos-15-intel`), Linux (AppImage + deb x64); each job builds on its native runner, runs the unpacked app with `--smoke` (hidden window, must print `AXIOM_SMOKE_OK` and exit 0), then collects the exact filename. The tag `v0.1.0` must be pushed as a **tag only** (`git tag v0.1.0 && git push origin v0.1.0`); the workflow's gate refuses to run if a Release for that tag already exists, and its `gh release create … --latest` publishes the Release (never pre-release) once all four builds and the checksum verification succeed.
- [x] Action majors bumped to the current Node-24 releases, each checked against its `action.yml`: `actions/checkout@v7` (v7.0.1), `actions/setup-node@v7` (v7.2.0), `actions/configure-pages@v6` (v6.0.0), `actions/upload-pages-artifact@v5` (v5.0.1), `actions/deploy-pages@v5` (v5.0.1), `actions/upload-artifact@v7` (v7.0.2), `actions/download-artifact@v8` (v8.0.2). Every input in use is compatible. **Exercised on GitHub** on `9eee76a`: CI run `51913616791` (checkout@v7, setup-node@v7, upload-artifact@v7; web + e2e jobs green), Pages run `51913616951` (configure-pages@v6, upload-pages-artifact@v5, deploy-pages@v5; green) and **Desktop Release tag run `51926671080` on `v0.1.0`** — gate, unit, all four desktop builds with upload-artifact@v7, and the **Publish Release (tags only)** job with `download-artifact@v8` without `name`, checksum generation/verification and `gh release create … --latest` all succeeded. Every action in the repo has now run green on GitHub.
- [x] `.github/dependabot.yml` — weekly Dependabot updates: npm (grouped dev minor/patch, grouped React packages; **all npm semver-major updates ignored** with `dependency-name: "*"` — major upgrades are deliberate migrations, and Dependabot security updates are unaffected) and GitHub Actions (all grouped). On first going live (third push) it immediately opened four major PRs — #1 TypeScript 5→7 (CI failed at typecheck: side-effect CSS import), #2 @vitejs/plugin-react 4→6 and #3 Vite 6→8 (CI failed at `npm ci`: peer conflict), #4 @types/node 22→26 (CI passed). None merged; the owner closes #1–#4 and pushes the wildcard-ignore fix.
- [x] Issue templates (`.github/ISSUE_TEMPLATE/{bug_report,feature_request,content_review}.md`) and `.github/pull_request_template.md`.

## 4. Browser tests

- [x] `playwright.config.js`: `testDir: './tests'`, `testMatch: /e2e\.spec\.js/`, base URL `http://127.0.0.1:4173`, webServer `node scripts/serve-dist.mjs` (`reuseExistingServer: false`), viewport 1280×800.
- [x] `tests/e2e.spec.js` covers: exact `h1`/heading "Axiom" (collision check with `exact: true`), zero external requests, no console/page errors, UC03 `3/7` → `candidate` → probe → `supported`, UC04 `4x + 3 = 28` / `4x = 25` → First error + Consistent with prev, alternative valid method accepted, download panel six URLs + latest-published-Release status note with the 404 fallback, freeze revision increments (`Frozen r1` → `Frozen r2`).
- [x] `scripts/serve-dist.mjs` serves the production `dist/` fallback; `npm run build` is required first (CI builds before e2e).
- [x] **Run in a Linux sandbox job (Chromium headless shell 161.0.8219.4, Playwright 1.66.1)** after `npx playwright install --with-deps chromium`: `npm run build` then `npx playwright test` → **5 passed (3.0s)** on the latest run, after the download-panel copy changed; earlier sandbox run `5 passed (3.3s)`. GitHub Actions CI remains the authoritative e2e run: push run `51906744233` on `7323566` and push run `51911019955` on `7207c9a` both passed the web job and the Playwright e2e job. `HANDOFF.md` records the exact output.

## 5. Brand artwork — PWA icons, README hero and social preview

- [x] `scripts/generate-icons.mjs` (`npm run generate:icons`) generates `public/icons/icon-192.png`, `icon-512.png` and `icon.svg` using pure Node (zlib PNG encoder, no dependencies). It no longer writes `social-preview.png`.
- [x] `scripts/templates/brand.html` holds two cards in Axiom's product palette (navy `#173047`, cream `#F7F5EF`, teal `#187D78`, amber `#E9B44C`): `#hero` at 1600×720 and `#social` at 1600×900, with the brand lockup, an exercise-book grid background and the real Student Player capture in a browser frame. Local system fonts and repository images only — no network requests.
- [x] `scripts/capture-brand.mjs` (`npm run capture:brand`, Playwright/Chromium) renders `#hero` to `docs/assets/hero.png` (1600×720) and `#social` to `public/icons/social-preview.png` (1600×900), asserting each card's rendered box size before writing. Prerequisites: `docs/screenshots/student-diagnosis.jpg` (from `npm run capture:screenshots`) and `public/icons/icon.svg`.
- [x] `tests/release-contract.test.ts` asserts the `capture:brand` script, the README hero link, the 1600×720 hero PNG header/dimensions, the 1600×900 social preview PNG header/dimensions and the manifest icon files.
- [ ] Owner: confirm `public/icons/social-preview.png` is uploaded in the GitHub repository's About panel (social preview cannot be set from workflows with the default token and is not reported by the repository API, so it cannot be verified from here).

## 6. README (EduBoard-style front page)

- [x] `# Axiom` title, one-line pitch ("Every mistake is an opportunity to understand."), plain description, hero image `docs/assets/hero.png` immediately after the intro, and a "**Try it:**" line linking the live web app, the help doc and the Download section.
- [x] Audience sections: **For students**, **For teachers**, **For the classroom**.
- [x] `## Download`: badges with download links — Windows text-only (`Windows_x64`, `#0067c0`, **no logo**), macOS `logo=apple`, Linux AppImage `logo=linux` on `#fcc624`, Debian `logo=debian` on `#a80030`; `for-the-badge` style. Status note directly below the badges (post-release wording): badges and table point at the **latest published GitHub Release** (`v0.1.0`); if a link returns **404**, the release is still publishing or that asset is missing. Below the table, a **Verify your download** block gives the SHA-256 check command for PowerShell, macOS (`shasum -a 256`) and Linux (`sha256sum` / `sha256sum -c SHA256SUMS.txt`). Links are release-first, buttons-second. The `404` substring stays asserted by the contract test.
- [x] Screenshot grid from four actual 1280×800 captures in `docs/screenshots/` (`student-diagnosis.jpg`, `teacher-studio.jpg`, `coverage.jpg`, `classroom-mode.jpg`), produced by `npm run capture:screenshots` against the production `dist/` in Chromium. The hero and social preview are derived from the real capture by `npm run capture:brand`. Regenerate with those commands; do not hand-edit or fabricate captures.
- [x] `## Everyday use`, "What is inside", the five engines, exactness/safety, baseline review-pending warning, Development, Documentation, Licence, and the `<!-- purysho-education-collection -->` footer linking the [classroom tool catalogue](https://purysho.github.io/#tools) and <https://github.com/purysho>.
- [x] First-launch notes (unsigned SmartScreen / Gatekeeper / `chmod +x`), docs links, licence: code MIT in `LICENSE`; proposed CC BY 4.0 content note in `docs/CONTENT-LICENCE.md` (keeps `LICENSE` pure MIT so GitHub detects MIT instead of "Other").

## 7. Repo hygiene (handoff ZIP allowlist)

Included: `.github/` (three workflows, `dependabot.yml`, three issue templates, pull-request template), `docs/` (including `docs/assets/hero.png`, `docs/CONTENT-LICENCE.md`, `docs/SHIPPING-PLAYBOOK.md`, `docs/CLASSROOM-PILOT.md`, `docs/ACCESSIBILITY.md`, `docs/review/README.md`, the generated `docs/review/baseline-review-pack.html` and the four real `docs/screenshots/*.jpg`), `electron/`, `public/` (manifest + icons + social preview), `scripts/` (including `templates/brand.html`, `capture-brand.mjs` and `build-review-pack.mjs`), `tests/` (7 Vitest suites + Playwright spec), `src/`, `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `HANDOFF.md`, `LICENSE`, `README.md`, `SECURITY.md`, `electron-builder.yml`, `index.html`, `package.json`, `package-lock.json`, `playwright.config.js`, `release.mjs`, `tsconfig.json`, `vite.config.ts` (`marketing/` is not created — nothing to ship yet; test config lives in `vite.config.ts`).

Excluded: `node_modules/`, `dist/`, `release/`, `out/`, `coverage/`, `test-results/`, `playwright-report/`, `artifacts/`, `wrangler.jsonc`, `freecode.jsonc`, `.freecode-source-ready`, `*.zip`, `*.log`, `.env*`, `AGENTS.md` (workspace file), `uploads/`.

The handoff ZIP build asserts these rules against the archive itself (integrity, forbidden absent, required present, brand PNG dimensions).

## 8. Honest reporting

- Never state e2e is green without a run printing it. The e2e suite printed `5 passed (3.0s)` on chromium in a Linux sandbox job using `npx playwright install --with-deps chromium` after the download-panel copy changed (earlier run `5 passed (3.3s)`); CI re-runs it on every push and pull request and is authoritative (push run `51906744233` on `7323566` and push run `51911019955` on `7207c9a`: web job and Playwright e2e job both passed).
- GitHub state (26 Dec 2026, after the first Release, verified through the API): repository public at `purysho/Axiom`, `main` at `9eee76a` ("v0.0.3"), **tag `v0.1.0` on `9eee76a`, Release "Axiom v0.1.0" published 09:17:43Z as Latest (not draft, not pre-release)** with six assets: Windows setup, macOS arm64, macOS x64, Linux AppImage, Linux `.deb` and `SHA256SUMS.txt`. **All six `releases/latest/download/...` URLs return HTTP 200.** Desktop Release tag run `51926671080` succeeded 7/7 (gate → unit → four builds → Publish Release (tags only) with `download-artifact@v8`, checksum verification and `gh release create … --latest`). CI run `51913616791` and Pages run `51913616951` succeeded on `9eee76a`; <https://purysho.github.io/Axiom/> returns HTTP 200. The review pack, review README, pilot + accessibility kits, Dependabot config, templates and bumped workflows are all on `main`. Licence detected as **MIT**; homepage `https://purysho.github.io/Axiom/`; 11 topics set; **description fixed** through the UI (now `…misconception hints — never guessing. Web PWA…`). Dependabot is live and its four major-version PRs (#1–#4, none merged; three failing CI) are **still open**; the wildcard-ignore fix and docs sync are prepared in the workspace, not pushed. Social preview upload unconfirmed. No installer has been installed/launched on a real machine yet.
- Sandbox jobs run in fresh Linux containers without access to GitHub credentials; Freecode Cloud cannot push, tag, or change repository settings.
- Native installers cannot be built in a Linux-only environment; the Desktop Release workflow builds them on native runners. Unsigned status is documented everywhere.
- The Electron `--smoke` launch check has not been run in the authoring sandbox (the Electron binary is skipped there); the Desktop Release workflow runs it on each native runner before collecting artifacts.
- Baseline rules remain labelled review-pending; nothing in the repo claims educator approval.
