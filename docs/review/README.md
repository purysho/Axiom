# Baseline content review and sign-off

Axiom ships 11 misconception rules as **baseline seed content, review pending** (`status: "baseline-seed"`, `review: { math: "pending", pedagogy: "pending" }`). This folder holds the pack that two independent reviewers use to review them, and this file explains what approval changes in the repository.

| File | What it is |
|---|---|
| [`baseline-review-pack.html`](baseline-review-pack.html) | Printable, self-contained review pack generated from `src/content/rules.ts` and `src/content/objectives.ts`. Open it in any browser and print to PDF or paper. |
| `README.md` | This process note. |

## Who reviews what

- **Mathematics educator (independent):** is the claimed misconception real and recognisable? Is the error transform right? Does the probe's supporting option match the misconception, and is the ruling-out option mathematically correct?
- **Pedagogy reviewer (independent):** is the student-facing wording age-appropriate and non-judgemental? Is the probe fair? Is the intervention usable in class?
- **Project owner:** records the target rule count (11 / 25 / 50 / 100 — see [`docs/DECISIONS.md`](../DECISIONS.md) §2) and the scope decision for any rule that is not approved.

Axiom's own documentation and tests are not a review. Nothing in the pack or app may say "reviewed" or "verified" until both reviewers have signed the same rule.

## Current state (honest snapshot)

- 11 of 11 rules: mathematics review **pending**, pedagogy review **pending**.
- 5 rules have **no coded guard**: `AX-MIS-PCT-001`, `AX-MIS-RAT-001`, `AX-MIS-ALG-001`, `AX-MIS-ALG-003` and `AX-MIS-GRA-001`. A public reviewed pack requires concrete, non-empty guards, so each needs a guard or an explicit decision to leave it out of the public pack.
- The public content-pack validator rejects any rule that is not `status: "reviewed"` with both approvals and non-empty guards. The built-in pack is validated as a non-public preview pack (`allowDraft`), which is why the app labels every rule review-pending.

## How to record a sign-off in the repo

1. Reviewers complete the sign-off sheet in the pack (Approve / Revise / Reject per rule) and sign and date it. Keep signed copies in the project owner's private records — do **not** commit personal signatures, contact details or reviewer-private notes to a public repository.
2. Once both reviewers approve a rule, update that rule in `src/content/rules.ts`:
   - `status: 'reviewed'`
   - `review: { math: 'approved', pedagogy: 'approved' }`
   - confirm the concrete `guards` list (required for public packs).
3. Record the public record of the review in [`docs/DECISIONS.md`](../DECISIONS.md) (roles or initials, date, rules approved — not private contact details) and add a `CHANGELOG.md` entry.
4. Run `npm run review:pack` (regenerates the pack from the content), `npm run validate:content`, `npm test` and `npm run typecheck`.
5. Only when every rule in a public pack is approved may the pack metadata stop saying "review pending". Partial approval should be expressed as a separate, explicitly reviewed pack, not by relabelling unreviewed rules. While the built-in rules remain baseline seeds, the app keeps its review-pending labels.

## Regenerating the pack

```bash
npm run review:pack
```

The pack is deterministic for the same content: a content fingerprint is embedded in the HTML (`data-fingerprint`), and `tests/review-pack.test.ts` fails if the committed pack is out of date with `src/content`. Do not hand-edit the HTML.

## Scope and privacy

The pack is a review document for adults, not student-facing material and not a curriculum resource. Curriculum references (England KS2–KS3 / US CCSS) are discovery mappings, not endorsements by any examination board or standards body. Original educational content is offered under CC BY 4.0 as a proposed baseline — see [`docs/CONTENT-LICENCE.md`](../CONTENT-LICENCE.md).
