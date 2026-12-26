## What changed

<!-- A short description, and the issue it closes if any. -->

## Why

<!-- The problem this solves. -->

## Checks run

- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] `npm run validate:content` (if content changed)
- [ ] `npm run check:release` (if release names, badges or download copy changed)
- [ ] `npm run review:pack` (if anything in `src/content/rules.ts` or `src/content/objectives.ts` changed)
- [ ] `npm run test:e2e` (if UI changed; otherwise say so — CI runs it)
- [ ] `npm run capture:brand` (only if the screenshots or brand template changed — never hand-edit captures)

## Not checked

<!-- State honestly what you could not run or verify (for example native installers, screen readers, real devices). -->

## Guardrails

- [ ] No external services, CDNs, remote fonts, analytics or telemetry were added.
- [ ] No unreviewed rule, hint or evidence state is described as reviewed, verified or calibrated.
- [ ] No student data, secrets or workspace-only files are included.
