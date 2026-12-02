import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { setSetting } from '../../data/settings';
import { seedStatic, spot, stubOpenMeteo } from '../../testing/seed';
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

  it('shows the data credits and the number of spots', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    expect(el.querySelector('.attribution')?.textContent).toContain('OpenStreetMap');
    expect(el.textContent).toContain('Spots: 3');
  });

  it('lists the nearby open spots, best first, linking to their page', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    const items = [...el.querySelectorAll('.ranked li')];
    expect(items.map((li) => li.querySelector('.name')?.textContent?.trim())).toEqual(['Spot a', 'Spot b']);
    expect(items[0].querySelector('a')?.getAttribute('href')).toBe('/spots/a');
    expect(el.textContent).toContain('From open data — not checked on site');
  });

  it('a smaller radius drops the farther spot', async () => {
    const fixture = await render();
    await fixture.componentInstance.setRadius(5);
    fixture.detectChanges();
    const names = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.ranked .name')].map((n) => n.textContent?.trim());
    expect(names).toEqual(['Spot a']);
  });
});
