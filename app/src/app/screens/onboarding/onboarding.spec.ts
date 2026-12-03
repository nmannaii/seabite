import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { getSetting, setSetting } from '../../data/settings';
import { onboardedGuard } from './first-run';
import { OnboardingScreen } from './onboarding';

async function render() {
  TestBed.configureTestingModule({ imports: [OnboardingScreen], providers: [provideI18n(), provideRouter([{ path: '**', children: [] }])] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(OnboardingScreen);
  await fixture.componentInstance.loaded;
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  // Clicks a button by its text, then lets the screen settle.
  const click = async (text: string) => {
    const button = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(text));
    if (!button) throw new Error(`no button "${text}" in: ${el.textContent}`);
    button.click();
    await vi.waitFor(() => expect(fixture.componentInstance.busy()).toBe(false));
    fixture.detectChanges();
  };
  return { fixture, el, click };
}

describe('Onboarding (spec 09 S-02, without the account step)', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    await setSetting('onboarded', false);
  });

  it('first launch is sent to /welcome, and not once onboarded', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const guard = () => TestBed.runInInjectionContext(() => onboardedGuard());
    expect(TestBed.inject(Router).serializeUrl((await guard()) as never)).toBe('/welcome');
    await setSetting('onboarded', true);
    expect(await guard()).toBe(true);
  });

  it('starts with the language step, and French applies at once', async () => {
    const { el, click } = await render();
    expect(el.querySelector('h1')?.textContent).toContain('Language');
    await click('Français');
    expect(await getSetting('lang', 'en')).toBe('fr');
    expect(el.querySelector('h1')?.textContent).toContain('Langue');
  });

  it('the safety charter must be accepted to continue', async () => {
    const { el, click } = await render();
    await click('Next');
    expect(el.querySelector('h1')?.textContent).toContain('Safety first');
    expect([...el.querySelectorAll('button')].some((b) => b.textContent?.includes('Skip'))).toBe(false);
    await click('I understand');
    expect(await getSetting<string | null>('charterAcceptedAt', null)).not.toBeNull();
    expect(el.querySelector('h1')?.textContent).toContain('Where do you fish');
  });

  it('refusing location leads to the governorate list, and the choice is saved', async () => {
    const { fixture, el, click } = await render();
    await click('Next');
    await click('I understand');
    await click('Use my location'); // jsdom has no geolocation: same as refused
    const select = el.querySelector('select.governorate') as HTMLSelectElement;
    select.value = 'sfax';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await click('Next');
    expect(await getSetting('place', null)).toBe('sfax');
    expect(el.querySelector('h1')?.textContent).toContain('Already used Seabite');
  });

  it('on the play build the last step offers to restore from Google Drive; Finish ends onboarding', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.stubGlobal('fetch', async () => Response.json({ store: 'play' }));
    const { el, click } = await render();
    await click('Next');
    await click('I understand');
    await click('Skip');
    expect(el.textContent).toContain('Restore from Google Drive');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await click('Finish');
    expect(await getSetting('onboarded', false)).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/today');
  });
});
