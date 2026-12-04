// Day detail, Map and Spot (simple-ui §Screens).
import { expect, test } from '@playwright/test';
import { mockApp } from './mock';

test.describe('Day detail', () => {
  test('day chips, species in the top bar, a day card, the same 24-hour strip, a collapsed sun and moon row', async ({ page }) => {
    await mockApp(page);
    await page.goto('/forecast?lat=36.85&lon=11.1&day=1');
    await expect(page.locator('button.day')).toHaveCount(7);
    await expect(page.locator('button.day').nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('mat-select')).toBeVisible();
    await expect(page.locator('app-answer-card')).toContainText(/Fishing/);
    await expect(page.locator('app-hour-strip .cell')).toHaveCount(24);
    await expect(page.locator('details')).not.toHaveAttribute('open', '');
    await expect(page.locator('canvas, table')).toHaveCount(0); // the chart and the 24-row table went
  });

  test('tapping a chip changes the day', async ({ page }) => {
    await mockApp(page);
    await page.goto('/forecast?lat=36.85&lon=11.1&day=0');
    const first = await page.locator('app-hour-strip .t').nth(1).textContent();
    await page.locator('button.day').nth(4).click();
    await expect(page.locator('button.day').nth(4)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('app-answer-card')).toBeVisible();
    expect(await page.locator('app-hour-strip .cell').count()).toBe(24);
    expect(first).toBeTruthy();
  });

  test('without lat/lon it uses your place', async ({ page }) => {
    await mockApp(page);
    await page.goto('/forecast');
    await expect(page.locator('button.day')).toHaveCount(7);
  });
});

test.describe('Map', () => {
  test('full-screen map, one overlay (place + my location), a peeking sheet; no day or radius chips', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots');
    await expect(page.locator('mat-select.place')).toBeVisible();
    await expect(page.getByRole('button', { name: 'My location' })).toBeVisible();
    await expect(page.locator('.sheet')).toContainText('Best near you today');
    await expect(page.locator('.sheet')).toContainText('within 25 km');
    await expect(page.locator('mat-chip, .chip, .chips')).toHaveCount(0);
    await expect(page.locator('input[type=search], input[type=text]')).toHaveCount(0);
    await expect(page.locator('mat-select.place')).toContainText('My location');
  });

  test('the peeking sheet shows its title, at least two spots and the credits line', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots');
    await expect(page.locator('.sheet li').nth(1)).toBeVisible();
    await expect(page.locator('.sheet')).toHaveCSS('max-height', '220px'); // peeking, list loaded
    const sheet = (await page.locator('.sheet').boundingBox())!;
    for (const s of ['.sheet h2', '.sheet .foot', '.sheet li:nth-child(2)']) {
      const box = (await page.locator(s).boundingBox())!;
      expect(box.y, s).toBeGreaterThanOrEqual(sheet.y);
      expect(box.y + box.height, s).toBeLessThanOrEqual(sheet.y + sheet.height + 1);
    }
  });

  test('the list: protected spots are not ranked; tap the handle to expand; a row opens the spot', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots');
    const sheet = page.locator('.sheet');
    await expect(sheet.locator('li').first()).toBeVisible();
    await expect(sheet).not.toContainText('Spot mpa');
    await sheet.locator('.handle').click();
    await expect(sheet).toHaveClass(/open/);
    await sheet.locator('li a').first().click();
    await expect(page).toHaveURL(/\/spots\/[a-z]+$/);
    await expect(page.locator('h1')).toContainText('Spot');
  });

  test('danger spots are last and labelled', async ({ page }) => {
    // waves 1.9 m: dangerous on the pier and the rocks, not on the beach
    await mockApp(page, { weather: (_, m) => m.hourly['wave_height'].fill(1.9) });
    await page.goto('/spots');
    const rows = page.locator('.sheet li');
    await expect(rows.first()).toContainText('Spot beach');
    await expect(rows.last()).toContainText('Danger');
  });

  test('choosing a governorate re-centres the list on it', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots');
    await page.locator('mat-select.place').click();
    await page.locator('mat-option', { hasText: 'Sfax' }).click();
    await expect(page.locator('mat-select.place')).toContainText('Sfax');
    await expect(page.locator('.sheet li')).toHaveCount(0); // no spots within 25 km of Sfax in the fixtures
  });
});

test.describe('Spot', () => {
  test('subtitle, card, Navigate and Start fishing, three tiles, strip, collapsed rows', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots/a');
    await expect(page.locator('h1')).toHaveText('Spot a');
    await expect(page.locator('header')).toContainText('Jetty');
    await expect(page.locator('header')).toContainText('Faces east');
    await expect(page.locator('header')).toContainText(/\d+ km/);
    await expect(page.locator('app-answer-card')).toContainText('Fishing now');
    await expect(page.locator('a.navigate')).toContainText('Navigate');
    await expect(page.locator('a.start')).toContainText('Start fishing');
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();
    await expect(page.locator('.tile')).toHaveCount(3);
    await expect(page.locator('.tile').nth(0)).toContainText(/onshore|offshore|cross-shore/);
    await expect(page.locator('.tile').nth(2)).toContainText('6.5 m');
    await expect(page.locator('app-hour-strip .cell')).toHaveCount(24);
    for (const d of await page.locator('details').all()) await expect(d).not.toHaveAttribute('open', '');
  });

  test('Navigate opens the spot on a map (PWA)', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots/a');
    await expect(page.locator('a.navigate')).toHaveAttribute('href', /openstreetmap\.org\/\?mlat=36\.86&mlon=11\.1/);
  });

  test('This week opens Day detail for this spot', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots/a');
    await page.locator('a.week').click();
    await expect(page).toHaveURL(/\/forecast\?lat=36\.86&lon=11\.1/);
    await expect(page.locator('button.day')).toHaveCount(7);
  });

  test('Back returns to the map, also when the spot was opened directly', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots');
    await page.locator('.sheet li a').first().click();
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/spots$/);
    await page.goto('/spots/a');
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page).toHaveURL(/\/spots$/);
  });

  test('Start fishing opens a session for this spot', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots/a');
    await page.locator('a.start').click();
    await expect(page).toHaveURL(/\/session\?spot=a/);
  });

  test('a protected spot: the block banner, no card, no fishing action, no strip', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots/mpa');
    await expect(page.getByRole('alert')).toContainText('Protected area — fishing not allowed');
    await expect(page.locator('app-answer-card, a.start, app-hour-strip')).toHaveCount(0);
  });

  test('suggest a correction opens a pre-filled GitHub issue', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots/a');
    await expect(page.getByRole('link', { name: 'Suggest a correction' })).toHaveAttribute('href', /github\.com\/.*issues\/new.*spot_id=a/);
  });

  test('an unknown spot says so', async ({ page }) => {
    await mockApp(page);
    await page.goto('/spots/nope');
    await expect(page.getByText('Spot not found.')).toBeVisible();
  });
});
