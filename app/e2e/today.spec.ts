// Today, answer first (simple-ui §Today): order, species, week, nearby, place picker.
import { expect, test } from '@playwright/test';
import { mockApp } from './mock';

test.describe('Today', () => {
  test('shows, top to bottom: place and species, data age, card, tiles, strip, week, nearby, one collapsed line', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const order = ['header.top', '.age', 'app-answer-card', '.tiles', 'app-hour-strip', 'app-week-bars', '.nearby', 'details'];
    const tops: number[] = [];
    for (const s of order) {
      const box = await page.locator(s).first().boundingBox();
      expect(box, s).not.toBeNull();
      tops.push(box!.y);
    }
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    await expect(page.locator('.age')).toContainText('Open-Meteo');
    await expect(page.locator('details').last()).not.toHaveAttribute('open', '');
  });

  test('the answer card gives the verdict, the stars and the best window', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const card = page.locator('app-answer-card');
    await expect(card).toContainText('Fishing now');
    await expect(card.locator('app-stars')).toBeVisible();
    await expect(card).toContainText(/Best \d\d:\d\d – \d\d:\d\d/);
    await expect(card.locator('.reason')).toBeVisible(); // one line naming the main reasons
    await expect(card).not.toContainText('Low confidence'); // shown only when low
  });

  test('without the ensemble, the stars say "Low confidence"', async ({ page }) => {
    await mockApp(page, { windyMembers: null });
    await page.goto('/today');
    await expect(page.locator('app-answer-card')).toContainText('Low confidence');
  });

  test('"Why?" opens the reasons', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const why = page.locator('app-answer-card').getByText('Why?');
    await why.click();
    await expect(page.locator('app-answer-card li, app-answer-card .why').first()).toBeVisible();
  });

  test('three tiles: wind, waves, sea', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const tiles = page.locator('.tiles .tile');
    await expect(tiles).toHaveCount(3);
    await expect(tiles.nth(0)).toContainText('Wind');
    await expect(tiles.nth(1)).toContainText('Waves');
    await expect(tiles.nth(2)).toContainText('Sea');
    await expect(page.locator('.tile.bad')).toHaveCount(0);
  });

  test('hour strip: 24 one-hour columns starting "Now", about eight in view, scrolls sideways', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const strip = page.locator('app-hour-strip');
    await expect(strip.locator('.cell')).toHaveCount(24);
    await expect(strip.locator('.t').first()).toHaveText('Now');
    const scroll = strip.locator('.scroll');
    const { client, width } = await scroll.evaluate((e) => ({ client: e.clientWidth, width: e.scrollWidth }));
    expect(width).toBeGreaterThan(client);
    const cellW = (await strip.locator('.cell').first().boundingBox())!.width;
    const inView = (client - 44) / cellW; // minus the label column
    expect(inView).toBeGreaterThanOrEqual(7);
    expect(inView).toBeLessThanOrEqual(9);
    // every coloured cell has a text label (colour is never the only signal)
    for (const c of await strip.locator('.cell').all()) await expect(c).toHaveAttribute('aria-label', /\/5|Danger|–/);
  });

  test('this week: seven bars, the best one highlighted, each opens Day detail', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const bars = page.locator('app-week-bars button');
    await expect(bars).toHaveCount(7);
    await expect(page.locator('app-week-bars button.best')).toHaveCount(1);
    await bars.nth(3).click();
    await expect(page).toHaveURL(/\/forecast\?lat=.*&lon=.*&day=3/);
  });

  test('best spots near you: at most 3 rows, never a protected spot, and a Map link', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const rows = page.locator('.nearby a.spot');
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeLessThanOrEqual(3);
    await expect(page.locator('.nearby')).not.toContainText('Spot mpa');
    await page.locator('.nearby a.map-link').click();
    await expect(page).toHaveURL(/\/spots$/);
  });

  test('species dropdown lists in-season species first and its choice is saved for Day detail and Spot', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    await page.locator('mat-select.species').click();
    const options = page.locator('mat-option');
    await expect(options.first()).toContainText('Any fish');
    const names = await options.allTextContents();
    expect(names.findIndex((n) => n.includes('octopus'))).toBeGreaterThan(names.findIndex((n) => n.includes('bass')));
    await page.locator('mat-option', { hasText: 'bream' }).click();
    await expect(page.locator('mat-select.species')).toContainText('bream');
    await page.locator('app-week-bars button').first().click();
    await expect(page.locator('mat-select').first()).toContainText('bream');
    await page.goto('/today');
    await expect(page.locator('mat-select.species')).toContainText('bream');
  });

  test('without GPS and without a saved place, asks where you fish; choosing one shows the answer', async ({ page, context }) => {
    test.setTimeout(60_000); // headless Chromium leaves the GPS prompt unanswered: the app waits its 10 s timeout
    await context.clearPermissions();
    await mockApp(page);
    await page.goto('/today');
    await expect(page.getByText('Where are you fishing?')).toBeVisible();
    await page.locator('mat-form-field').first().click(); // its floating label covers the select
    await page.locator('mat-option', { hasText: 'Nabeul' }).click();
    await expect(page.locator('app-answer-card')).toBeVisible({ timeout: 5_000 }); // no second GPS wait
    await expect(page.locator('mat-select.place')).toContainText('Nabeul');
  });

  test('a GPS place reads "My location" in the place dropdown', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    await expect(page.locator('mat-select.place')).toContainText('My location');
  });

  test('the collapsed line opens tide, sunset and moon', async ({ page }) => {
    await mockApp(page);
    await page.goto('/today');
    const d = page.locator('details').last();
    await d.locator('summary').click();
    await expect(d).toHaveAttribute('open', '');
    await expect(d).toContainText(/Sunset|sunset/);
  });
});
