import { expect, test } from '@playwright/test';

const SMALL_LABEL_SELECTORS = [
  '.lesson-card__eyebrow',
  '.lesson-card__label',
  '.study-lesson-list__title',
  '.chat-ai-label',
];

function parsePx(size: string): number {
  if (size.endsWith('px')) return Number.parseFloat(size);
  if (size.endsWith('rem')) {
    const root = 16;
    return Number.parseFloat(size) * root;
  }
  return Number.parseFloat(size);
}

async function assertTypographyOnPage(page: import('@playwright/test').Page) {
  const violations = await page.evaluate((smallSelectors) => {
    const rootSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const minDefault = 16;
    const minSmallLabel = 14;
    const minBadge = 13;

    function minFor(el: Element): number {
      for (const sel of smallSelectors) {
        if (el.matches(sel) || el.closest(sel)) {
          if (sel === '.chat-ai-label') return minBadge;
          return minSmallLabel;
        }
      }
      return minDefault;
    }

    const bad: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node.textContent?.trim();
      if (!text) continue;
      const el = node.parentElement;
      if (!el) continue;
      if (el.closest('[role="tooltip"]') || el.closest('.soma-feedback-root')) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      let size = style.fontSize;
      if (size.endsWith('rem')) {
        const n = Number.parseFloat(size) * rootSize;
        size = `${n}px`;
      }
      const px = Number.parseFloat(size);
      const min = minFor(el);
      if (px + 0.5 < min) {
        bad.push(`${el.tagName}.${el.className}: ${px}px (min ${min}) "${text.slice(0, 40)}"`);
      }
    }
    return bad;
  }, SMALL_LABEL_SELECTORS);

  expect(violations).toEqual([]);
}

test.describe('phase A typography', () => {
  test('font sizes on lesson, about, and lesson list', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/5');
    await assertTypographyOnPage(page);

    await page.goto('/about');
    await assertTypographyOnPage(page);

    await page.goto('/lesson/5');
    await page.getByTestId('lesson-list-toggle').click();
    await assertTypographyOnPage(page);
  });

  test('no horizontal scroll at 320px on lesson page', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/lesson/5');
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
  });
});
