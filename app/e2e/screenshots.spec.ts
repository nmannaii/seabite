// The five mockup states (spec/mockups/simple/01…05), captured for a side-by-side look.
// They land in test-results/ and, on CI, in the e2e-results artifact.
import { expect, test } from '@playwright/test';
import { mockApp, setHours } from './mock';

const shots = [
  { name: '01-today', url: '/today', o: {} },
  { name: '02-today-danger', url: '/today', o: { weather: (f: any) => setHours(f, 'wind_gusts_10m', 0, 24, 52), windyMembers: (i: number) => (i < 24 ? 44 : 0) } },
  { name: '03-day', url: '/forecast?lat=36.85&lon=11.1&day=1', o: {} },
  { name: '04-map', url: '/spots', o: {} },
  { name: '05-spot', url: '/spots/a', o: {} },
];

for (const lang of ['en', 'ar'] as const) {
  for (const s of shots) {
    test(`${s.name} ${lang}`, async ({ page }) => {
      await mockApp(page, { lang, ...s.o });
      await page.goto(s.url);
      await expect(page.locator('app-answer-card, .sheet li').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: test.info().outputPath(`${s.name}-${lang}.png`) });
    });
  }
}
