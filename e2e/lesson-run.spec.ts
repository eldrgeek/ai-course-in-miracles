import { devices, expect, test, type Page } from '@playwright/test';

const LESSON = 10;
const RUN_URL = `/lesson/${LESSON}/run`;
async function stubSignedIn(page: Page, email = 'learner@example.com') {
  await page.addInitScript((addr) => {
    window.__ACIM_E2E_AUTH__ = { email: addr, name: 'Test Learner' };
  }, email);
}

async function clearRunStorage(page: Page, userId = 'anon') {
  const key = `acim-learner-v1:${userId}`;
  await page.evaluate((storageKey) => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  }, key);
}

async function startRun(page: Page) {
  await page.goto(RUN_URL);
  await page.getByTestId('run-begin').click();
  await expect(page.getByTestId('run-screen-prediction')).toBeVisible();
}

async function throughPrediction(page: Page) {
  await startRun(page);
  await expect(page.getByTestId('run-pre-practice-line')).toContainText('set that guess');
  await page.getByTestId('run-ready').click();
  await expect(page.getByTestId('run-screen-practice')).toBeVisible();
}

async function throughAllSteps(page: Page) {
  await throughPrediction(page);
  for (let i = 0; i < 6; i++) {
    await expect(page.getByTestId('run-step-counter')).toHaveText(`Step ${i + 1} of 6`);
    await page.getByTestId('run-step-next').click();
  }
  await expect(page.getByTestId('run-screen-round')).toBeVisible();
  await page.getByTestId('run-round-later').click();
}

test.describe('guided lesson run', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await clearRunStorage(page);
  });

  test('full run on six-step lesson with voice line and score after notice', async ({ page }) => {
    await throughAllSteps(page);
    await expect(page.getByTestId('run-screen-notice')).toBeVisible();
    await expect(page.getByTestId('run-score-block')).toHaveCount(0);
    await page.getByTestId('run-notice-continue').click();
    await expect(page.getByTestId('run-screen-optional')).toBeVisible();
    await expect(page.getByTestId('run-score-block')).toBeVisible();
    await page.getByTestId('run-finish').click();
    await expect(page.getByTestId('run-screen-close')).toBeVisible();
  });

  test('leave mid-run and resume at same step after reload', async ({ page }) => {
    await throughPrediction(page);
    await page.getByTestId('run-step-next').click();
    await page.getByTestId('run-step-next').click();
    await expect(page.getByTestId('run-step-counter')).toHaveText('Step 3 of 6');
    await page.getByTestId('run-leave').click();
    await page.getByTestId('run-leave-confirm').click();
    await expect(page).toHaveURL(`/lesson/${LESSON}`);

    await page.goto(RUN_URL);
    await expect(page.getByTestId('run-screen-practice')).toBeVisible();
    await expect(page.getByTestId('run-step-counter')).toHaveText('Step 3 of 6');
  });

  test('signed-out score and used link to sign-in with next', async ({ page }) => {
    await throughAllSteps(page);
    await page.getByTestId('run-notice-skip').click();
    const score = page.getByTestId('run-score-signin');
    await expect(score).toHaveAttribute('href', /\/sign-in\?/);
    expect(await score.getAttribute('href')).toContain(encodeURIComponent(RUN_URL));
    await score.click();
    await expect(page.getByTestId('sign-in-prompt')).toContainText('score');

    await page.goto('/');
    await clearRunStorage(page);
    await throughAllSteps(page);
    await page.getByTestId('run-notice-skip').click();
    await page.getByTestId('run-used-signin').click();
    await expect(page.getByTestId('sign-in-prompt')).toContainText('used this');
  });

  test('signed-in saves score and practice entry; practice page lists entry', async ({ page }) => {
    await stubSignedIn(page);
    await page.goto('/');
    await clearRunStorage(page, 'e2e-user-id');
    await page.goto(RUN_URL);
    await throughAllSteps(page);
    await page.getByTestId('run-notice-input').fill('A small pause');
    await page.getByTestId('run-notice-continue').click();
    await page.getByTestId('run-score-4').click();
    await page.getByTestId('run-score-save').click();
    await expect(page.getByTestId('run-score-saved')).toHaveText('Saved');
    await page.getByTestId('practice-entry-what').fill('Tried it at lunch');
    await page.getByTestId('practice-entry-save').click();
    await expect(page.getByTestId('practice-entry-saved')).toHaveText('Saved');
    await page.goto('/practice');
    await expect(page.getByTestId('practice-entry-list')).toContainText('Tried it at lunch');
  });

  test('repeat-through-the-day lesson offers another round', async ({ page }) => {
    await throughPrediction(page);
    for (let i = 0; i < 6; i++) {
      await page.getByTestId('run-step-next').click();
    }
    await expect(page.getByTestId('run-screen-round')).toBeVisible();
    await expect(page.getByTestId('run-another-round')).toBeVisible();
    await expect(page.getByTestId('run-rounds-count')).toContainText('1 round');
  });

  test('keyboard completes run from practice', async ({ page }) => {
    await throughPrediction(page);
    await page.getByTestId('run-step-next').focus();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Enter');
    }
    await expect(page.getByTestId('run-screen-round')).toBeVisible();
  });

  test('run typography at least 16px body', async ({ page }) => {
    await page.goto(RUN_URL);
    const bodySize = await page.locator('.lesson-run').evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize),
    );
    expect(bodySize).toBeGreaterThanOrEqual(16);
    const badge = await page.locator('.lesson-run__tandem-badge').evaluate((el) =>
      parseFloat(getComputedStyle(el).fontSize),
    );
    expect(badge).toBeGreaterThanOrEqual(13);
  });

  test('headings and named buttons on run arrive', async ({ page }) => {
    await page.goto(RUN_URL);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Begin' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Read the lesson first' })).toBeVisible();
  });
});

test.describe('lesson run layout', () => {
  for (const size of [
    { width: 1280, height: 800 },
    { width: 768, height: 1024 },
    { width: 375, height: 812 },
    { width: 320, height: 640 },
  ]) {
    test(`no header overlap at ${size.width}x${size.height}`, async ({ page }) => {
      await clearRunStorage(page);
      await page.setViewportSize(size);
      await throughPrediction(page);
      const header = page.locator('.study-top');
      const step = page.getByTestId('run-step-next');
      const headerBox = await header.boundingBox();
      const stepBox = await step.boundingBox();
      expect(headerBox).not.toBeNull();
      expect(stepBox).not.toBeNull();
      expect(stepBox!.y).toBeGreaterThanOrEqual(headerBox!.y + headerBox!.height - 2);
      const docWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const viewWidth = await page.evaluate(() => window.innerWidth);
      expect(docWidth).toBeLessThanOrEqual(viewWidth + 1);
    });
  }
});

test.describe('lesson run contrast', () => {
  function parseRgb(color: string): [number, number, number] {
    const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) throw new Error(`Unparsed color: ${color}`);
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  }

  function contrastRatio(foreground: string, background: string): number {
    const lum = (rgb: [number, number, number]) => {
      const srgb = rgb.map((c) => {
        const v = c / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
    };
    const l1 = lum(parseRgb(foreground));
    const l2 = lum(parseRgb(background));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  for (const scheme of ['light', 'dark'] as const) {
    test(`practice step contrast (${scheme})`, async ({ page }) => {
      await clearRunStorage(page);
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width: 1280, height: 800 });
      await throughPrediction(page);
      const fg = await page.locator('.lesson-run__step-title').evaluate((el) => getComputedStyle(el).color);
      const bg = await page.evaluate(() => {
        const el = document.querySelector('.lesson-run');
        let node: Element | null = el;
        while (node) {
          const c = getComputedStyle(node).backgroundColor;
          if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
          node = node.parentElement;
        }
        return getComputedStyle(document.documentElement).backgroundColor;
      });
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test('primary control full width on phone', async ({ page }) => {
    await clearRunStorage(page);
    await page.setViewportSize(devices['iPhone 13'].viewport);
    await page.goto(RUN_URL);
    const btn = page.getByTestId('run-begin');
    const box = await btn.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(viewport!.width * 0.9);
    expect(box!.height).toBeGreaterThanOrEqual(44);
});

test('the step controls stay in view on a short phone', async ({ page }) => {
  await page.route('https://soma-guide.netlify.app/**', (route) => route.abort());
  for (const [width, height] of [[320, 640], [360, 640]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => localStorage.clear()); // a saved run would resume mid-step
    await page.goto('/lesson/10/run');
    await page.getByTestId('run-begin').click();
    await page.getByTestId('run-ready').click();
    const next = page.getByTestId('run-step-next');
    await expect(next).toBeVisible();
    const b = (await next.boundingBox())!;
    expect(b.y + b.height, `Done, next inside the window at ${width}x${height}`).toBeLessThanOrEqual(height);
    const comp = (await page.getByTestId('study-composer').boundingBox())!;
    expect(b.y + b.height, 'Done, next is above the composer').toBeLessThanOrEqual(comp.y + 1);
  }
});
