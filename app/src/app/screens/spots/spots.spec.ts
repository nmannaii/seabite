import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { db } from '../../data/db';
import { SpotsScreen } from './spots';

describe('Spots map screen', () => {
  beforeEach(async () => {
    vi.stubGlobal('fetch', async () => new Response('', { status: 404 }));
    await db.staticFiles.clear();
  });

  it('shows the data credits and the number of spots', async () => {
    await db.staticFiles.put({
      name: 'spots', version: 't',
      data: [{ id: 'a', names: { en: 'A', fr: 'A', ar: 'A' }, lat: 36.85, lon: 11.1, structure: 'pier', shoreNormalDeg: 90, depth50m: -5, governorate: 'nabeul', cellId: 'x', staticScore: 0.5, restricted: false, source: 'osm' }],
    });
    TestBed.configureTestingModule({ imports: [SpotsScreen], providers: [provideI18n(), provideRouter([])] });
    await applyLanguage('en', TestBed.inject(TranslateService));
    const fixture = TestBed.createComponent(SpotsScreen);
    await fixture.componentInstance.loaded;
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.attribution')?.textContent).toContain('OpenStreetMap');
    expect(el.textContent).toContain('Spots: 1');
  });
});
