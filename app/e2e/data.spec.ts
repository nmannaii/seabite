// Data age, offline, missing stars, attribution (simple-ui §Old data, §Verdict; CLAUDE.md Live data).
import { expect, test } from '@playwright/test';
import { NOW, mockApp } from './mock';

test.describe('Data', () => {
  test('a fresh forecast says "Open-Meteo · updated …" directly above the card', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const age = page.locator('.age');
    await expect(age).toContainText('Open-Meteo · updated');
    const ageBox = (await age.boundingBox())!;
    const cardBox = (await page.locator('app-answer-card').boundingBox())!;
    expect(cardBox.y).toBeGreaterThan(ageBox.y);
    expect(cardBox.y - (ageBox.y + ageBox.height)).toBeLessThan(40);
  });

  test('offline with a recent copy: the offline line, stars still shown', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    await expect(page.locator('app-answer-card app-stars')).toBeVisible();
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await mockApp(page, { openMeteo: 'fail' });
    await page.reload();
    await expect(page.locator('.offline')).toContainText('Offline');
    await expect(page.locator('app-answer-card app-stars')).toBeVisible();
  });

  test('a copy older than 12 hours hides the stars: "No recent forecast — check conditions on site"', async ({ page }) => {
    await page.clock.setFixedTime(new Date(NOW.getTime() - 14 * 3600_000));
    await mockApp(page);
    await page.clock.setFixedTime(new Date(NOW.getTime() - 14 * 3600_000));
    await page.goto('/today');
    await expect(page.locator('app-answer-card')).toBeVisible();
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await mockApp(page, { openMeteo: 'fail' }); // the clock moves to NOW
    await page.reload();
    const card = page.locator('app-answer-card');
    await expect(card).toContainText('No recent forecast — check conditions on site');
    await expect(card.locator('app-stars')).toHaveCount(0);
    await expect(card).not.toContainText('Best ');
  });

  test('no connection and no saved forecast: "Data unavailable" and Retry', async ({ page }) => {
    await mockApp(page, { openMeteo: 'fail' });
    await page.goto('/today');
    await expect(page.getByText('Data unavailable')).toBeVisible();
    await expect(page.locator('button.retry')).toBeVisible();
  });

  test('no percentiles for the area: "Stars not ready for this area", tiles still there', async ({ page }) => {
    await mockApp(page, { percentiles: false });
    await page.goto('/today');
    await expect(page.locator('app-answer-card')).toContainText('Stars not ready for this area');
    await expect(page.locator('.tiles .tile')).toHaveCount(3);
    await expect(page.locator('app-hour-strip .cell.score-none')).toHaveCount(24);
  });

  test('every spot says "From open data — not checked on site"', async ({ page }) => {
    await mockApp(page);
    for (const id of ['a', 'b', 'beach']) {
      await page.goto(`/spots/${id}`);
      await expect(page.locator('header')).toContainText('From open data — not checked on site');
    }
  });

  test('Open-Meteo is credited (CC BY 4.0) in About', async ({ page }) => {
    await mockApp(page);
    await page.goto('/about');
    await expect(page.locator('body')).toContainText('Open-Meteo');
    await expect(page.locator('body')).toContainText('CC BY 4.0');
  });
});
