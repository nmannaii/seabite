// Flows outside the redesigned screens, which keep their content (simple-ui §Non-goals) but must still work.
import { expect, test } from '@playwright/test';
import { mockApp } from './mock';

test('first run: language, safety charter, place, then Today in that language', async ({ page }) => {
  await mockApp(page, { onboarded: false });
  await page.goto('/');
  await expect(page).toHaveURL(/\/welcome/);
  await page.getByRole('button', { name: 'Français' }).click();
  await page.getByRole('button', { name: /Suivant/ }).click();
  await page.getByRole('button', { name: /compris/i }).click();
  await page.getByRole('button', { name: /Passer/ }).click();
  await page.getByRole('button', { name: /Terminer/ }).click();
  await expect(page).toHaveURL(/\/today/);
  await expect(page.locator('nav a').first()).toHaveText(/Aujourd'hui$/);
});

test('log a catch, see it in the log, edit it', async ({ page }) => {
  await mockApp(page);
  await page.goto('/log');
  await page.getByRole('link', { name: 'Log a catch' }).click();
  await page.locator('select.species').selectOption('bass');
  await page.locator('input.weight').fill('1.2');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL(/\/log$/);
  await expect(page.locator('ul.catches li')).toHaveCount(1);
  await expect(page.locator('ul.catches')).toContainText('bass (en)');
  await page.locator('ul.catches a').first().click();
  await expect(page.locator('input.weight')).toHaveValue('1.2');
});

test('a catch needs a species', async ({ page }) => {
  await mockApp(page);
  await page.goto('/log/new');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Choose a species.')).toBeVisible();
});

test('start a session from a spot, count fish, stop it; Today shows the open session', async ({ page }) => {
  await mockApp(page);
  await page.goto('/spots/a');
  await page.locator('a.start').click();
  await page.getByRole('button', { name: 'Start fishing here' }).click();
  await expect(page.getByText(/Fishing since/)).toBeVisible();
  await page.goto('/today');
  await expect(page.locator('.session-banner')).toBeVisible();
  await page.locator('.session-banner').click();
  await page.locator('input.count').fill('2');
  await page.getByRole('button', { name: 'Stop fishing' }).click();
  await expect(page.getByText(/Fishing since/)).toHaveCount(0);
  await page.goto('/stats');
  await expect(page.locator('main')).not.toContainText('No sessions or catches yet');
});

test('settings: knots change the wind on Today; Arabic turns the app right-to-left', async ({ page }) => {
  await mockApp(page);
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'knots' }).check();
  await page.goto('/today');
  await expect(page.locator('.tile').first()).toContainText('kn');
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'العربية' }).check();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
});

test('spot alerts: the row is collapsed and says alerts are Android only in the PWA', async ({ page }) => {
  await mockApp(page);
  await page.goto('/spots/a');
  const alert = page.locator('details', { has: page.locator('select.alert') });
  await alert.locator('summary').click();
  await expect(alert).toContainText(/Android/);
});
