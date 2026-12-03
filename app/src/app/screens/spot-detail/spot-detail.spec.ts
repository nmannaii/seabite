import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BackgroundRunner } from '@capacitor/background-runner';
import { Capacitor } from '@capacitor/core';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { alertFor } from '../../data/alerts';
import { db } from '../../data/db';
import { seedStatic, spot, stubOpenMeteo } from '../../testing/seed';
import { SpotDetailScreen } from './spot-detail';

vi.mock('@capacitor/background-runner', () => ({
  BackgroundRunner: { dispatchEvent: vi.fn(async () => undefined), requestPermissions: vi.fn(async () => ({ notifications: 'granted' })) },
}));

async function render(id: string) {
  TestBed.configureTestingModule({ imports: [SpotDetailScreen], providers: [provideI18n(), provideRouter([])] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(SpotDetailScreen);
  fixture.componentRef.setInput('id', id);
  await fixture.componentInstance.load();
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('Spot detail', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    stubOpenMeteo();
    await seedStatic([spot('a', 36.86, 11.1), spot('mpa', 36.86, 11.11, { restricted: true })]);
  });

  it('shows name, open-data label, depth, orientation, stars and a navigate link', async () => {
    const el = await render('a');
    expect(el.querySelector('h1')?.textContent).toContain('Spot a');
    expect(el.textContent).toContain('From open data — not checked on site');
    expect(el.textContent).toContain('6.5 m');
    expect(el.textContent).toContain('Faces east');
    expect(el.querySelector('.stars')).not.toBeNull();
    expect(el.querySelector('a.navigate')?.getAttribute('href')).toBe('geo:36.86,11.1?q=36.86,11.1(Spot%20a)');
  });

  it('a spot in a protected area says no fishing and shows no stars', async () => {
    const el = await render('mpa');
    expect(el.textContent).toContain('Protected area — fishing not allowed');
    expect(el.querySelector('.stars')).toBeNull();
  });

  it('an unknown id says the spot was not found', async () => {
    const el = await render('nope');
    expect(el.textContent).toContain('Spot not found');
  });
});

describe('Spot detail: correction', () => {
  beforeEach(async () => {
    vi.unstubAllGlobals();
    stubOpenMeteo();
    await seedStatic([spot('a', 36.86, 11.1)]);
  });

  it('links to a pre-filled GitHub issue', async () => {
    const el = await render('a');
    const link = [...el.querySelectorAll('a')].find((a) => a.textContent?.includes('Suggest a correction'));
    expect(link?.getAttribute('href')).toContain('spot_id=a');
  });

  it('saves the spot with an alert for 4 stars and more, and removes it', async () => {
    await db.alerts.clear();
    const el = await render('a');
    const select = el.querySelector('select.alert') as HTMLSelectElement;
    select.value = '4';
    select.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => expect(await alertFor('a')).toMatchObject({ spotId: 'a', minStars: 4 }));
    select.value = '0';
    select.dispatchEvent(new Event('change'));
    await vi.waitFor(async () => expect(await alertFor('a')).toBeNull());
  });

  it('on Android, refusing notifications does not save the alert and says why', async () => {
    await db.alerts.clear();
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.mocked(BackgroundRunner.requestPermissions).mockResolvedValueOnce({ notifications: 'denied' } as never);
    const el = await render('a');
    const select = el.querySelector('select.alert') as HTMLSelectElement;
    select.value = '4';
    select.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(el.textContent).toContain('Notifications are off'));
    expect(await alertFor('a')).toBeNull();
    expect(select.value).toBe('0');
  });
});
