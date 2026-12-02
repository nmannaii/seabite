import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { getSetting } from '../../data/settings';
import { SettingsScreen } from './settings';

async function render() {
  TestBed.configureTestingModule({ imports: [SettingsScreen], providers: [provideI18n()] });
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
});
