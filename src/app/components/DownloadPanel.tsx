import React from 'react';
import {
  ALL_RELEASE_FILENAMES,
  APP_VERSION,
  ARTIFACTS,
  CHECKSUMS_FILENAME,
  LIVE_URL,
  releaseDownloadUrl,
} from '../../config/release';

/**
 * In-app Download panel. Uses the exact same artifact contract as
 * electron-builder.yml, desktop-release.yml, README badges and the release test.
 */
export const DownloadPanel: React.FC = () => (
  <section className="panel stack" aria-label="Download Axiom desktop app">
    <div className="row-between">
      <div>
        <h2 className="panel-title">Axiom desktop downloads (v{APP_VERSION})</h2>
        <p className="small muted" style={{ margin: 0 }}>
          Electron build (provisional target) · also runs offline in any modern browser at{' '}
          <a href={LIVE_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--teal-dark)', fontWeight: 600 }}>
            purysho.github.io/Axiom
          </a>
        </p>
      </div>
      <span className="badge badge-amber">Pre-release · links go live on tag v{APP_VERSION}</span>
    </div>

    <div className="row">
      {ARTIFACTS.map((artifact) => (
        <a
          key={artifact.id}
          href={releaseDownloadUrl(artifact.filename)}
          target="_blank"
          rel="noopener noreferrer"
          className="dl-pill"
          style={{
            background: artifact.badgeColor,
            color: artifact.badgeColor === '#fcc624' ? '#173047' : '#FFFFFF',
          }}
          title={artifact.installNote}
        >
          {artifact.label}
        </a>
      ))}
      <a
        href={releaseDownloadUrl(CHECKSUMS_FILENAME)}
        target="_blank"
        rel="noopener noreferrer"
        className="dl-pill"
        style={{ background: '#173047', color: '#FFFFFF' }}
      >
        SHA256SUMS.txt
      </a>
    </div>

    <div className="feedback small">
      <strong>Before tagging:</strong> every download URL above and in the README returns 404 by design until a matching{' '}
      <code>v{APP_VERSION}</code> tag publishes the Release (contract verified against{' '}
      {ALL_RELEASE_FILENAMES.length} release files). Installers are unsigned: Windows shows SmartScreen (“More info → Run anyway”);
      macOS needs right-click → Open; Linux AppImage needs <code>chmod +x</code>. No signature is claimed.
    </div>
  </section>
);
