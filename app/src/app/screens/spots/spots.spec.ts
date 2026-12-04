import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { setSetting } from '../../data/settings';
import { seedStatic, spot, stubOpenMeteo } from '../../testing/seed';
import forecast from '../../data/fixtures/forecast-kelibia.json';
import marine from '../../data/fixtures/marine-kelibia.json';
import { SpotsScreen } from './spots';

async function render() {
  TestBed.configureTestingModule({ imports: [SpotsScreen], providers: [provideI18n(), provideRouter([])] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(SpotsScreen);
  await fixture.componentInstance.loaded;
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
}

describe('Spots screen', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    stubOpenMeteo();
    await setSetting('place', 'nabeul'); // Kélibia, 36.85 N 11.10 E
    await seedStatic([spot('a', 36.86, 11.1), spot('b', 36.9, 11.1), spot('mpa', 36.86, 11.11, { restricted: true })]);
  });

  it('shows the data credits under the list', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    expect(el.querySelector('.sheet .foot')?.textContent).toContain('OpenStreetMap');
  });

  it('lists the nearby open spots, best first, linking to their page', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    const items = [...el.querySelectorAll('.ranked li')];
    expect(items.map((li) => li.querySelector('.name')?.textContent?.trim())).toEqual(['Spot a', 'Spot b']);
    expect(items[0].querySelector('a')?.getAttribute('href')).toBe('/spots/a');
    expect(el.textContent).toContain('From open data — not checked on site');
  });

  // simple-ui §Map: the map list is the 25 km nearby list; no day or radius chips
  it('has no day or radius chips and titles the list "Best near you today"', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    expect(el.querySelector('mat-chip-option')).toBeNull();
    expect(el.querySelector('.sheet h2')?.textContent).toContain('Best near you today');
    expect(el.textContent).toContain('within 25 km');
  });

  it('lists a spot with no safe window today last, labelled "Danger"', async () => {
    const stormy = structuredClone(forecast);
    stormy.hourly.wind_gusts_10m = stormy.hourly.wind_gusts_10m.map(() => 60);
    const calm = structuredClone(forecast);
    calm.hourly.wind_gusts_10m = calm.hourly.wind_gusts_10m.map((g) => Math.min(g, 40));
    vi.stubGlobal('fetch', async (url: string) =>
      url.includes('marine-api') ? new Response(JSON.stringify(marine))
        : url.includes('latitude=36.95') ? new Response(JSON.stringify(stormy))
        : url.includes('api.open-meteo.com') ? new Response(JSON.stringify(calm))
        : new Response('', { status: 404 }));
    await seedStatic([spot('storm', 36.86, 11.1, { cellId: '36.95_11.05' }), spot('a', 36.9, 11.1)]);
    const el = (await render()).nativeElement as HTMLElement;
    const items = [...el.querySelectorAll('.ranked li')];
    expect(items.map((li) => li.querySelector('.name')?.textContent?.trim())).toEqual(['Spot a', 'Spot storm']);
    expect(items[1].textContent).toContain('Danger');
    expect(items[0].textContent).not.toContain('Danger');
  });

  it('keeps the list when the map cannot load (no WebGL in tests)', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    expect(el.querySelectorAll('.ranked li').length).toBe(2);
  });
});
