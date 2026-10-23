import { expect, test, type Page } from '@playwright/test';
import { installFakeSpeech, speechLog } from './helpers/fakeSpeech';

// VOICE-DESIGN §7 stage 1 and 2 acceptance checks, against a recording fake
// of the browser's speech engine (headless Chromium has no voices).

const LESSON = 2;

async function fresh(page: Page) {
  await page.route('https://soma-guide.netlify.app/**', (route) => route.abort());
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

async function openSettings(page: Page) {
  await page.getByTestId('voice-settings-open').click();
  await expect(page.getByTestId('voice-settings')).toBeVisible();
}

test.describe('voice', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test('nothing speaks on load, on the card or in the run', async ({ page }) => {
    await installFakeSpeech(page);
    await fresh(page);
    await page.evaluate(() =>
      localStorage.setItem('acim-speech-prefs', JSON.stringify({ readAloud: true })),
    );
    await page.goto(`/lesson/${LESSON}`);
    await page.goto(`/lesson/${LESSON}/run`);
    await page.waitForTimeout(600);
    expect((await speechLog(page)).log).toHaveLength(0);
  });

  test('card reads aloud with the current sentence highlighted, and Stop stops it', async ({ page }) => {
    await installFakeSpeech(page);
    await fresh(page);
    await page.goto(`/lesson/${LESSON}`);
    const listen = page.getByTestId('lesson-read-aloud');
    await listen.click();
    const current = page.locator('[data-spoken-current="true"]');
    await expect(current).toHaveCount(1);
    await expect(current).toBeVisible();
    const first = (await speechLog(page)).log[0].text;
    await expect(current).toHaveText(first);
    await expect(listen).toHaveText(/Stop/);
    await listen.click();
    await expect(current).toHaveCount(0);
    await expect(listen).toHaveText(/Listen/);
    const n = (await speechLog(page)).log.length;
    await page.waitForTimeout(600);
    expect((await speechLog(page)).log.length).toBe(n);
  });

  test('two play controls never overlap', async ({ page }) => {
    await installFakeSpeech(page);
    await fresh(page);
    await page.goto(`/lesson/${LESSON}`);
    await page.getByTestId('lesson-read-aloud').click();
    await expect(page.locator('[data-spoken-current="true"]')).toHaveCount(1);
    await openSettings(page);
    await page.getByTestId('voice-sample').first().click();
    await page.getByTestId('voice-sample').nth(1).click();
    await page.waitForTimeout(300);
    const log = await speechLog(page);
    expect(log.maxActive).toBe(1);
    await expect(page.locator('[data-spoken-current="true"]')).toHaveCount(0);
    expect(log.log.at(-1)!.voice).toBe('fake-default');
  });

  test('typing or Escape stops speech within a second', async ({ page }) => {
    await installFakeSpeech(page, { msPerUtterance: 5000 });
    await fresh(page);
    await page.goto(`/lesson/${LESSON}`);
    await page.getByTestId('lesson-read-aloud').click();
    await expect(page.getByTestId('lesson-read-aloud')).toHaveText(/Stop/);
    await page.getByTestId('study-composer').click();
    await page.keyboard.type('h');
    await expect(page.getByTestId('lesson-read-aloud')).toHaveText(/Listen/, { timeout: 1000 });
    expect((await speechLog(page)).active).toBe(0);

    await page.getByTestId('lesson-read-aloud').click();
    await expect(page.getByTestId('lesson-read-aloud')).toHaveText(/Stop/);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('lesson-read-aloud')).toHaveText(/Listen/, { timeout: 1000 });
  });

  test('Escape in the run stops speech first, then opens Leave', async ({ page }) => {
    await installFakeSpeech(page, { msPerUtterance: 5000 });
    await fresh(page);
    await page.goto(`/lesson/${LESSON}/run`);
    await page.getByTestId('run-read-aloud').click();
    await expect(page.getByTestId('run-read-aloud')).toHaveText(/Stop/);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('run-read-aloud')).toHaveText(/Listen/);
    await expect(page.getByTestId('run-leave-dialog')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('run-leave-dialog')).toBeVisible();
  });

  test('with read-aloud on, each new run screen is read after the student presses', async ({ page }) => {
    await installFakeSpeech(page, { msPerUtterance: 50 });
    await fresh(page);
    await page.goto(`/lesson/${LESSON}/run`);
    await page.getByTestId('run-voice-settings').click();
    await page.getByTestId('voice-read-aloud').check();
    await page.getByTestId('voice-settings-close').click();
    expect((await speechLog(page)).log).toHaveLength(0);
    await page.getByTestId('run-begin').click();
    await expect.poll(async () => (await speechLog(page)).log.map((l) => l.text).join(' ')).toContain(
      'Before you start',
    );
    await page.getByTestId('run-ready').click();
    const step = (await page.locator('.lesson-run__step-title').innerText()).trim();
    await expect.poll(async () => (await speechLog(page)).log.map((l) => l.text).join(' ')).toContain(
      step.split(' ').slice(0, 4).join(' '),
    );
  });

  test('speaker choice survives reload, applies from the next sentence, and is separate from wording', async ({ page }) => {
    await installFakeSpeech(page, { msPerUtterance: 700 });
    await fresh(page);
    await page.goto(`/lesson/${LESSON}`);
    await openSettings(page);
    const rows = page.getByTestId('voice-speaker-row');
    await expect(rows).toHaveCount(4);
    await rows.filter({ hasText: 'Warm Voice' }).getByRole('radio').check();
    await page.getByTestId('voice-settings-close').click();
    await page.reload();
    await openSettings(page);
    await expect(rows.filter({ hasText: 'Warm Voice' }).getByRole('radio')).toBeChecked();
    await page.getByTestId('voice-settings-close').click();

    await page.getByTestId('voice-classic').click();
    await page.getByTestId('lesson-read-aloud').click();
    await expect.poll(async () => (await speechLog(page)).log.length).toBeGreaterThan(0);
    expect((await speechLog(page)).log[0].voice).toBe('fake-warm');

    // Change speaker mid-reading: the sentence in progress finishes, the next uses the new one.
    await page.evaluate(() => {
      const p = JSON.parse(localStorage.getItem('acim-speech-prefs') || '{}');
      localStorage.setItem('acim-speech-prefs', JSON.stringify({ ...p, speakerId: 'fake-plain' }));
    });
    await expect.poll(async () => (await speechLog(page)).log.length, { timeout: 3000 }).toBeGreaterThan(1);
    const log = (await speechLog(page)).log;
    expect(log[0].voice).toBe('fake-warm');
    expect(log[1].voice).toBe('fake-plain');
    // Wording stayed Classic.
    await expect(page.getByTestId('voice-classic')).toHaveAttribute('aria-pressed', 'true');
  });

  test('mute stops speech and is remembered', async ({ page }) => {
    await installFakeSpeech(page, { msPerUtterance: 5000 });
    await fresh(page);
    await page.goto(`/lesson/${LESSON}`);
    await page.getByTestId('lesson-read-aloud').click();
    await openSettings(page);
    await page.getByTestId('voice-mute').check();
    expect((await speechLog(page)).active).toBe(0);
    await page.getByTestId('voice-settings-close').click();
    await page.reload();
    await expect(page.getByTestId('lesson-read-aloud-muted')).toBeVisible();
    await page.getByTestId('lesson-read-aloud-muted').click();
    await expect(page.getByTestId('lesson-read-aloud')).toBeVisible();
  });

  test('microphone asks first, closes speech, and puts words in the box without sending', async ({ page }) => {
    await installFakeSpeech(page, { msPerUtterance: 5000 });
    await fresh(page);
    await page.goto(`/lesson/${LESSON}`);
    const before = await page.getByTestId('study-thread').locator('> *').count();
    await page.getByTestId('lesson-read-aloud').click();
    await expect(page.getByTestId('lesson-read-aloud')).toHaveText(/Stop/);
    await page.getByTestId('composer-dictate').click();
    await expect(page.getByTestId('composer-dictate-consent')).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __micStarts?: number }).__micStarts ?? 0)).toBe(0);
    await page.getByTestId('composer-dictate-consent-yes').click();
    await expect(page.getByTestId('lesson-read-aloud')).toHaveText(/Listen/);
    await expect(page.getByTestId('study-composer')).toHaveValue('I noticed the cup on the table');
    expect(await page.getByTestId('study-thread').locator('> *').count()).toBe(before);

    // Second use does not ask again.
    await page.getByTestId('composer-dictate').click();
    await expect(page.getByTestId('composer-dictate-consent')).toHaveCount(0);
    await expect(page.getByTestId('study-composer')).toHaveValue(
      'I noticed the cup on the table I noticed the cup on the table',
    );
  });

  test('nothing speaks while the microphone is open', async ({ page }) => {
    await installFakeSpeech(page, { recognitionMs: 3000 });
    await fresh(page);
    await page.evaluate(() => localStorage.setItem('acim-speech-prefs', JSON.stringify({ micEnabled: true })));
    await page.goto(`/lesson/${LESSON}`);
    await page.getByTestId('composer-dictate').click();
    await expect(page.getByTestId('composer-dictate-listening')).toBeVisible();
    await page.getByTestId('lesson-read-aloud').click();
    await page.waitForTimeout(300);
    expect((await speechLog(page)).log).toHaveLength(0);
    await page.getByTestId('composer-dictate').click();
    await expect(page.getByTestId('composer-dictate-listening')).toHaveCount(0);
    await page.getByTestId('lesson-read-aloud').click();
    await expect.poll(async () => (await speechLog(page)).log.length).toBeGreaterThan(0);
  });

  test('declining the microphone hides it for the session and offers keyboard dictation', async ({ page }) => {
    await installFakeSpeech(page);
    await fresh(page);
    await page.goto(`/lesson/${LESSON}/run`);
    await page.getByTestId('run-begin').click();
    await page.getByTestId('run-prediction-dictate').click();
    await page.getByTestId('run-prediction-dictate-consent-no').click();
    await expect(page.getByTestId('run-prediction-dictate')).toHaveCount(0);
    await expect(page.getByTestId('run-prediction-dictate-fallback')).toContainText('microphone key');
  });

  test('without speech recognition (Firefox) the mic is hidden and the fallback line shows', async ({ page }) => {
    await installFakeSpeech(page, { recognition: false });
    await fresh(page);
    await page.goto(`/lesson/${LESSON}`);
    await expect(page.getByTestId('composer-dictate')).toHaveCount(0);
    await page.goto(`/lesson/${LESSON}/run`);
    await page.getByTestId('run-begin').click();
    await expect(page.getByTestId('run-prediction-dictate-fallback')).toContainText('microphone key');
  });

  test('the whole run still works by typing alone, with voice controls in reach at 320', async ({ page }) => {
    await installFakeSpeech(page);
    await fresh(page);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`/lesson/${LESSON}`);
    await page.getByTestId('lesson-read-aloud').click();
    // Reading a collapsed phone card opens it so every spoken sentence is visible.
    await expect(page.locator('[data-spoken-current="true"]')).toBeVisible();
    await expect(page.getByTestId('lesson-voice-body')).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await page.goto(`/lesson/${LESSON}/run`);
    await expect(page.getByTestId('run-read-aloud')).toBeVisible();
    const overflowRun = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowRun).toBeLessThanOrEqual(0);
  });
});
