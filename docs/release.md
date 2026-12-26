# Release contract (Axiom 0.1.0)

One contract across five places: `electron-builder.yml`, `.github/workflows/desktop-release.yml`, the in-app Download panel (`src/config/release.ts`), `README.md`, and `tests/release-contract.test.ts`.

## Artifacts

| Platform | Arch | Filename |
|---|---|---|
| Windows | x64 | `Axiom-Windows-x64-Setup.exe` |
| macOS | arm64 | `Axiom-macOS-arm64.dmg` |
| macOS | x64 | `Axiom-macOS-x64.dmg` |
| Linux (AppImage) | x64 | `Axiom-Linux-x64.AppImage` |
| Debian | x64 | `Axiom-Linux-x64.deb` |
| Integrity | — | `SHA256SUMS.txt` |

## Trigger and publish policy

- `workflow_dispatch` → builds candidates and uploads workflow artifacts only. It never creates a Release.
- Push tag `v*` → runs the same build, verifies tag == `package.json` version (currently `0.1.0`), generates and verifies `SHA256SUMS.txt`, refuses to overwrite an existing Release, and only then runs "Publish Release (tags only)" via `gh release create`.
- A bad release must be deleted, the version bumped, and a new tag pushed. Never overwrite a published tag or Release.

## Signing

Installers are **unsigned** until a signing budget exists (ADR-010). First launch on Windows shows SmartScreen ("More info → Run anyway") and macOS requires right-click → Open (Gatekeeper). Linux AppImage needs `chmod +x`.

## Service-worker cache

The Vite plugin in `vite.config.ts` embeds `axiom-<APP_VERSION>-<content-hash>` in the generated `dist/sw.js`. The cache name changes automatically whenever shipped assets or the version change, so users are never stuck on an old build. If the cache strategy changes, bump `APP_VERSION` in `src/config/release.ts` and `package.json`.

## Download badges

README badges use shields.io `for-the-badge` linked to `releases/latest/download/<filename>`. Windows is text-only (shields has no working Windows logo); macOS uses `logo=apple`; Linux AppImage uses `logo=linux` with dark text on `#fcc624`; Debian uses `logo=debian` on `#a80030`. Until the first matching tag is pushed, every download URL returns 404 by design.
