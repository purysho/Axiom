# Accessibility — status and manual audit checklist

**Status: not audited.** No manual WCAG 2.2 AA audit and no screen-reader session have been carried out on Axiom yet. Do not claim WCAG conformance. This file records what is implemented, what is untested, and the manual script to run before making any accessibility claim.

## What is implemented (by design)

- Semantic HTML with landmarks, headings and native buttons/inputs; visible keyboard focus styles; reduced-motion handling.
- Mathematics rendered with stacked fraction elements and an accessible spoken equivalent via `aria-label` (for example "2 over 3 plus 1 over 4"); e2e tests assert the spoken label.
- A mathematical symbol keyboard and labelled inputs in Student Player.
- Strict Content Security Policy, no external fonts or CDNs, so nothing depends on a third-party network request.
- Status is shown with text labels (for example "candidate", "review pending", "First error"), not colour alone.

These are implementation intentions, not audit results. None of them has been verified with a screen reader or a keyboard-only pass on real devices.

## What automated checks do and do not cover

- `npm run test:e2e` (Playwright, Chromium) is a **functional** suite. It checks flows, headings, download links and the absence of external requests; it is not an accessibility audit and does not run axe or Lighthouse.
- `npm run typecheck` and `npm test` cover logic, not rendered accessibility.
- No automated tool can confirm screen-reader announcements, focus order quality, plain-language clarity or keyboard traps in every flow.

## Manual audit script (WCAG 2.2 AA targeted)

Run after a release candidate build, on the production `dist/` (web) and the desktop app where available. Record every result as Pass / Fail / Blocked with a note and date.

| # | Area | What to do | What good looks like |
|---|---|---|---|
| 1 | Keyboard only | Put the mouse away. Complete one item in Student (choose objective, start, answer, enter working, check, answer the probe, view steps), then in Teacher generate and freeze a revision, and open Classroom and Coverage. | Every control is reachable and operable with Tab / Shift+Tab / Enter / Space / arrow keys; focus is always visible; focus order is logical; no keyboard trap. |
| 2 | Screen reader | With NVDA + Firefox or Chrome (Windows), or VoiceOver + Safari (macOS), repeat one Student flow and one Teacher flow. | Page title and headings make sense; landmarks and form labels are announced; stacked fractions are readable through their spoken label; feedback changes (verdict, diagnosis, first error) are announced; probe options are understandable out of visual context. |
| 3 | Zoom and reflow | Zoom to 200% and then 400% at a 1280px-wide window; also test at 320 CSS px width. | No loss of content or function; content reflows without two-dimensional scrolling (except data tables); no clipped dialogs or buttons. |
| 4 | Contrast | Check text and status labels against the palette (navy `#173047`, cream `#F7F5EF`, teal `#187D78`, amber `#E9B44C`, amber-soft `#FBF1D9`, danger `#A63A3A`, muted `#4A5F72`). | 4.5:1 for body text, 3:1 for large text and UI boundaries; amber text only on dark ink or amber-ink on amber-soft — never white on amber. |
| 5 | Motion and timing | Enable reduced motion at OS level; look for animation, auto-advance or time limits. | Motion is reduced or removed; no session or exercise time limit; no flashing content. |
| 6 | Touch and pointer | Use a tablet or touch laptop: start an item, pick a probe option, scroll the math keyboard. | Interactive targets are at least 24×24 CSS px with spacing; nothing requires hovering or a precise double-click. |
| 7 | Forms and errors | Submit an empty or ambiguous answer such as `1/2x`; try an infeasible Teacher constraint. | Errors are described in text with guidance, linked to the input, and not signalled by colour alone. |
| 8 | Exports | Print a worksheet; open a standalone offline HTML export and an SVG/PNG item card in another viewer; check text contrast in print. | Print remains legible in black and white; exported HTML is keyboard-operable; item cards keep readable text alternatives. |
| 9 | Classroom Mode | Project or view at 1280×800 from the back of a room; operate reveal controls by keyboard. | Large readable problem text; controls reachable and labelled; no information conveyed only by position or colour. |
| 10 | Desktop shell | With a screen reader and keyboard, launch the installed app, reach the same views and confirm external links do not navigate the app window. | Same results as web; focus enters the app content; no inaccessible native menu or dialog. |

## Recording results

Copy this table into an issue or a new `docs/accessibility-audit-<date>.md` and fill it in. Do not mark the row below as done until a human has run it.

| # | Area | Result | Tester / date | Notes / issue link |
|---|---|---|---|---|
| 1 | Keyboard only | Not run | — | — |
| 2 | Screen reader | Not run | — | — |
| 3 | Zoom and reflow | Not run | — | — |
| 4 | Contrast | Not run | — | — |
| 5 | Motion and timing | Not run | — | — |
| 6 | Touch and pointer | Not run | — | — |
| 7 | Forms and errors | Not run | — | — |
| 8 | Exports | Not run | — | — |
| 9 | Classroom Mode | Not run | — | — |
| 10 | Desktop shell | Not run | — | — |

## Known limitations to verify first

- Spoken labels exist for fractions, but no real screen reader has tested the full Student flow or live feedback announcements.
- Print output and standalone offline HTML exports have not been checked with a screen reader or in black-and-white print.
- Contrast ratios have not been measured on every badge, disabled state, chart label or Classroom Mode colour.
- No accessibility statement or conformance claim should be published until at least rows 1–5 above pass and any failures are recorded.
- Report an accessibility problem with the **Bug report** issue template, starting the title with `Accessibility:`.
