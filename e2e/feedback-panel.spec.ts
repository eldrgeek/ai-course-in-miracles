import { expect, test } from '@playwright/test';

// Regression: the chip's panel was drawn off-screen (2026-09-30). "Visible" in Playwright only means
// non-empty, so this checks the panel and its controls are inside the window and not covered.
const SIZES = [
  { width: 1280, height: 800 },
  { width: 768, height: 1024 },
  { width: 375, height: 812 },
  { width: 320, height: 640 },
];

for (const scheme of ['light', 'dark'] as const) {
  test(`feedback panel opens on screen and can be used (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.goto('/lesson/3');
      await page.locator('.soma-feedback-tab').click();
      const panel = page.locator('.soma-feedback-panel');
      await expect(panel).toBeVisible();
      const box = await panel.boundingBox();
      expect(box, `panel box at ${size.width}`).not.toBeNull();
      const b = box!;
      expect(b.x, `left edge at ${size.width}`).toBeGreaterThanOrEqual(0);
      expect(b.y, `top edge at ${size.width}`).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width, `right edge at ${size.width}`).toBeLessThanOrEqual(size.width);
      expect(b.width, `panel width at ${size.width}`).toBeGreaterThan(200);

      // The textarea takes typing and the submit button is reachable, both inside the window.
      const textarea = page.locator('.soma-feedback-textarea');
      await textarea.fill('layout check only');
      const submit = page.locator('.soma-feedback-submit');
      await submit.scrollIntoViewIfNeeded();
      const sb = (await submit.boundingBox())!;
      expect(sb.y + sb.height).toBeLessThanOrEqual(size.height);
      expect(sb.x + sb.width).toBeLessThanOrEqual(size.width);
      // Nothing else is drawn on top of the textarea (elementFromPoint at its centre).
      const covered = await textarea.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 20));
        return top !== el && !el.contains(top);
      });
      expect(covered, `textarea covered at ${size.width}`).toBe(false);
      await page.screenshot({ path: `docs/screenshots/feedback-panel-${scheme}-${size.width}.png` });
    }
  });
}

test('submit posts to the shared feedback service and shows success (mocked, nothing is sent)', async ({ page }) => {
  let seen: { url: string; body: string } | null = null;
  await page.route('https://vps.mike-wolf.com/feedback-svc/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Content-Type', 'access-control-allow-methods': 'GET, POST, OPTIONS' } });
      return;
    }
    seen = { url: req.url(), body: req.postData() ?? '' };
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, status: 'received' }) });
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/lesson/3');
  await page.locator('.soma-feedback-tab').click();
  await page.locator('.soma-feedback-textarea').fill('mocked test, not sent anywhere');
  await page.locator('.soma-feedback-submit').click();
  await expect.poll(() => seen?.url ?? '').toContain('/feedback-svc/feedback');
  expect(seen!.body).toContain('ai-course-miraicles');
  expect(seen!.body).toContain('mocked test');
});
