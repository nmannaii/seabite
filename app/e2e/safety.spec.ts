// Safety display (simple-ui §Safety display, CLAUDE.md Safety row): the fixed limits and the ensemble rule,
// seen on the screens. Now = index 80 (Sat 5 Dec, 09:00 Tunis). A place that is not a spot uses rock limits.
import { expect, test } from '@playwright/test';
import { hourAt, mockApp, setHours } from './mock';

const NOW_I = hourAt('2026-12-05T08:00:00Z');
const END = 168;

test.describe('Safety', () => {
  test('gusts over 45 km/h now: "Don\'t fish now", the value, a red tile, hatched strip, no stars', async ({ page }) => {
    await mockApp(page, { weather: (f) => setHours(f, 'wind_gusts_10m', 0, END, 52) });
    await page.goto('/today');
    const card = page.locator('app-answer-card [role=alert]');
    await expect(card).toContainText("Don't fish now");
    await expect(card).toContainText('Gusts 52 km/h');
    await expect(card).toContainText('No safe time in the forecast');
    await expect(card).not.toContainText('forecasts say dangerous'); // main forecast alone: no "N of M"
    await expect(page.locator('app-answer-card app-stars')).toHaveCount(0);
    await expect(page.locator('.tile.bad')).toHaveCount(1);
    await expect(page.locator('app-hour-strip .cell.score-danger')).toHaveCount(24);
    await expect(page.locator('app-hour-strip')).toContainText('Gusts'); // the wind row shows gusts
    await expect(page.locator('app-hour-strip .n.bad').first()).toHaveText('52');
    await expect(page.locator('app-week-bars button .score-danger')).toHaveCount(7);
  });

  test('exactly 45 km/h is not over the limit', async ({ page }) => {
    await mockApp(page, { weather: (f) => setHours(f, 'wind_gusts_10m', 0, END, 45) });
    await page.goto('/today');
    await expect(page.locator('app-answer-card [role=alert]')).toHaveCount(0);
  });

  test('names the next safe window: "Calmer tomorrow from 09:00"', async ({ page }) => {
    await mockApp(page, { weather: (f) => setHours(f, 'wind_gusts_10m', 0, hourAt('2026-12-06T08:00:00Z'), 52) });
    await page.goto('/today');
    await expect(page.locator('app-answer-card')).toContainText('Calmer tomorrow from 09:00');
  });

  test('danger later today adds a caution line to the stars card: "Dangerous from 15:00"', async ({ page }) => {
    await mockApp(page, { weather: (f) => setHours(f, 'wind_gusts_10m', hourAt('2026-12-05T14:00:00Z'), hourAt('2026-12-05T17:00:00Z'), 52) });
    await page.goto('/today');
    const card = page.locator('app-answer-card');
    await expect(card).toContainText('Dangerous from 15:00');
    await expect(card.locator('app-stars')).toBeVisible();
  });

  test('waves over 1.8 m on rocks: danger for a place (rock limits), not for a beach spot', async ({ page }) => {
    await mockApp(page, { weather: (_, m) => setHours(m, 'wave_height', 0, END, 1.9) });
    await page.goto('/today');
    await expect(page.locator('app-answer-card [role=alert]')).toContainText('Waves 1.9 m');
    await expect(page.locator('.tile.bad')).toHaveCount(1);
    await page.goto('/spots/beach');
    await expect(page.locator('app-answer-card [role=alert]')).toHaveCount(0);
    await page.goto('/spots/a'); // a pier (jetty)
    await expect(page.locator('app-answer-card [role=alert]')).toContainText("Don't fish now");
  });

  test('waves over 1.0 m with a period of 10 s or more: danger on rocks and jetties only', async ({ page }) => {
    await mockApp(page, { weather: (_, m) => { setHours(m, 'wave_height', 0, END, 1.2); setHours(m, 'wave_peak_period', 0, END, 11); } });
    await page.goto('/spots/b'); // rocks
    await expect(page.locator('app-answer-card [role=alert]')).toContainText('Waves 1.2 m');
    await page.goto('/spots/beach');
    await expect(page.locator('app-answer-card [role=alert]')).toHaveCount(0);
  });

  test('waves over 2.5 m: danger anywhere, even on a beach', async ({ page }) => {
    await mockApp(page, { weather: (_, m) => setHours(m, 'wave_height', 0, END, 2.6) });
    await page.goto('/spots/beach');
    await expect(page.locator('app-answer-card [role=alert]')).toContainText('Waves 2.6 m');
  });

  test('a thunderstorm is danger', async ({ page }) => {
    await mockApp(page, { weather: (f) => setHours(f, 'weather_code', 0, END, 95) });
    await page.goto('/today');
    await expect(page.locator('app-answer-card [role=alert]')).toContainText('Thunderstorm');
  });

  test('30 % or more of the ensemble: danger with "N of M forecasts say dangerous", main forecast calm', async ({ page }) => {
    await mockApp(page, { windyMembers: (i) => (i >= NOW_I && i < NOW_I + 6 ? 44 : 0) });
    await page.goto('/today');
    const card = page.locator('app-answer-card [role=alert]');
    await expect(card).toContainText("Don't fish now");
    await expect(card).toContainText('44 of 51 forecasts say dangerous');
    await expect(page.locator('app-hour-strip .cell').first()).toHaveClass(/score-danger/);
  });

  test('10–30 % of the ensemble: caution line inside the stars card', async ({ page }) => {
    await mockApp(page, { windyMembers: (i) => (i === NOW_I ? 8 : 0) });
    await page.goto('/today');
    const card = page.locator('app-answer-card');
    await expect(card.locator('[role=alert]')).toHaveCount(0);
    await expect(card).toContainText('8 of 51');
    await expect(card.locator('app-stars')).toBeVisible();
  });

  test('a main-forecast hit is never cleared by a calm ensemble', async ({ page }) => {
    await mockApp(page, { windyMembers: () => 0, weather: (f) => setHours(f, 'wind_gusts_10m', NOW_I, NOW_I + 2, 52) });
    await page.goto('/today');
    await expect(page.locator('app-answer-card [role=alert]')).toContainText("Don't fish now");
  });

  test('a day with no safe 3-hour window is a danger day in the week and in Day detail', async ({ page }) => {
    // Sunday 6 Dec (Tunis): dangerous every other hour, so never 3 safe hours in a row
    const sun = hourAt('2026-12-05T23:00:00Z');
    await mockApp(page, { weather: (f) => { for (let i = sun; i < sun + 24; i += 2) f.hourly['wind_gusts_10m'][i] = 52; } });
    await page.goto('/today');
    await expect(page.locator('app-week-bars button').nth(1).locator('.score-danger')).toHaveCount(1);
    await expect(page.locator('app-week-bars button').nth(0).locator('.score-danger')).toHaveCount(0);
    await page.locator('app-week-bars button').nth(1).click();
    await expect(page.locator('app-answer-card [role=alert]')).toBeVisible();
  });
});
