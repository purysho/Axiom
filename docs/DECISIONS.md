# Open decisions and owner actions

This file records the decisions that only the project owner/reviewers can make, what working default the build currently assumes, and when each is needed. Nothing here is represented as approved.

## 1. What is needed from the owner first

| Order | Decision / action | Why it is blocking | Working default already in the build |
|---|---|---|---|
| 1 | **Educator review of the 11 baseline rules + curriculum mappings** (appoint a mathematics educator and pedagogy reviewer, or record an explicit scope reduction) | AX-SRS-001 §7.3–7.4: draft rules must not ship in a public pack as reviewed. This is the main v1.0 release blocker. | Rules remain visibly labelled `baseline-seed`, `review: pending`. Download panel and Coverage page show the same. |
| 2 | **Target rule count for the first public milestone** — 25 (prototype) vs 50 (MVP) vs staying at 11 seeds for a technical preview | Sets content authoring and review workload (80–180 person-hours per §13). | Build ships the 11 seed families across 11 objectives; no scope claim beyond "baseline seed". |
| 3 | **Confirm repository name `purysho/Axiom` and licence** (MIT code + CC BY 4.0 content) | Needed before creating the public GitHub repo and before branding; ADR-007. | Licence files use the proposed baseline; repo URL in `src/config/release.ts` points to `purysho/Axiom`. |
| 4 | **Confirm Electron as the desktop target** (or choose web-only / Tauri) | Determines whether five desktop artifacts are part of the release contract or only the hosted site. | Electron provisional per spec §5 and Shipping Playbook; ADR-002. The web app works independently either way. |
| 5 | **Push a `v0.1.0` tag when the desktop downloads should go live** — repo, Pages, CI, MIT licence detection, homepage, topics and description are in place; a typo in the description and the social preview upload remain owner UI actions | The release workflow publishes downloads only from a matching tag. Download links return 404 until the tag run finishes. | README badges and the in-app download panel point at `releases/latest/download/...` and describe them as the latest published GitHub Release, with a 404 fallback. |

## 2. Recommended path for rule count

1. **Now – technical preview:** keep the 11 baseline seed rules, ship with explicit `review: pending` labels. Do not release as v1.0.0. Hand both reviewers the printable pack at [`docs/review/baseline-review-pack.html`](review/baseline-review-pack.html) (regenerate with `npm run review:pack` after any content change) and follow [`docs/review/README.md`](review/README.md). Five rules currently have **no coded guard** (`AX-MIS-PCT-001`, `AX-MIS-RAT-001`, `AX-MIS-ALG-001`, `AX-MIS-ALG-003`, `AX-MIS-GRA-001`) and need a concrete guard — or an explicit scope decision to leave them out of the public pack — before any public reviewed pack exists.
2. **Next (prototype):** add 14 more seed rules to reach 25 total, prioritising families already in §7.4 (fraction comparison, decimal place value, ratio unit rate, algebra substitution, graph gradient). Each must have guards, probe, intervention, transfer and collision tests.
3. **MVP (50 rules):** requires at least one named mathematics educator and one pedagogy reviewer to approve rules in batches; only `status: "reviewed"` rules enter the default public pack once review starts.
4. **v1.0.0 (100 rules):** only after T06 diagnostic evaluation (≥300 educator-labelled traces, precision ≥95%, coverage ≥70% on sufficiently evidenced in-scope cases) and the classroom pilot.

If reviewer capacity is unavailable, record the reduction in `docs/DECISIONS.md` and keep the product version below 1.0.

## 3. Decision log

| Date | Decision | Owner confirmation | Notes |
|---|---|---|---|
| 2026-12-24 | Baseline implementation uses native exact kernel, Electron provisional shell, IndexedDB, English-first | Pending | Working defaults recorded in ADRs 001–010 |
| 2026-12-26 | Repository `purysho/Axiom` made public and `main` pushed (commit `7323566`); GitHub Pages enabled with source GitHub Actions and live at <https://purysho.github.io/Axiom/>; Desktop Release dispatched once (candidate artifacts only); README front page redesigned EduBoard-style; `LICENSE` split into pure MIT + `docs/CONTENT-LICENCE.md` (proposed CC BY 4.0) so GitHub detects MIT | Repo/Pages confirmed by owner; licence split and About metadata pending owner confirmation | 0 tags / 0 releases; download links stay 404 until `v0.1.0` is pushed |
| 2026-12-26 | Second push to `main` (`7207c9a`, "v0.0.2"): EduBoard-style README, hero + social-preview artwork, pure-MIT `LICENSE` split, brand capture pipeline | Owner pushed; About homepage, description and 11 topics set via the GitHub UI | CI run `51911019955` and Pages run `51911019986` succeeded; GitHub now detects **MIT**; the earlier failed Pages run `51906744145` now reports success. 0 tags / 0 releases. Description has a typo (`. never guessing.`) and needs replacing; social preview upload not confirmed. The third update (post-release copy, review pack, pilot + accessibility kits, Dependabot, action bumps, templates) is **not pushed yet**. |

## 4. Owner push checklist (after the handoff ZIP is pushed)

> **Status 26 Dec 2026 (after the second push):** steps 1–3 and 5–6 are done — repo public, Pages live, CI and Pages green on `7207c9a`, Desktop Release dispatch `51907650419` green on all four platforms. Step 4 is done except the social preview upload and a typo in the description. Step 7 (the `v0.1.0` tag) is next; steps 8–9 follow the first Release. **Order matters:** tag `v0.1.0` on `7207c9a` and let the Release publish *before* pushing the third update — that update's README and download panel say links open the latest published Release, which would be inaccurate for the few minutes between the push and the tag.

1. Create/confirm empty GitHub repository `purysho/Axiom`. — **done**
2. Extract `Axiom-source.zip` into the repo folder and push `main` (lockfile included). — **done** (`7323566`, then `7207c9a`); re-extract the refreshed ZIP for the review pack, pilot/accessibility kits, maintenance files and action bumps.
3. Repository **Settings → Pages → Source: GitHub Actions**. — **done**; the site returns HTTP 200 and Pages runs on `main` are green.
4. About panel: website `https://purysho.github.io/Axiom/` — **set**; topics (11: `classroom`, `diagnostic-assessment`, `education`, `electron`, `local-first`, `mathematics`, `maths`, `offline-first`, `pwa`, `react`, `typescript`) — **set**; description — **set but contains a typo**; social preview `public/icons/social-preview.png` — **confirm it is uploaded**. Corrected description (213 characters):
   `Free, local-first diagnostic maths workbench: exact arithmetic, line-by-line working checks, and candidate-only misconception hints — never guessing. Web PWA + Electron desktop; no accounts, no telemetry, no CDNs.`
5. Wait for **CI** to pass (typecheck → unit tests → build → Playwright e2e).
6. Confirm the e2e job ran Chromium with `--with-deps`. The same 5-test suite passed in Chromium headless shell in the authoring sandbox (`5 passed (3.0s)` on the latest run); CI is the authoritative run on every push.
7. Create the tag `v0.1.0` when `package.json` version is `0.1.0` (the workflow refuses mismatches): `git tag v0.1.0 && git push origin v0.1.0`. Keep "Set as a pre-release" **unchecked** — `releases/latest/download/...` resolves only to the latest non-prerelease Release. Optionally dispatch **Desktop Release** on `main` first: it builds candidates only (Publish job skipped) and smoke-tests the bumped action majors in the build jobs. The Publish job's `download-artifact@v8` still runs for the first time on the tag.
8. Verify artifacts return HTTP 200:
   `for f in Axiom-Windows-x64-Setup.exe Axiom-macOS-arm64.dmg Axiom-macOS-x64.dmg Axiom-Linux-x64.AppImage Axiom-Linux-x64.deb SHA256SUMS.txt; do curl -sIL -o /dev/null -w "$f %{http_code}\n" "https://github.com/purysho/Axiom/releases/latest/download/$f"; done`
9. Install and launch on at least one real machine per OS you can reach; record unsigned SmartScreen/Gatekeeper behaviour in `HANDOFF.md`.
10. Only after the Release is live and the six URLs return 200, push the third update (`Axiom-source.zip` from this workspace) and confirm CI + Pages are green.
