# Open decisions and owner actions

This file records the decisions that only the project owner/reviewers can make, what working default the build currently assumes, and when each is needed. Nothing here is represented as approved.

## 1. What is needed from the owner first

| Order | Decision / action | Why it is blocking | Working default already in the build |
|---|---|---|---|
| 1 | **Educator review of the 11 baseline rules + curriculum mappings** (appoint a mathematics educator and pedagogy reviewer, or record an explicit scope reduction) | AX-SRS-001 §7.3–7.4: draft rules must not ship in a public pack as reviewed. This is the main v1.0 release blocker. | Rules remain visibly labelled `baseline-seed`, `review: pending`. Download panel and Coverage page show the same. |
| 2 | **Target rule count for the first public milestone** — 25 (prototype) vs 50 (MVP) vs staying at 11 seeds for a technical preview | Sets content authoring and review workload (80–180 person-hours per §13). | Build ships the 11 seed families across 11 objectives; no scope claim beyond "baseline seed". |
| 3 | **Confirm repository name `purysho/Axiom` and licence** (MIT code + CC BY 4.0 content) | Needed before creating the public GitHub repo and before branding; ADR-007. | Licence files use the proposed baseline; repo URL in `src/config/release.ts` points to `purysho/Axiom`. |
| 4 | **Confirm Electron as the desktop target** (or choose web-only / Tauri) | Determines whether five desktop artifacts are part of the release contract or only the hosted site. | Electron provisional per spec §5 and Shipping Playbook; ADR-002. The web app works independently either way. |
| 5 | **Create the GitHub repo, push, set Pages → GitHub Actions, add topics + social preview, push a `v0.1.0` tag when ready** | The release workflow publishes downloads only from a matching tag. Downloads 404 until then by design. | README badges and in-app download pills point at `releases/latest/download/...` with an explicit pre-release status note. |

## 2. Recommended path for rule count

1. **Now – first push (technical preview):** keep the 11 baseline seed rules, ship with explicit `review: pending` labels. Do not release as v1.0.0.
2. **Next (prototype):** add 14 more seed rules to reach 25 total, prioritising families already in §7.4 (fraction comparison, decimal place value, ratio unit rate, algebra substitution, graph gradient). Each must have guards, probe, intervention, transfer and collision tests.
3. **MVP (50 rules):** requires at least one named mathematics educator and one pedagogy reviewer to approve rules in batches; only `status: "reviewed"` rules enter the default public pack once review starts.
4. **v1.0.0 (100 rules):** only after T06 diagnostic evaluation (≥300 educator-labelled traces, precision ≥95%, coverage ≥70% on sufficiently evidenced in-scope cases) and the classroom pilot.

If reviewer capacity is unavailable, record the reduction in `docs/DECISIONS.md` and keep the product version below 1.0.

## 3. Decision log

| Date | Decision | Owner confirmation | Notes |
|---|---|---|---|
| 2026-12-24 | Baseline implementation uses native exact kernel, Electron provisional shell, IndexedDB, English-first | Pending | Working defaults recorded in ADRs 001–010 |

## 4. Owner push checklist (after the handoff ZIP is pushed)

1. Create/confirm empty GitHub repository `purysho/Axiom`.
2. Extract `Axiom-source.zip` into the repo folder and push `main` (lockfile included).
3. Repository **Settings → Pages → Source: GitHub Actions**.
4. About panel: website `https://purysho.github.io/Axiom/`, topics, social preview `public/icons/social-preview.png`.
5. Wait for **CI** to pass (typecheck → unit tests → build → Playwright e2e).
6. Confirm the e2e job ran Chromium with `--with-deps`. The same 5-test suite passed in Chromium headless shell in the authoring sandbox (`5 passed (3.3s)`); CI is the authoritative run on every push.
7. Create the tag `v0.1.0` only when `package.json` version is `0.1.0` (the workflow refuses mismatches).
8. Verify artifacts return HTTP 200:
   `curl -sI -L -o /dev/null -w "%{http_code}\n" https://github.com/purysho/Axiom/releases/latest/download/Axiom-Windows-x64-Setup.exe` (and the other four files + `SHA256SUMS.txt`).
9. Install and launch on at least one real machine per OS you can reach; record unsigned SmartScreen/Gatekeeper behaviour in `HANDOFF.md`.
