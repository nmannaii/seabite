import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { getSetting } from '../../data/settings';
import { listAlerts, saveAlert } from '../../data/alerts';
import { seedStatic, spot } from '../../testing/seed';
import { SettingsScreen } from './settings';

async function render() {
  TestBed.configureTestingModule({ imports: [SettingsScreen], providers: [provideI18n(), provideRouter([])] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(SettingsScreen);
  await fixture.componentInstance.loaded;
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
}

describe('Settings', () => {
  it('has the offline maps section with Wi-Fi only on by default', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    expect(el.textContent).toContain('Offline maps');
    expect(el.textContent).toContain('Not downloaded');
    expect(el.querySelector('.wifi-only [role="switch"]')?.getAttribute('aria-checked')).toBe('true');
  });

  it('saves the wind unit', async () => {
    const fixture = await render();
    const knots = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.wind-unit input')].find((i) => (i as HTMLInputElement).value === 'kn') as HTMLInputElement;
    knots.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(await getSetting('windUnit', 'kmh')).toBe('kn');
  });

  it('lists saved spots with their alert and removes one', async () => {
    await seedStatic([spot('a', 36.86, 11.1)]);
    await saveAlert({ spotId: 'a', minStars: 4, days: null });
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    const row = el.querySelector('.saved li')!;
    expect(row.textContent).toContain('Spot a');
    expect(row.textContent).toContain('from 4 stars');
    (row.querySelector('button') as HTMLButtonElement).click();
    await vi.waitFor(async () => expect(await listAlerts()).toEqual([]));
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('No saved spots yet');
    });
  });
});
