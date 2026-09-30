import { expect, test } from '@playwright/test';

function parseRgb(color: string): [number, number, number] {
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) throw new Error(`Unparsed color: ${color}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const srgb = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(parseRgb(foreground));
  const l2 = relativeLuminance(parseRgb(background));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

async function effectiveBackground(page: import('@playwright/test').Page, selector: string): Promise<string> {
  return page.evaluate((sel) => {
    let el = document.querySelector(sel);
    if (!el) throw new Error(`Missing ${sel}`);
    while (el) {
      const bg = getComputedStyle(el).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg;
      el = el.parentElement;
    }
    return getComputedStyle(document.documentElement).backgroundColor;
  }, selector);
}

async function assertContrast(
  page: import('@playwright/test').Page,
  selector: string,
  minRatio: number,
) {
  const fg = await page.locator(selector).evaluate((el) => getComputedStyle(el).color);
  const bg = await effectiveBackground(page, selector);
  const ratio = contrastRatio(fg, bg);
  expect(ratio).toBeGreaterThanOrEqual(minRatio);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`lesson card contrast (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/lesson/1');

    await assertContrast(page, '.lesson-card__title', 3);
    await assertContrast(page, '[data-testid="lesson-idea"]', 4.5);
    await assertContrast(page, '[data-testid="lesson-practice-steps"] li:first-child', 4.5);
    await assertContrast(page, '[data-testid="voice-classic"]', 4.5);
    await assertContrast(page, '[data-testid="read-original-link"]', 4.5);
  });
}
