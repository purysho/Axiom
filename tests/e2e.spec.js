import { test, expect } from '@playwright/test';

const RELEASES = 'https://github.com/purysho/Axiom/releases/latest/download';

/** Release artifact contract — must match src/config/release.ts, electron-builder.yml, README and desktop-release.yml. */
const DOWNLOAD_FILES = [
  'Axiom-Windows-x64-Setup.exe',
  'Axiom-macOS-arm64.dmg',
  'Axiom-macOS-x64.dmg',
  'Axiom-Linux-x64.AppImage',
  'Axiom-Linux-x64.deb',
  'SHA256SUMS.txt',
];

async function chooseObjective(page, label) {
  const tab = page.getByRole('tab', { name: label, exact: true });
  await tab.click();
  await expect(tab).toHaveAttribute('aria-selected', 'true');
}

const feedback = (page) => page.locator('.feedback[role="status"]');

test.describe('Axiom production build (dist/)', () => {
  test('loads with the exact Axiom heading and makes no external requests', async ({ page }) => {
    const requested = [];
    const consoleErrors = [];
    const pageErrors = [];
    page.on('request', (req) => requested.push(req.url()));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    await page.goto('/');

    // Heading collision check: exactly one element is the "Axiom" heading.
    await expect(page.getByRole('heading', { name: 'Axiom', exact: true })).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Axiom');
    await expect(page.getByRole('button', { name: 'Student Player', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Teacher Studio', exact: true })).toBeVisible();
    await expect(page.locator('.footer')).toContainText('Baseline rules pending educator review');

    // First paint of the default seeded activity (seed "axiom-demo", item 1).
    // Fractions render stacked, so assert the accessible spoken expression label.
    await expect(page.locator('.problem-stage .problem-expr')).toHaveAttribute(
      'aria-label',
      '2 over 3 plus 1 over 4',
    );
    await expect(page.locator('.problem-stage')).toContainText('Seed: axiom-demo');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(requested.length).toBeGreaterThan(0);
    for (const url of requested) {
      expect(url.startsWith('http://127.0.0.1:4173'), `unexpected external request: ${url}`).toBe(true);
    }
  });

  test('UC03: a wrong answer is only a candidate diagnosis until the probe supports it', async ({ page }) => {
    await page.goto('/');
    await chooseObjective(page, 'Add unlike fractions');
    await expect(page.locator('.problem-stage .problem-expr')).toHaveAttribute(
      'aria-label',
      '2 over 3 plus 1 over 4',
    );

    await page.locator('#ans-input').fill('3/7');
    await page.getByRole('button', { name: 'Check answer', exact: true }).click();

    const fb = feedback(page);
    await expect(fb).toContainText('Diagnosis: candidate');
    await expect(fb).not.toContainText('Diagnosis: supported');
    await expect(fb).toContainText('Misstep note:');
    await expect(fb).toContainText('Seed rule · review pending');

    // Discriminating follow-up probe — choosing "add tops and bottoms" supports the rule.
    await page.getByRole('button', { name: /add tops and bottoms/i }).click();
    await expect(fb).toContainText('Diagnosis: supported');
    await expect(fb.locator('.badge', { hasText: 'supported' }).first()).toBeVisible();
  });

  test('UC04: flags the first error, marks consistent follow-on lines, and accepts an alternative valid method', async ({ page }) => {
    await page.goto('/');
    await chooseObjective(page, 'Linear equations');
    await expect(page.locator('.problem-stage .problem-expr')).toHaveAttribute(
      'aria-label',
      '4 times open bracket x plus 3 close bracket equals 28',
    );

    await page.locator('#ans-input').fill('x = 6');
    await page.locator('#working-input').fill('4x + 3 = 28\n4x = 25');
    await page.getByRole('button', { name: 'Check answer', exact: true }).click();

    const fb = feedback(page);
    await expect(fb).toContainText('Working line check');
    await expect(fb.locator('.badge', { hasText: 'First error' })).toHaveCount(1);
    await expect(fb.locator('.badge', { hasText: 'Consistent with prev' })).toHaveCount(1);
    // No baseline rule matches x = 6 for this item, so the honest diagnosis is
    // "unknown" with general guidance — never a forced misconception label.
    await expect(fb).toContainText('Diagnosis: unknown');
    await expect(fb).toContainText('Misstep note:');

    // Alternative valid reasoning path: divide first, then subtract.
    await page.locator('#ans-input').fill('x = 4');
    await page.locator('#working-input').fill('x + 3 = 7\nx = 4');
    await page.getByRole('button', { name: 'Check answer', exact: true }).click();
    await expect(fb).toContainText('Verified correct');
    await expect(fb.locator('.badge', { hasText: /^Valid$/ })).toHaveCount(2);
  });

  test('Teacher Studio exposes the download panel with the exact six release URLs', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Teacher Studio', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Teacher Studio', exact: true })).toBeVisible();

    const panel = page.locator('section[aria-label="Download Axiom desktop app"]');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('Technical preview · published from GitHub Releases');
    await expect(panel).toContainText('opens the latest published GitHub Release');
    await expect(panel).toContainText('If a link returns 404');

    const pills = panel.locator('a.dl-pill');
    await expect(pills).toHaveCount(DOWNLOAD_FILES.length);
    const hrefs = await pills.evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    for (const file of DOWNLOAD_FILES) {
      expect(hrefs, `missing download link for ${file}`).toContain(`${RELEASES}/${file}`);
    }
  });

  test('Teacher Studio generates, freezes and increments revisions', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Teacher Studio', exact: true }).click();

    const badge = page.locator('section[aria-label="Assignment generator"] .badge').first();
    await expect(badge).toHaveText('Draft');

    await page.getByRole('button', { name: 'Freeze revision', exact: true }).click();
    await expect(badge).toHaveText('Frozen r1');

    await page.locator('#t-seed').fill('playwright-seed');
    await page.getByRole('button', { name: 'Freeze revision', exact: true }).click();
    await expect(badge).toHaveText('Frozen r2');
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});
