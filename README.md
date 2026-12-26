# Axiom

Every mistake is an opportunity to understand.

Axiom is a free, local-first diagnostic mathematics workbench for the classroom and the kitchen table. It checks arithmetic **exactly** (no floating-point drift), inspects working line by line, and proposes *candidate* causes for mistakes — never claiming a cause from a wrong answer alone. Five pure-TypeScript engines (Variant, Proof, Balance, Plot, Misstep) power a student player, a teacher studio, a projection-friendly classroom mode and a curriculum coverage view.

![Axiom hero — "Every mistake is an opportunity to understand." A browser window shows the Student Player beside a working-line check reading 4x + 3 = 28 (First error) and 4x = 25 (Consistent with prev).](docs/assets/hero.png)

**Try it:** open the live web app at [purysho.github.io/Axiom](https://purysho.github.io/Axiom/) — it installs as a PWA and keeps working offline after the first load, with no account. The [teacher & student help](docs/HELP.md) covers input syntax and each view; desktop installers are described under [Download](#download).

- **Source:** <https://github.com/purysho/Axiom>
- **Current version:** `0.1.0` — technical preview. The 11 included misconception rules are **baseline seed rules pending educator review** and are labelled as such throughout the app.
- **No accounts, no telemetry, no CDNs, no external fonts, no paid APIs.** Everything runs in your browser or desktop shell.

## For students

- Pick an objective, level and item count, then work at your own pace with exact answer checking.
- Ask for a hint, compare worked steps, or open the visual helpers: fraction strips, balance, graph plot, proof ordering and area models.
- When working is analysed, Axiom marks the first wrong line, lines that consistently follow from it, and labels any suspected misconception as a **candidate** that a follow-up probe may support or contradict.
- Guest mode writes nothing to the device; otherwise progress stays in this browser's local storage on this device.

## For teachers

- Generate seeded, reproducible assignments under explicit constraints, validate them, and freeze a revision so a class shares the same paper.
- Export standalone offline HTML, `.axiom.json`, a printable worksheet with a separate answer key, and CSV. Import assignment and response JSON with conflict-aware merging.
- Annotate attempts with provenance, back up or delete all local data, and reach the desktop installers from the in-app download panel.
- Check the Coverage view before using a rule in class: every baseline rule shows its review-pending status.

## For the classroom

- **Classroom Mode** gives a projection-first view of a frozen assignment revision, with reveal controls for a large on-screen problem.
- **Coverage** shows curriculum discovery mappings (England KS2–KS3 / US CCSS), rule families and their review status.
- Everything stays on the device in use — no class list, no logins, no student accounts.

## Screenshots

Real 1280×800 captures of the production build:

| Student Player — candidate diagnosis + follow-up probe | Teacher Studio — generator, export hub, evidence, downloads |
|---|---|
| ![Student Player showing a candidate diagnosis, the probe and the review-pending label](docs/screenshots/student-diagnosis.jpg) | ![Teacher Studio showing the generator, export hub, evidence table and download panel](docs/screenshots/teacher-studio.jpg) |
| **Coverage manifest — mappings and limitations** | **Classroom Mode — projector view** |
| ![Coverage manifest listing objectives, engines, curriculum discovery mappings and declared limitations](docs/screenshots/coverage.jpg) | ![Classroom Mode showing a large 2/3 + 1/4 problem with reveal controls](docs/screenshots/classroom-mode.jpg) |

Regenerate the screenshots with `npm run build`, `npx playwright install chromium` (once) and `npm run capture:screenshots`; `npm run capture:brand` re-renders the hero above and the 1600×900 social preview from those real captures.

## Download

[![Windows x64](https://img.shields.io/badge/Windows_x64-v0.1.0-0067c0?style=for-the-badge&labelColor=173047)](https://github.com/purysho/Axiom/releases/latest/download/Axiom-Windows-x64-Setup.exe)
[![macOS arm64](https://img.shields.io/badge/macOS_arm64-v0.1.0-2f2f2f?style=for-the-badge&labelColor=173047&logo=apple&logoColor=white)](https://github.com/purysho/Axiom/releases/latest/download/Axiom-macOS-arm64.dmg)
[![macOS x64](https://img.shields.io/badge/macOS_x64-v0.1.0-2f2f2f?style=for-the-badge&labelColor=173047&logo=apple&logoColor=white)](https://github.com/purysho/Axiom/releases/latest/download/Axiom-macOS-x64.dmg)
[![Linux AppImage](https://img.shields.io/badge/Linux_AppImage-v0.1.0-fcc624?style=for-the-badge&labelColor=173047&logo=linux&logoColor=white)](https://github.com/purysho/Axiom/releases/latest/download/Axiom-Linux-x64.AppImage)
[![Debian x64](https://img.shields.io/badge/Debian_x64-v0.1.0-a80030?style=for-the-badge&labelColor=173047&logo=debian&logoColor=white)](https://github.com/purysho/Axiom/releases/latest/download/Axiom-Linux-x64.deb)

**Release status.** The badges above and the table below point at the [latest published GitHub Release](https://github.com/purysho/Axiom/releases/latest) (`v0.1.0`, technical preview). If a link returns **404**, the release is still publishing or that asset is missing — use the [live web app](https://purysho.github.io/Axiom/) in the meantime.

| Platform | Architecture | File | First-launch note |
|---|---|---|---|
| Windows | x64 | [Axiom-Windows-x64-Setup.exe](https://github.com/purysho/Axiom/releases/latest/download/Axiom-Windows-x64-Setup.exe) | Unsigned → SmartScreen → **More info → Run anyway** |
| macOS | arm64 (Apple silicon) | [Axiom-macOS-arm64.dmg](https://github.com/purysho/Axiom/releases/latest/download/Axiom-macOS-arm64.dmg) | Unsigned → right-click the app → **Open** the first time |
| macOS | x64 (Intel) | [Axiom-macOS-x64.dmg](https://github.com/purysho/Axiom/releases/latest/download/Axiom-macOS-x64.dmg) | Unsigned → right-click the app → **Open** the first time |
| Linux | x64 | [Axiom-Linux-x64.AppImage](https://github.com/purysho/Axiom/releases/latest/download/Axiom-Linux-x64.AppImage) | `chmod +x Axiom-Linux-x64.AppImage` before launching |
| Debian / Ubuntu | x64 | [Axiom-Linux-x64.deb](https://github.com/purysho/Axiom/releases/latest/download/Axiom-Linux-x64.deb) | `sudo apt install ./Axiom-Linux-x64.deb` |
| Checksums | — | [SHA256SUMS.txt](https://github.com/purysho/Axiom/releases/latest/download/SHA256SUMS.txt) | SHA-256 for all five installers, generated and verified in CI |

**Verify your download.** Before running an installer, compare its SHA-256 with the matching line in `SHA256SUMS.txt` from the same Release:

| Platform | Command |
|---|---|
| Windows (PowerShell) | `Get-FileHash .\Axiom-Windows-x64-Setup.exe -Algorithm SHA256` |
| macOS | `shasum -a 256 Axiom-macOS-arm64.dmg` (or `Axiom-macOS-x64.dmg`) |
| Linux | `sha256sum Axiom-Linux-x64.AppImage` (or `sha256sum -c SHA256SUMS.txt` in a folder holding all six files) |

Installers are **unsigned** until a signing budget exists ([ADR-010](docs/adr/README.md)); no signature is claimed. The same five filenames appear in [`electron-builder.yml`](electron-builder.yml), [`.github/workflows/desktop-release.yml`](.github/workflows/desktop-release.yml), [`src/config/release.ts`](src/config/release.ts) (which drives the in-app download panel), this README and [`tests/release-contract.test.ts`](tests/release-contract.test.ts). Run `npm run check:release` to detect drift.

> Maintainers: the release workflow runs on `workflow_dispatch` (candidate artifacts only — never a Release) and on `v*` tags (verifies the tag matches `package.json`, refuses to overwrite an existing Release, generates and verifies `SHA256SUMS.txt`, then publishes). See [`docs/release.md`](docs/release.md).

## Everyday use

1. Open the app and choose **Student**, **Teacher**, **Classroom** or **Coverage**.
2. **Student:** choose an objective, level and item count, then answer or enter each line of working. A wrong answer alone never produces a named cause — only a `candidate` after a rule matches, and a probe is offered to confirm or rule it out.
3. **Teacher:** set the constraints, generate, review the items and freeze a revision. Export it, or hand the frozen revision to Classroom Mode for projection.
4. **Classroom:** pick the frozen revision, show the problem large, and reveal steps as the class talks it through.
5. **Coverage:** check mappings, rule families and review status before planning a lesson around a rule.
6. **Your data:** everything is stored locally. Export a backup from the Teacher profile dialog before clearing browser storage or changing device.

## What is inside

| Mode | What you can do |
|---|---|
| **Student Player** | Work through 11 objective families with exact answer checking, optional line-by-line working analysis, a hint ladder, follow-up probes, worked steps and five visual engines (fraction strips, balance, graph plot, proof ordering, area models). Export an item card as SVG or PNG, or export your responses as JSON. |
| **Teacher Studio** | Configure objective, level, item count, seed, mode and constraints; generate and validate in a Web Worker (with bounded fallback); freeze revisions; export standalone offline HTML, `.axiom.json`, printable worksheet (+ separate key) and CSV; import assignment and response JSON with conflict-aware merging; annotate attempts with provenance; back up or delete all local data. |
| **Classroom** | Projection-first view of a frozen assignment revision for whole-class talk. |
| **Coverage** | Curriculum mapping (England KS2–KS3 / US CCSS discovery mapping), rule families and their review status. |

### The five engines

- **Variant** — seeded, reproducible exercise generation under explicit constraints. Infeasible constraints are rejected, never silently relaxed.
- **Misstep** — working-line verification (first error vs. consistent follow-on vs. independent error), guarded misconception rules and discriminating probes. A wrong answer alone only ever yields a `candidate` diagnosis.
- **Balance** — step-by-step equation balance transformations that preserve equivalence; multiply-by-zero is rejected.
- **Plot** — exact rational intersections of linear graphs (point, parallel, coincident).
- **Proof** — ordering and justification checks for proof steps; standalone content checks.

### Exactness and safety

- Pure BigInt rational kernel: `0.1 + 0.2 = 3/10` exactly, `-2^2 = -4`, ambiguous `1/2x` is rejected with guidance, multiply-by-zero steps are rejected as non-equivalent.
- Strict Content-Security-Policy; zero network calls after load; service worker caches only same-origin assets.
- Data stays on the device: IndexedDB `axiom` (stores `meta`, `assignments`, `attempts`) with automatic migration from the legacy `localStorage` key `axiom.local.v1` (kept as a backup). Guest mode writes nothing. Browser storage is not encrypted at rest — use the shared-device guidance in the profile dialog.

## Baseline status — read this before using it in class

The 11 misconception rules and their curriculum mappings are **baseline seed content** (`status: "baseline-seed"`, `review: { math: "pending", pedagogy: "pending" }`). They are useful for exploring the workbench but they are **not** reviewed curriculum content and the public content-pack validator refuses to promote them until a mathematics educator and a pedagogy reviewer sign off. Evidence states M0–M4 are heuristics pending educator calibration, not calibrated mastery percentages.

The printable [baseline review pack](docs/review/baseline-review-pack.html) gathers all 11 rules, probes, interventions and mappings with a sign-off sheet for the two reviewers; the [review process](docs/review/README.md) explains what approval changes in `src/content/rules.ts`.

Open decisions (rule count, Electron confirmation, licensing/name clearance, release signing) and what is needed from the owner first are tracked in [`docs/DECISIONS.md`](docs/DECISIONS.md); decisions and reversal paths are in [`docs/adr/README.md`](docs/adr/README.md).

## Development

Requirements: Node.js 20+ (CI uses 22) and npm.

```bash
npm ci                  # or: npm install
npm run dev             # Vite dev server
npm run typecheck       # tsc -p tsconfig.json (strict)
npm test                # Vitest: kernel, engines, oracle, storage, evidence, content pack, release contract
npm run build           # production bundle in dist/ (+ dist/sw.js)
npm run validate:content
npm run test:e2e        # Playwright against dist/ served by scripts/serve-dist.mjs (build first)
npm run generate:icons  # regenerate PWA icons only (pure Node)
npm run capture:brand   # re-render docs/assets/hero.png + public/icons/social-preview.png from real captures
npm run review:pack     # regenerate docs/review/baseline-review-pack.html from src/content
```

Desktop shell (provisional Electron target, [ADR-002](docs/adr/README.md)):

```bash
npm run build
npm run desktop:pack   # unpacked app for the current OS (electron-builder --dir)
npm run desktop:dist   # installers for the current OS (same five-artifact contract as CI)
```

The desktop CI jobs also run each unpacked app with `--smoke` (hidden window, prints `AXIOM_SMOKE_OK`, exits 0). Native installers cannot be built on a machine other than their target OS; the [Desktop Release](.github/workflows/desktop-release.yml) workflow builds Windows, macOS (arm64 + x64) and Linux on native runners. In web-only jobs, set `ELECTRON_SKIP_BINARY_DOWNLOAD=1` to skip the Electron binary download.

### Project layout

```
src/core/        exact rational/linear kernel, parser, equivalence, step verification
src/engines/     variant, misstep, balance, plot, proof
src/content/     objectives, baseline rules, content-pack validator
src/learning/    evidence heuristics (M0–M4)
src/export/      standalone HTML/JSON/CSV/print adapters, SVG cards
src/workers/     Web Worker for bounded generation + typed client
src/storage/     IndexedDB backend, legacy migration, attempt merge
src/app/         React UI (Student, Teacher, Classroom, Coverage)
electron/        desktop shell (main + minimal preload)
scripts/         serve-dist, icon generator, screenshot + brand-card capture, content validation, review pack
  templates/     brand.html (README hero 1600×720, social preview 1600×900)
tests/           Vitest suites + Playwright e2e spec
docs/            decisions, ADRs, release contract, help, shipping checklist, pilot + accessibility kits
  assets/        hero.png (README hero)
  review/        baseline-review-pack.html (generated) + review process
  screenshots/   real 1280×800 captures of the production build
```

### Continuous integration

- **CI** (`.github/workflows/ci.yml`): `npm ci` → typecheck → content validation → unit/oracle/contract tests → build → service-worker cache check; then a separate job installs Chromium with `npx playwright install --with-deps chromium` and runs `npm run test:e2e` against the production `dist/`.
- **Deploy GitHub Pages** (`.github/workflows/pages.yml`): builds and deploys `dist/` to <https://purysho.github.io/Axiom/> from `main`. Repository setting **Pages → Source: GitHub Actions** is a one-time owner action.
- **Desktop Release** (`.github/workflows/desktop-release.yml`): as described above.

## Documentation

- [Teacher & student help](docs/HELP.md) — quick start, input syntax, privacy, troubleshooting
- [Open decisions & owner actions](docs/DECISIONS.md)
- [Architecture Decision Records 001–010](docs/adr/README.md)
- [Release contract](docs/release.md)
- [Shipping checklist](docs/SHIPPING-PLAYBOOK.md)
- [Handoff notes & honest limitations](HANDOFF.md)
- [Baseline content review pack](docs/review/baseline-review-pack.html) — printable pack for mathematics and pedagogy reviewers (rules, probes, interventions, sign-off sheet)
- [Review & sign-off process](docs/review/README.md)
- [Classroom pilot kit](docs/CLASSROOM-PILOT.md) — session plan, observation notes and feedback questions
- [Accessibility audit checklist](docs/ACCESSIBILITY.md) — WCAG 2.2 AA status and manual test script
- [Security policy](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## Licence

- **Code:** [MIT](LICENSE).
- **Original educational content** (objectives, seed rules, hints, worked steps, curriculum mapping notes): [CC BY 4.0](docs/CONTENT-LICENCE.md), as a proposed baseline pending owner confirmation (see [ADR-007](docs/adr/README.md)).
- Third-party content remains under its own licence and must be attributed separately.

Axiom is independent software; grade and curriculum references are discovery mappings, not endorsements by any examination board or standards body.

<!-- purysho-education-collection -->
## Purysho education collection

This project is part of the Purysho educational software portfolio, built around teacher control and practical classroom needs. Explore the [classroom tool catalogue](https://purysho.github.io/#tools) or the [developer portfolio](https://github.com/purysho). Consult this repository's own licence, release notes and limitations before deployment.
