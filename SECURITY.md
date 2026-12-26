# Security policy

## Supported versions

Axiom is a pre-1.0 technical preview. Security fixes are made on `main` only.

| Version | Supported |
|---|---|
| 0.1.x (technical preview) | Yes (best effort) |
| Earlier / unreleased snapshots | No |

## Reporting a vulnerability

Please **do not** open a public issue for security problems. Use GitHub's private vulnerability reporting on the repository (**Security → Advisories → Report a vulnerability**) or contact the maintainer listed on the repository profile. Include the version, platform, reproduction steps and impact. You should receive an acknowledgement within 7 days.

## Security model

Axiom is designed to need as little trust as possible:

- **No backend.** There is no Axiom server, account system, analytics or paid API. The hosted app is a static bundle; the desktop app loads the same static bundle from disk.
- **No external requests at runtime.** CSP is `default-src 'self'` with `img-src 'self' data: blob:`, `style-src 'self' 'unsafe-inline'`, `script-src 'self'`, `connect-src 'self'`, `worker-src 'self'`, `manifest-src 'self'`. The service worker only handles same-origin GET requests.
- **Imported files are data, never code.** Content packs must reference registered pure transform IDs; imported JSON is validated and size-capped (assignment/response import 10 MB, 100 exercises; worker payload 512 KB; generation count 1–100). Standalone HTML exports escape the embedded JSON against script-terminator injection.
- **Storage is local and unencrypted.** Records live in IndexedDB (`axiom`, version 2) with the legacy `localStorage` key kept as a migration backup. Anyone with access to the browser profile or device can read them. Guest mode writes nothing. Delete local data from Teacher Studio to clear both.
- **Desktop shell (Electron, provisional).** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, `webviewTag: false`, all permission requests denied, no navigation away from the bundled files, external `https:` links open in the system browser, and the preload exposes only a frozen `{ isDesktop, platform }` flag. No IPC surface is exposed to the renderer. Only the five desktop artifacts come from the native CI runners.
- **Installers are unsigned** until a signing budget exists (ADR-010). Verify downloads against `SHA256SUMS.txt` from the Release page, and check the tag matches `package.json` version.

## Out of scope

- Reading data from an unlocked, shared browser profile or device.
- Inspectable answers inside offline HTML exports (formative use only — Axiom is not a secure examination tool).
- Reports that require a modified local copy of the app or a compromised operating system.
- Denial of service from extremely large user-supplied numbers beyond documented input limits (the parser bounds input length, AST nodes, nesting and digit counts, and rejects out-of-range intermediates).
