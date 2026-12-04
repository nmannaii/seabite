// The four main screens (docs/superpowers/specs/2026-12-04-simple-ui-design.md), at phone size.
// Each test saves a full-page screenshot in test-results/ to compare with spec/mockups/simple/.
import { expect, test } from '@playwright/test';
import { mockApp } from './mock';

const shot = (page: import('@playwright/test').Page, name: string) =>
  page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true });

test('Today answers first: card, three tiles, 24-hour strip, week, nearby spots', async ({ page }) => {
  await mockApp(page);
  await page.goto('/today');
  await expect(page.locator('app-answer-card')).toBeVisible();
  await expect(page.locator('.tile')).toHaveCount(3);
  await expect(page.locator('app-hour-strip .cell')).toHaveCount(24);
  await expect(page.locator('app-week-bars button')).toHaveCount(7);
  await expect(page.locator('.nearby a.spot').first()).toContainText('Spot');
  await shot(page, 'today-en');
});

test('Today in a storm says not to fish and hatches the strip', async ({ page }) => {
  await mockApp(page, { weather: 'storm' });
  await page.goto('/today');
  await expect(page.locator('app-answer-card [role=alert]')).toContainText("Don't fish now");
  await expect(page.locator('app-hour-strip .cell.score-danger').first()).toBeVisible();
  await shot(page, 'today-storm');
});

test('a week bar opens Day detail for that day', async ({ page }) => {
  await mockApp(page);
  await page.goto('/today');
  await page.locator('app-week-bars button').nth(2).click();
  await expect(page).toHaveURL(/\/forecast\?.*day=2/);
  await expect(page.locator('button.day')).toHaveCount(7);
  await expect(page.locator('button.day').nth(2)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('app-hour-strip .cell')).toHaveCount(24);
  await shot(page, 'day-detail');
});

test('Spot page: name, card, Navigate and Start fishing', async ({ page }) => {
  await mockApp(page);
  await page.goto('/spots/a');
  await expect(page.locator('h1')).toHaveText('Spot a');
  await expect(page.locator('app-answer-card')).toBeVisible();
  await expect(page.locator('a.navigate')).toBeVisible();
  await expect(page.locator('a.start')).toBeVisible();
  await expect(page.locator('a.week')).toHaveAttribute('href', /\/forecast\?lat=36.86/);
  await shot(page, 'spot');
});

test('a protected spot says no fishing', async ({ page }) => {
  await mockApp(page);
  await page.goto('/spots/mpa');
  await expect(page.getByRole('alert')).toContainText('Protected area');
  await expect(page.locator('a.start')).toHaveCount(0);
});

test('Map lists the spots within 25 km', async ({ page }) => {
  await mockApp(page);
  await page.goto('/spots');
  await expect(page.locator('.sheet')).toContainText('within 25 km');
  await expect(page.locator('.sheet li')).not.toHaveCount(0);
  await shot(page, 'map');
});

test('Arabic is right-to-left and keeps numbers left-to-right', async ({ page }) => {
  await mockApp(page, { lang: 'ar' });
  await page.goto('/today');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('app-answer-card')).toBeVisible();
  for (const n of await page.locator('app-hour-strip .n').all()) await expect(n).toHaveAttribute('dir', 'ltr');
  await shot(page, 'today-ar');
});
