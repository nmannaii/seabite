import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { provideI18n } from './i18n';
import { setSetting } from './data/settings';

// First, before any test finishes onboarding: the guard remembers "onboarded" for the app's lifetime.
describe('First run', () => {
  beforeEach(async () => {
    await setSetting('onboarded', false);
    await TestBed.configureTestingModule({ imports: [App], providers: [provideRouter(routes), provideI18n()] }).compileComponents();
  });

  it('first run opens the welcome screen without the bottom bar', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/spots');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/welcome');
    expect(fixture.nativeElement.querySelector('app-onboarding')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('nav')).toBeNull();
  });
});

describe('App shell', () => {
  beforeEach(async () => {
    await setSetting('onboarded', true);
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideI18n()],
    }).compileComponents();
  });

  it('shows four navigation destinations', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    // read the label span only: the Material Symbols icon puts its name ("partly_cloudy_day") in the link text
    const labels = [...fixture.nativeElement.querySelectorAll('nav a .label')].map((a: HTMLElement) => a.textContent!.trim());
    expect(labels).toEqual(['Today', 'Spots', 'Log', 'Settings']);
  });

  it('opens the Spots screen', async () => {
    await TestBed.inject(Router).navigateByUrl('/spots');
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-spots')).not.toBeNull();
  });
});
