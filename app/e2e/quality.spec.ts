// UI/UX rules on every screen, in English, French and Arabic, at phone size (CLAUDE.md UI row,
// simple-ui §Constraints): no errors, no sideways page scroll, icons drawn, no raw keys, no emoji,
// touch targets, right-to-left Arabic, tabs, and the 480 px column on desktop.
import { type Page, expect, test } from '@playwright/test';
import { mockApp } from './mock';

const ROUTES = ['/today', '/forecast?lat=36.85&lon=11.1', '/spots', '/spots/a', '/spots/mpa', '/log', '/log/new', '/session', '/stats', '/settings', '/about'];
const KEY = /\b(answer|strip|today|week|spots?|nav|log|session|cond|stars|place|species|settings|alerts|tide|sky|why|danger|structure|dir|unit|stats|backup|drive|maps|about|onboarding|technique|gov|lang|theme)\.[a-zA-Z][\w.]*\b/;
const EMOJI = /\p{Emoji_Presentation}|\uFE0F/u; // © in map credits is text, not emoji

// Waits for the screen to settle: the loading line gone, fonts loaded.
async function settle(page: Page) {
  await expect(page.getByText(/Loading|Chargement|جار/)).toHaveCount(0, { timeout: 10_000 });
  await page.evaluate(() => document.fonts.ready);
}

for (const lang of ['en', 'fr', 'ar'] as const) {
  test.describe(`Every screen in ${lang}`, () => {
    for (const route of ROUTES) {
      test(route, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => {
          // requests the mock refuses (map tiles, fonts from the web) are expected offline
          if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push(m.text());
        });
        await mockApp(page, { lang });
        await page.goto(route);
        await settle(page);

        expect(errors, 'console errors').toEqual([]);
        await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');

        const text = await page.locator('body').innerText();
        expect(text.match(KEY)?.[0] ?? null, 'untranslated key').toBeNull();
        expect(text.match(EMOJI)?.[0] ?? null, 'emoji').toBeNull();

        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, 'page scrolls sideways').toBeLessThanOrEqual(1);

        // An icon missing from the font shows its name as text: much wider than one glyph.
        const wideIcons = await page.locator('.material-symbols-rounded:visible').evaluateAll((els) =>
          els.filter((e) => e.getBoundingClientRect().width > parseFloat(getComputedStyle(e).fontSize) * 1.5).map((e) => e.textContent?.trim()),
        );
        expect(wideIcons, 'icons not in the font').toEqual([]);

        // Buttons and tabs are at least 40 px (the M3 switch is 52 × 32 with a larger touch area) in both directions (M3: 48 px target, 40 px visible minimum).
        const small = await page.locator('main button:not([role=switch]):visible, main [role=tab]:visible, main a.mdc-button:visible, nav a:visible').evaluateAll((els) =>
          els.map((e) => ({ name: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30), r: e.getBoundingClientRect() }))
            .filter(({ r }) => r.height < 40 || r.width < 40).map(({ name, r }) => `${name} ${Math.round(r.width)}×${Math.round(r.height)}`),
        );
        expect(small, 'touch targets under 40 px').toEqual([]);

        if (lang === 'en' && route === '/today') await page.screenshot({ path: test.info().outputPath('today.png'), fullPage: true });
      });
    }
  });
}

test('four tabs: Today, Map, Log, Settings', async ({ page }) => {
  await mockApp(page);
  await page.goto('/today');
  await expect(page.locator('nav a')).toHaveText([/Today$/, /Map$/, /Log$/, /Settings$/]); // after the icon
  await page.locator('nav a', { hasText: 'Map' }).click();
  await expect(page).toHaveURL(/\/spots$/);
});

test('on a desktop the PWA centres a 480 px column', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mockApp(page);
  await page.goto('/today');
  await settle(page);
  const card = (await page.locator('app-answer-card').boundingBox())!;
  expect(card.width).toBeLessThanOrEqual(480);
  expect(Math.abs(card.x + card.width / 2 - 640)).toBeLessThan(10);
});

test('Arabic mirrors the layout and keeps numbers left-to-right', async ({ page }) => {
  await mockApp(page, { lang: 'ar' });
  await page.goto('/today');
  await settle(page);
  // the place is at the right, the species at the left
  const place = (await page.locator('mat-select.place').boundingBox())!;
  const species = (await page.locator('mat-select.species').boundingBox())!;
  expect(place.x).toBeGreaterThan(species.x);
  for (const n of await page.locator('app-hour-strip .n, app-hour-strip .t').all()) await expect(n).toHaveAttribute('dir', 'ltr');
  await page.screenshot({ path: test.info().outputPath('today-ar.png'), fullPage: true });
});

test('Arabic: arrows that point "back" or "go" follow the reading direction', async ({ page }) => {
  await mockApp(page, { lang: 'ar' });
  await page.goto('/spots/a');
  await settle(page);
  for (const icon of ['.chevron', 'app-back-button .material-symbols-rounded']) {
    await expect(page.locator(icon).first()).toHaveCSS('transform', 'matrix(-1, 0, 0, 1, 0, 0)');
  }
});

test('collapsed rows use the app style, not the browser marker', async ({ page }) => {
  await mockApp(page);
  for (const url of ['/today', '/forecast?lat=36.85&lon=11.1']) {
    await page.goto(url);
    await settle(page);
    for (const s of await page.locator('summary').all()) await expect(s).toHaveCSS('display', 'flex');
  }
});
