# Architecture Decision Records

Status legend: **Proposed** (owner/reviewer confirmation pending) · **Accepted** · **Superseded**.

Per AX-SRS-001 §14, no ADR is represented as approved without owner/reviewer confirmation. Entries below record the working baseline chosen so implementation and tests can proceed, plus the reversal path.

| ADR | Topic | Working status |
|---|---|---|
| 001 | Exact kernel vs external CAS | Proposed — native kernel baseline |
| 002 | Desktop shell | Proposed — Electron provisional |
| 003 | Standalone HTML bundling & CSP | Proposed — accepted working baseline |
| 004 | Storage & migration | Proposed — IndexedDB + legacy localStorage migration |
| 005 | Evidence thresholds | Draft — M0–M4 heuristics pending educator calibration |
| 006 | Curriculum coverage & rule count | Open — decision record for owner |
| 007 | Licensing & name | Open — MIT code / CC BY 4.0 content assumed pending clearance |
| 008 | Locale scope | Proposed — English (en-GB/en-US) first |
| 009 | Accessible math rendering | Proposed — semantic text + speech labels, stacked HTML fractions |
| 010 | Release signing | Open — unsigned builds documented until budget exists |

---

## ADR-001 — Exact mathematical kernel

**Status:** Proposed (owner/engineering reviewer confirmation pending)

**Decision:** Use the native pure-TypeScript BigInt rational + linear kernel in `src/core/` rather than adopting CortexJS Compute Engine, Nerdamer or Math.js. No `eval`, no arbitrary CAS syntax, bounded input (512 chars, 256 AST nodes, 32 nesting, 100-digit literals, 4096-bit intermediates), explicit precedence with `-2^2 = -(2^2)` and rejection of ambiguous `1/2x`.

**Consequences:** Small bundle (~108 KB gzipped app JS against the 1 MB budget), deterministic offline behaviour, exact `0.1 + 0.2 = 3/10`. Scope is limited to linear/rational v1.0 subsets; anything else returns `unknown`. AX04 benchmark against candidate CAS libraries is still required before the decision is marked Accepted.

**Reversal path:** Kernel functions are isolated behind `src/core/{parse,equivalent,checkStep}`; a CAS adapter could replace the implementation without changing UI or diagnostic contracts.

---

## ADR-002 — Desktop shell

**Status:** Proposed (provisional Purysho playbook baseline; owner confirmation pending)

**Decision:** Electron with `electron-builder`, delivering the five-artifact contract: `Axiom-Windows-x64-Setup.exe`, `Axiom-macOS-arm64.dmg`, `Axiom-macOS-x64.dmg`, `Axiom-Linux-x64.AppImage`, `Axiom-Linux-x64.deb`, and `SHA256SUMS.txt`. Security baseline: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, deny all permissions, block in-app navigation/new windows (explicit external HTTPS opens in system browser), no arbitrary filesystem or command IPC.

**Consequences:** Matches the Shipping Playbook error-handling and artifact contract; installer size budget is ≤150 MB per platform (unmeasured until first CI build). Tauri is not used in this baseline.

**Reversal path:** The renderer is a static `dist/` bundle with relative base, so a Tauri or web-only shell can wrap the same files; `electron/` and `desktop-release.yml` can be removed without touching application code. AX11 must still compare measured artifacts before stable release.

---

## ADR-003 — Standalone HTML bundling & CSP

**Status:** Proposed (working baseline)

**Decision:** Standalone offline HTML exports embed the frozen assignment JSON with script-terminator escaping (`<` → `\u003c` etc.) and inline local CSS/JS only, with zero CDN, fetch, service worker or external font references. The main app ships CSP `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'` (inline styles permitted deliberately because the UI uses small inline style attributes, matching playbook §6).

**Consequences:** Standalone HTML works on `file://` on desktop Chromium/Firefox; mobile file restrictions require the hosted player fallback. Answer keys inside offline HTML are inspectable by design (formative use only, not secure exams).

---

## ADR-004 — Local storage & migration

**Status:** Proposed (working baseline)

**Decision:** Use IndexedDB (database `axiom`, schema version 2, stores `meta`, `assignments`, `attempts`) with a single read-write transaction per save. Legacy `localStorage` key `axiom.local.v1` is migrated automatically on first load and preserved as a pre-migration backup. Guest mode never persists anything. Corrupt/unexpected records fall back to a safe state without deleting prior storage. Export/import validation caps files at 10 MB and 100 exercises.

**Consequences:** Browser storage is not encrypted at rest; shared-device warnings are surfaced in the profile dialog. A read-only/recovery path exists when IndexedDB is unavailable (private browsing) by falling back to localStorage.

---

## ADR-005 — Evidence states & review schedule

**Status:** Draft (heuristic, educator calibration pending)

**Decision:** M0 unassessed → M1 supported → M2 developing → M3 independent (≥3 unassisted valid fresh items across ≥2 families or including a transfer item) → M4 retained (M3 plus ≥2 fresh unassisted valid items at least 24 h after the first qualifying attempt). Review intervals 1, 3, 7, 14 days. Future timestamps are ignored so clock changes cannot fabricate retention.

**Consequences:** These thresholds are heuristics only and must not be presented as calibrated mastery percentages.

---

## ADR-006 — Curriculum coverage & rule count

**Status:** Open — owner decision required

See `docs/DECISIONS.md`. The 11 misconception rules in `src/content/rules.ts` and all curriculum mappings are marked `baseline-seed` / `review: pending`. Per AX-SRS-001 §7.3 and §7.4, draft rules must not enter a public release pack, and the owner must explicitly revise scope rather than ship unreviewed rules as reviewed. The build keeps the 11 baseline rules clearly labelled until a mathematics educator and pedagogy reviewer sign off.

---

## ADR-007 — Licensing & name

**Status:** Open — owner confirmation required

**Assumed baseline:** Code MIT; original educational content CC BY 4.0; third-party content separately licensed and attributed. Repository name `purysho/Axiom` and public branding are unverified and must be cleared by the owner before the first public push. `LICENSE` holds the MIT text only (so GitHub detects MIT); the proposed CC BY 4.0 content note lives in `docs/CONTENT-LICENCE.md`. The repository is now public as `purysho/Axiom`; name/trademark clearance and the content licence itself remain owner confirmations.

---

## ADR-008 — Locale scope

**Status:** Proposed

English first with `en-GB` / `en-US` terminology. Simplified Chinese is not a v1.0 gate.

---

## ADR-009 — Accessible math rendering

**Status:** Proposed

Expressions use semantic HTML with stacked fraction elements, `aria-label` spoken equivalents, and a mathematical symbol keyboard. Automated checks plus manual WCAG 2.2 AA audit are still required.

---

## ADR-010 — Release signing

**Status:** Open

All installers will be unsigned until code-signing/notarisation budget is confirmed. README first-launch notes explain SmartScreen and Gatekeeper behaviour; no signing is claimed.
