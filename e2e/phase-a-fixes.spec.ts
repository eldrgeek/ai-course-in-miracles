import { expect, test } from '@playwright/test';

function lum(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function parse(c: string): number[] {
  const m = c.match(/[\d.]+/g)!.map(Number);
  return m.slice(0, 3);
}
function ratio(a: string, b: string): number {
  const la = lum(parse(a));
  const lb = lum(parse(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// Regression, 2026-09-30: the Google button drew dark text on a dark fill (unreadable), and shrank to
// its content width; a signed-in name wrapped onto a third header row at 320px.
for (const scheme of ['light', 'dark'] as const) {
  test(`sign-in Google button is readable and full width (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 812 });
      await page.goto('/sign-in');
      const btn = page.getByTestId('sign-in-google');
      await expect(btn).toHaveText('Continue with Google');
      const info = await btn.evaluate((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const parent = el.closest('.sign-in-form, main, section, div')!.parentElement!.getBoundingClientRect();
        return { color: s.color, bg: s.backgroundColor, w: r.width, pw: parent.width };
      });
      expect(ratio(info.color, info.bg), `contrast at ${width} ${scheme}`).toBeGreaterThanOrEqual(4.5);
      expect(info.w, `width at ${width}`).toBeGreaterThan(Math.min(240, info.pw * 0.6));
    }
  });
}

test('signed-in header stays on two rows on phones', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __ACIM_E2E_AUTH__: unknown }).__ACIM_E2E_AUTH__ = {
      email: 'learner@example.com',
      name: 'Alexandria Montgomery-Smith',
    };
  });
  for (const [width, height] of [[375, 812], [320, 640]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/lesson/5');
    await expect(page.getByTestId('study-header-position')).toBeVisible();
    const h = await page.locator('.study-top').evaluate((el) => el.getBoundingClientRect().height);
    expect(h, `header height at ${width}`).toBeLessThan(130);
    // The account lives in the Lessons drawer on phones, not in the header.
    await expect(page.locator('.study-top [data-testid="account-menu-trigger"]')).toHaveCount(0);
    await page.getByTestId('lesson-list-toggle').click();
    await expect(page.locator('.study-lesson-list__account')).toBeVisible();
    await page.keyboard.press('Escape');
  }
});
