# Axiom help — quick start for teachers and students

## Start in 30 seconds

1. Open <https://purysho.github.io/Axiom/> (or the installed desktop app / offline PWA). No account is needed.
2. Pick a topic chip (for example **Add unlike fractions** or **Linear equations**).
3. Type an answer and press **Check answer**. Working lines are optional.
4. If the answer is wrong, read the **Misstep note**. Click a follow-up probe option to help narrow down the cause. Use **Reveal worked steps** (practice mode only) when you are ready.
5. Choose **Guest (no save)** to work without writing anything to the device, or save a local alias so progress survives a refresh.

## Input syntax

| You want to write | Type | Notes |
|---|---|---|
| Fraction | `11/12`, `-3/4` | Exact rational arithmetic |
| Finite decimal | `0.3`, `0.125` | Treated as an exact rational (`3/10`) |
| Power | `2^3` | `-2^2` means `-(2^2) = -4` |
| Multiplication | `3 * 4`, `4(x + 3)` | `×` and `·` are accepted too |
| Linear equation answer | `x = 4` or just `4` | Both accepted for solve-for-x items |
| Linear expression | `7x`, `x + 1`, `3x - 9` | Equivalent forms are accepted; simplest form may be requested |
| Ratio answer | `28` | For `2:4 = 6:?`, enter the missing value |

**Ambiguity is rejected on purpose.** `1/2x` could mean `(1/2)x` or `1/(2x)`; write one of those instead. A syntax message explains what to fix.

## How diagnosis works (and what it does not claim)

- **Candidate** — your answer matches the output of one or more misconception rules, but that alone is not proof. Read the note as a hypothesis.
- **Supported** — a follow-up probe answer discriminated towards that rule.
- **Contradicted** — your probe answer pointed away from the rule; competing hypotheses remain listed.
- **Consistent with prev** — a working line correctly follows from an earlier (already wrong) line. It is not counted as a new mistake.
- **New error** — a line that introduces an independent mistake.

Worked-line analysis checks each line against the one before it, so **alternative valid methods are accepted** (for example `4(x + 3) = 28` → `x + 3 = 7` → `x = 4` or → `4x + 12 = 28` → `4x = 16` → `x = 4`). Multiplying both sides by zero is rejected as a non-equivalent step.

## Visual engines

- **Visual** — fraction strips, number line, area models, hundred-grid, double number line, or the representation that fits the current objective.
- **Balance** — apply the same operation to both sides; the app rejects invalid moves and lets you undo.
- **Plot** — enter two lines to find the exact intersection (point, parallel or coincident).
- **Proof** — reorder justification steps for the current item.
- **Evidence** — your local M0–M4 heuristic state for this objective (pending educator calibration, not a grade).

## Teacher Studio

- **Generate & validate** creates a new seeded activity (1–100 items). The seed makes results reproducible. If your constraints are impossible, you get an explicit error — constraints are never silently relaxed.
- **Freeze revision** locks the current revision; freezing again increments the revision number. Classroom Mode projects the frozen revision.
- **Exports:** standalone offline HTML (works from `file://`), `.axiom.json`, printable worksheet, printable worksheet + separate answer key, CSV of attempts, JSON backup of everything local.
- **Imports:** assignment JSON and response JSON are validated (size, schema, item count). Re-importing the same response file adds only new attempts and reports conflicting ids instead of overwriting them.
- **Annotate attempts:** add a note or mark an attempt valid with provenance (teacher override).

## Privacy and local data

- Guest mode writes **no** records. A local profile stores only an alias (no real names, birthdates or schools) in the browser's IndexedDB; the old `localStorage` copy is kept as a pre-migration backup.
- Browser storage is **not encrypted**. Anyone using the same device profile can read it. On shared devices prefer Guest mode or delete local data after use (**Teacher Studio → Delete local data**).
- Axiom has no server, no accounts, no analytics and no external requests. Offline use: the hosted app installs as a PWA and caches same-origin assets; desktop builds load from disk.
- Offline HTML exports contain the answer key by design. They are formative tools, not secure exams.

## Keyboard and accessibility

- Symbol keypad buttons insert `+ − × ÷ = / ^ ( ) x`.
- All controls are real buttons/inputs with visible focus outlines; expressions carry spoken `aria-label` text.
- The UI respects reduced motion preferences for animations.
- A full manual WCAG 2.2 AA audit is still pending; please report barriers via the repository issues.

## Troubleshooting

| Symptom | What to do |
|---|---|
| "Could not read that math notation" | Check for missing brackets or ambiguous `1/2x`; use the keypad to insert symbols. |
| "Outside supported exact domain" | The kernel handles rational numbers, linear expressions/equations and linear graphs. Other inputs (for example `sin(x)`) return `unknown` rather than guessing. |
| Generate reports an error | Widen the constraints (max denominator, negatives, count) or lower the item count; the message states what could not be satisfied. |
| Local data warning | Storage may be full or blocked (private mode). Export a JSON backup; the app continues in a temporary session. |
| Desktop app shows SmartScreen / Gatekeeper | Builds are unsigned. Windows: **More info → Run anyway**. macOS: right-click the app → **Open**. Linux AppImage: `chmod +x`. |
| Download link returns 404 | No `v0.1.0` Release has been published yet. Use the live web app. |
