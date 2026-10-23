import { expect, test } from '@playwright/test';
import path from 'node:path';
import { installFakeSpeech } from './helpers/fakeSpeech';

const OUT = path.join('docs', 'screenshots');

test('capture b2 voice screenshots', async ({ browser }) => {
  test.setTimeout(120_000);
  for (const [name, viewport] of [
    ['desktop', { width: 1280, height: 800 }],
    ['320', { width: 320, height: 640 }],
  ] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      const ctx = await browser.newContext({ viewport, colorScheme: scheme });
      await ctx.route('https://soma-guide.netlify.app/**', (route) => route.abort());
      const page = await ctx.newPage();
      await installFakeSpeech(page, { msPerUtterance: 60_000, recognitionMs: 60_000 });
      await page.goto('/');
      await page.evaluate(() => localStorage.clear());

      await page.goto('/lesson/2');
      await page.getByTestId('lesson-read-aloud').click();
      await page.getByTestId('lesson-read-aloud').click(); // stop the title
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.getByTestId('lesson-read-aloud').click();
      await expect(page.locator('[data-spoken-current="true"]')).toBeVisible();
      await page.screenshot({ path: path.join(OUT, `b2-card-reading-${name}-${scheme}.png`) });

      await page.getByTestId('voice-settings-open').click();
      await expect(page.getByTestId('voice-settings')).toBeVisible();
      await page.screenshot({ path: path.join(OUT, `b2-settings-${name}-${scheme}.png`) });
      await page.getByTestId('voice-settings-close').click();

      await page.goto('/lesson/2/run');
      await page.getByTestId('run-begin').click();
      await page.getByTestId('run-read-aloud').click();
      await page.screenshot({ path: path.join(OUT, `b2-run-prediction-${name}-${scheme}.png`), fullPage: true });
      await page.getByTestId('run-prediction-dictate').click();
      await expect(page.getByTestId('run-prediction-dictate-consent')).toBeVisible();
      await page.screenshot({ path: path.join(OUT, `b2-mic-consent-${name}-${scheme}.png`) });
      await ctx.close();
    }
  }
});
