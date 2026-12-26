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

README badges use shields.io `for-the-badge` linked to `releases/latest/download/<filename>`. Windows is text-only (shields has no working Windows logo); macOS uses `logo=apple`; Linux AppImage uses `logo=linux` with dark text on `#fcc624`; Debian uses `logo=debian` on `#a80030`.

Download URLs always resolve to the latest **published** GitHub Release. Before the first matching tag is pushed, or if an asset is missing from the latest Release, they return 404. The app does not check release state at runtime — it makes no network calls — so the download panel and README describe this generically.

## Verifying downloads

`SHA256SUMS.txt` on the Release lists the SHA-256 of the five installers. Users compare it with their download before running it:

| Platform | Command |
|---|---|
| Windows (PowerShell) | `Get-FileHash .\Axiom-Windows-x64-Setup.exe -Algorithm SHA256` |
| macOS | `shasum -a 256 Axiom-macOS-arm64.dmg` (or `Axiom-macOS-x64.dmg`) |
| Linux | `sha256sum Axiom-Linux-x64.AppImage` (or `sha256sum -c SHA256SUMS.txt` in a folder holding all six files) |

Maintainers: `node release.mjs --write-sums <dir>` generates the file and `node release.mjs --verify <dir>` re-hashes the files and checks them against it before publishing. The checksum proves the file matches what the Release lists; it does not replace code signing, which is still unsigned (ADR-010).
