import { expect, test, type Page } from '@playwright/test';

// Regression: primary buttons drew dark text on a dark fill three times (Google sign-in, every
// primary button in the lesson run). Walk the screens and check every visible button and link label
// against the background it actually sits on.
function lum(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function worstContrast(page: Page): Promise<{ label: string; ratio: number }[]> {
  return page.evaluate(() => {
    const parse = (c: string) => (c.match(/[\d.]+/g) || []).map(Number);
    // Composite the element's fill over every ancestor fill, so a translucent pill is judged on
    // what the eye actually sees.
    const effectiveBg = (el: Element): number[] => {
      const layers: number[][] = [];
      let n: Element | null = el;
      while (n) {
        const c = parse(getComputedStyle(n).backgroundColor);
        if (c.length >= 3) layers.push([c[0], c[1], c[2], c.length > 3 ? c[3] : 1]);
        if (c.length >= 3 && (c.length === 3 || c[3] >= 0.999)) break;
        n = n.parentElement;
      }
      let base = [255, 255, 255];
      if (!(layers.length && layers[layers.length - 1][3] >= 0.999)) {
        base = window.matchMedia('(prefers-color-scheme: dark)').matches ? [13, 13, 13] : [255, 255, 255];
      }
      for (let i = layers.length - 1; i >= 0; i--) {
        const [r, g, b, al] = layers[i];
        base = [base[0] * (1 - al) + r * al, base[1] * (1 - al) + g * al, base[2] * (1 - al) + b * al];
      }
      return base;
    };
    const l = (rgb: number[]) => {
      const [r, g, b] = rgb.map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const out: { label: string; ratio: number }[] = [];
    document.querySelectorAll('button, a, [role="button"]').forEach((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || s.visibility === 'hidden' || s.display === 'none') return;
      if (el.closest('.soma-feedback-root') || el.closest('[class*="soma-guide"]')) return; // vendored widgets
      const label = (el.textContent || '').trim() || el.getAttribute('aria-label') || '';
      if (!label) return;
      const fg = parse(s.color).slice(0, 3);
      const bg = effectiveBg(el);
      const a = l(fg), b = l(bg);
      out.push({ label: label.slice(0, 40), ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) });
    });
    return out;
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test(`every button label is readable on its fill across sign-in and the lesson run (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const seen = new Set<string>();
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 812 });
      for (const path of ['/sign-in', '/lesson/10']) {
        await page.goto(path);
        for (const r of await worstContrast(page)) {
          expect(r.ratio, `${path} ${width} ${scheme}: "${r.label}"`).toBeGreaterThanOrEqual(4.5);
          seen.add(r.label);
        }
      }
      await page.goto('/lesson/10/run');
      for (let i = 0; i < 14; i++) {
        for (const r of await worstContrast(page)) {
          expect(r.ratio, `run step ${i} ${width} ${scheme}: "${r.label}"`).toBeGreaterThanOrEqual(4.5);
          seen.add(r.label);
        }
        const next = page.locator('.lesson-run__btn--primary:visible').first();
        if (!(await next.count())) break;
        await next.click();
      }
    }
    expect(seen.size).toBeGreaterThan(8);
  });
}

test('the lesson number is never truncated in the header at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const n of [1, 10, 37, 50]) {
    await page.goto(`/lesson/${n}`);
    const pos = page.getByTestId('study-header-position');
    await expect(pos).toHaveText(`Lesson ${n} of 50`);
    const clipped = await pos.evaluate((el) => {
      const r = document.createRange();
      r.selectNodeContents(el);
      const visible = Array.from(el.childNodes).every((c) => true);
      return { sw: el.scrollWidth, cw: el.clientWidth, visible };
    });
    expect(clipped.sw, `position clipped at lesson ${n}`).toBeLessThanOrEqual(clipped.cw + 1);
  }
});
