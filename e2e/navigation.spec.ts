import { expect, test, type Page } from '@playwright/test';

type Box = { x: number; y: number; width: number; height: number };

function boxFullyInside(inner: Box, outer: Box, slack = 2): boolean {
  return (
    inner.x >= outer.x - slack &&
    inner.y >= outer.y - slack &&
    inner.x + inner.width <= outer.x + outer.width + slack &&
    inner.y + inner.height <= outer.y + outer.height + slack
  );
}

function boxesIntersect(a: Box, b: Box): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}

async function expectDesktopLessonListContained(page: Page) {
  const panel = page.locator('#study-lesson-list');
  await expect(panel).toBeVisible();
  const panelBox = await panel.boundingBox();
  expect(panelBox).not.toBeNull();
  const panelRect = panelBox as Box;

  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  expect(panelRect.x).toBeGreaterThanOrEqual(-1);
  expect(panelRect.y).toBeGreaterThanOrEqual(-1);
  expect(panelRect.x + panelRect.width).toBeLessThanOrEqual((viewport as { width: number }).width + 1);
  expect(panelRect.y + panelRect.height).toBeLessThanOrEqual((viewport as { height: number }).height + 1);

  const links = panel.locator('.study-lesson-list__link');
  const count = await links.count();
  let fullyVisibleCount = 0;
  for (let i = 0; i < count; i++) {
    const link = links.nth(i);
    if (!(await link.isVisible())) continue;
    const box = await link.boundingBox();
    if (!box) continue;
    const fullyVisible = await link.evaluate((el) => {
      const panelEl = el.closest('#study-lesson-list');
      if (!panelEl) return false;
      const linkRect = el.getBoundingClientRect();
      const panelBox = panelEl.getBoundingClientRect();
      return (
        linkRect.top >= panelBox.top &&
        linkRect.bottom <= panelBox.bottom &&
        linkRect.left >= panelBox.left &&
        linkRect.right <= panelBox.right
      );
    });
    if (!fullyVisible) continue;
    fullyVisibleCount += 1;
    expect(boxFullyInside(box, panelRect)).toBe(true);
  }
  expect(fullyVisibleCount).toBeGreaterThan(0);

  const composer = page.getByTestId('study-composer');
  const composerBox = await composer.boundingBox();
  expect(composerBox).not.toBeNull();
  const cx = (composerBox as Box).x + (composerBox as Box).width / 2;
  const cy = (composerBox as Box).y + (composerBox as Box).height / 2;
  const topElement = await page.evaluate(
    ({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return el?.closest('.study-lesson-list__link') ? 'lesson-link' : el?.tagName ?? '';
    },
    { x: cx, y: cy },
  );
  expect(topElement).not.toBe('lesson-link');
}

async function expectPhoneHeaderClear(page: Page) {
  const app = page.getByTestId('study-header-home');
  const notTruncated = await app.evaluate(
    (el) => el.scrollWidth <= el.clientWidth + 1,
  );
  expect(notTruncated).toBe(true);

  const selectors = [
    '[data-testid="study-header-home"]',
    '.soma-feedback-tab',
    '[data-testid="lesson-list-toggle"]',
    '[data-testid="study-header-position"]',
    '[data-testid="study-header-prev"]',
    '[data-testid="study-header-next"]',
  ];
  const boxes: Box[] = [];
  for (const sel of selectors) {
    const loc = page.locator(sel).first();
    if (!(await loc.isVisible())) continue;
    const box = await loc.boundingBox();
    if (!box || box.width === 0 || box.height === 0) continue;
    boxes.push(box);
  }
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      expect(boxesIntersect(boxes[i], boxes[j])).toBe(false);
    }
  }
}

async function expectCollapsedShowButtonVisible(page: Page) {
  const btn = page.getByRole('button', { name: 'Show the lesson' });
  await expect(btn).toBeVisible();
  const btnBox = await btn.boundingBox();
  expect(btnBox).not.toBeNull();
  const paneBox = await page.locator('.study-card-pane').boundingBox();
  expect(paneBox).not.toBeNull();
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  const vp: Box = {
    x: 0,
    y: 0,
    width: viewport!.width,
    height: viewport!.height,
  };
  expect(boxFullyInside(btnBox as Box, paneBox as Box)).toBe(true);
  expect(boxFullyInside(btnBox as Box, vp)).toBe(true);
}

test.describe('study navigation', () => {
  test('lesson list, home resume, about, 404, and header nav', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/1');

    await page.getByTestId('lesson-list-toggle').click();
    await expect(page.locator('#study-lesson-list')).toBeVisible();
    await page.locator('#study-lesson-list a[href="/lesson/37"]').click();
    await expect(page).toHaveURL('/lesson/37');
    await expect(page.getByTestId('study-header-position')).toHaveText('Lesson 37 of 50');

    await page.getByTestId('lesson-list-toggle').click();
    await expect(page.locator('#study-lesson-list')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#study-lesson-list')).toBeHidden();
    await expect(page.getByTestId('lesson-list-toggle')).toBeFocused();

    await page.evaluate(() => localStorage.setItem('acim-last-lesson', '37'));
    await page.goto('/study');
    await expect(page.getByTestId('study-header-position')).toHaveText('Lesson 37 of 50');

    await page.goto('/about');
    await expect(page.getByTestId('about-page')).toBeVisible();
    await expect(page.getByTestId('about-canonical-link')).toHaveAttribute(
      'href',
      'https://lessons.acim.org',
    );

    await page.goto('/no-such-route');
    await expect(page.getByTestId('not-found-page')).toBeVisible();
    await expect(page.getByTestId('not-found-lessons-link')).toBeVisible();
  });

  test('desktop lesson list stays inside panel', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/5');
    await page.getByTestId('lesson-list-toggle').click();
    await expectDesktopLessonListContained(page);
  });

  test('phone header layout at 375 and 320', async ({ page }) => {
    for (const width of [375, 320]) {
      await page.setViewportSize({ width, height: width === 320 ? 640 : 812 });
      await page.goto('/lesson/5');
      await expect(page.locator('.soma-feedback-tab')).toBeVisible();
      await expectPhoneHeaderClear(page);
    }
  });

  test('phone collapsed card shows disclosure button', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lesson/37');
    await page.evaluate(() => sessionStorage.setItem('acim-lesson-card-expanded', '0'));
    await page.reload();
    await expect(page.getByTestId('lesson-disclosure')).toHaveAttribute('aria-expanded', 'false');
    await expectCollapsedShowButtonVisible(page);
  });

  test('phone collapsed card shows disclosure button on short phones and long lessons', async ({ page }) => {
    for (const [width, height] of [[320, 640], [360, 640], [375, 667]] as const) {
      for (const lesson of [5, 12, 37, 44]) {
        await page.setViewportSize({ width, height });
        await page.goto(`/lesson/${lesson}`);
        await page.evaluate(() => sessionStorage.setItem('acim-lesson-card-expanded', '0'));
        await page.reload();
        await expect(page.getByTestId('lesson-disclosure')).toHaveAttribute('aria-expanded', 'false');
        await expectCollapsedShowButtonVisible(page);
      }
    }
  });

  test('phone header next with collapsed card', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lesson/37');
    await page.evaluate(() => sessionStorage.setItem('acim-lesson-card-expanded', '0'));
    await page.reload();
    await expect(page.getByTestId('lesson-disclosure')).toHaveAttribute('aria-expanded', 'false');

    await page.getByTestId('study-header-next').click();
    await expect(page).toHaveURL('/lesson/38');
    await expect(page.getByTestId('study-header-position')).toHaveText('Lesson 38 of 50');
  });

  test('navigation screenshots', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/lesson/5');
    await page.getByTestId('lesson-list-toggle').click();
    await page.screenshot({
      path: 'docs/screenshots/nav-desktop-list-open.png',
      fullPage: false,
    });
    await page.keyboard.press('Escape');

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lesson/5');
    await page.getByTestId('lesson-list-toggle').click();
    await page.screenshot({
      path: 'docs/screenshots/nav-phone-drawer-open.png',
      fullPage: false,
    });
    await page.keyboard.press('Escape');

    await page.evaluate(() => sessionStorage.setItem('acim-lesson-card-expanded', '0'));
    await page.reload();
    await page.screenshot({
      path: 'docs/screenshots/nav-phone-header-collapsed.png',
      fullPage: false,
    });

    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/lesson/5');
    await page.screenshot({
      path: 'docs/screenshots/nav-phone-header-320.png',
      fullPage: false,
    });

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lesson/5');
    await page.screenshot({
      path: 'docs/screenshots/nav-phone-header-dark.png',
      fullPage: false,
    });

    await page.goto('/about');
    await page.screenshot({
      path: 'docs/screenshots/nav-about-phone.png',
      fullPage: false,
    });
  });
});
