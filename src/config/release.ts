/**
 * Single source of truth for the Axiom release / artifact contract.
 * Mirrored by: electron-builder.yml, .github/workflows/desktop-release.yml,
 * README.md badges, the in-app DownloadPanel, and tests/release-contract.test.ts.
 */
export const APP_VERSION = '0.1.0';
export const APP_NAME = 'Axiom';
export const REPO_SLUG = 'purysho/Axiom';
export const REPO_URL = `https://github.com/${REPO_SLUG}`;
export const LIVE_URL = `https://purysho.github.io/Axiom/`;
export const RELEASES_LATEST_URL = `${REPO_URL}/releases/latest/download`;

export type ArtifactDef = {
  id: string;
  platform: 'Windows' | 'macOS' | 'Linux' | 'Debian';
  label: string;
  /** shields.io badge path label (underscores become spaces); Windows is text-only (no logo). */
  badgeLabel: string;
  filename: string;
  badgeColor: string;
  badgeLogo?: 'apple' | 'linux' | 'debian';
  installNote: string;
};

export const ARTIFACTS: ArtifactDef[] = [
  {
    id: 'win-x64',
    platform: 'Windows',
    label: 'Windows x64 installer',
    badgeLabel: 'Windows_x64',
    filename: 'Axiom-Windows-x64-Setup.exe',
    badgeColor: '#0067c0',
    installNote: 'Unsigned: Windows SmartScreen → More info → Run anyway.',
  },
  {
    id: 'mac-arm64',
    platform: 'macOS',
    label: 'macOS (Apple silicon)',
    badgeLabel: 'macOS_arm64',
    filename: 'Axiom-macOS-arm64.dmg',
    badgeColor: '#2f2f2f',
    badgeLogo: 'apple',
    installNote: 'Unsigned: right-click the app → Open the first time.',
  },
  {
    id: 'mac-x64',
    platform: 'macOS',
    label: 'macOS (Intel x64)',
    badgeLabel: 'macOS_x64',
    filename: 'Axiom-macOS-x64.dmg',
    badgeColor: '#2f2f2f',
    badgeLogo: 'apple',
    installNote: 'Unsigned: right-click the app → Open the first time.',
  },
  {
    id: 'linux-appimage',
    platform: 'Linux',
    label: 'Linux AppImage (x64)',
    badgeLabel: 'Linux_AppImage',
    filename: 'Axiom-Linux-x64.AppImage',
    badgeColor: '#fcc624',
    badgeLogo: 'linux',
    installNote: 'Run chmod +x Axiom-Linux-x64.AppImage before launching.',
  },
  {
    id: 'linux-deb',
    platform: 'Debian',
    label: 'Debian / Ubuntu (.deb x64)',
    badgeLabel: 'Debian_x64',
    filename: 'Axiom-Linux-x64.deb',
    badgeColor: '#a80030',
    badgeLogo: 'debian',
    installNote: 'Install with your package manager (e.g. sudo apt install ./Axiom-Linux-x64.deb).',
  },
];

export const CHECKSUMS_FILENAME = 'SHA256SUMS.txt';
export const ALL_RELEASE_FILENAMES: string[] = [
  ...ARTIFACTS.map((a) => a.filename),
  CHECKSUMS_FILENAME,
];

export function releaseDownloadUrl(filename: string): string {
  return `${RELEASES_LATEST_URL}/${filename}`;
}

export function shieldsBadgeUrl(artifact: ArtifactDef): string {
  const color = artifact.badgeColor.replace('#', '');
  const message = `v${APP_VERSION}`;
  const params = ['style=for-the-badge', 'labelColor=173047'];
  if (artifact.badgeLogo) params.push(`logo=${artifact.badgeLogo}`, 'logoColor=white');
  return `https://img.shields.io/badge/${artifact.badgeLabel}-${message}-${color}?${params.join('&')}`;
}
