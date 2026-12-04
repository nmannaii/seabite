import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../i18n';
import type { Hour } from '../score/model';
import { AnswerCard } from './answer-card';
import type { NowRating } from './rate-now';

// 09:00 in Tunis on Saturday 5 December 2026
const now: Hour = {
  time: '2026-12-05T08:00:00Z', windKmh: 38, gustKmh: 52, windFromDeg: 315, cloudPct: 0, pressureHpa: 1010, weatherCode: 0,
  hsM: 2.1, periodS: 9, peakPeriodS: 9, sstC: 18, currentKmh: 0, seaLevelM: 0,
};
const calm: NowRating = {
  danger: { level: 'none', hit: 0, total: 51, causes: [] },
  stars: { count: 4, labelKey: 'stars.4', confidence: 'high', why: ['why.dusk.up'] },
  windows: [{ start: '2026-12-05T16:00:00Z', end: '2026-12-05T18:30:00Z', stars: 4 }],
  wavesUnknown: false, laterDanger: null, nextSafe: null, stale: false,
};
const danger: NowRating = {
  ...calm, stars: null, windows: [],
  danger: { level: 'danger', hit: 44, total: 51, causes: ['gust', 'waves'] },
  nextSafe: '2026-12-06T08:00:00Z', // 09:00 tomorrow
};

async function render(rating: NowRating) {
  TestBed.configureTestingModule({ imports: [AnswerCard], providers: [provideI18n()] });
  await applyLanguage('en', TestBed.inject(TranslateService));
  const fixture = TestBed.createComponent(AnswerCard);
  fixture.componentRef.setInput('rating', rating);
  fixture.componentRef.setInput('title', 'answer.fishingNow');
  fixture.componentRef.setInput('now', now);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('AnswerCard', () => {
  it('shows danger with the values, the ensemble count and the next safe window, and no stars', async () => {
    const el = await render(danger);
    expect(el.querySelector('.answer.danger')?.getAttribute('role')).toBe('alert');
    const text = el.textContent!;
    expect(text).toContain("Don't fish now");
    expect(text).toContain('Gusts 52 km/h');
    expect(text).toContain('Waves 2.1 m');
    expect(text).toContain('44 of 51 forecasts say dangerous');
    expect(text).toContain('Calmer tomorrow from 09:00');
    expect(el.querySelector('app-stars')).toBeNull();
  });

  it('says so when no safe time is in the forecast', async () => {
    const el = await render({ ...danger, nextSafe: null });
    expect(el.textContent).toContain('No safe time in the forecast');
  });

  it('shows the stars label, the stars and the best window', async () => {
    const el = await render(calm);
    expect(el.querySelector('.answer.good')).not.toBeNull();
    expect(el.textContent).toContain('Better than usual');
    expect(el.querySelectorAll('app-stars .on').length).toBe(4);
    expect(el.textContent).toContain('Best 17:00 – 19:30');
    expect(el.textContent).not.toContain('Low confidence');
  });

  it('says the forecast is too old instead of showing stars (simple-ui §Old data)', async () => {
    const el = await render({ ...calm, stars: null, windows: [], stale: true });
    expect(el.textContent).toContain('No recent forecast');
    expect(el.querySelector('app-stars')).toBeNull();
  });

  // Review Focus 3: never empty, never a made-up "Calm sea"
  it('says stars are not ready when the area has none', async () => {
    const el = await render({ ...calm, stars: null, windows: [] });
    expect(el.textContent).toContain('Stars not ready for this area');
    expect(el.textContent).not.toContain('Calm');
  });

  it('adds a caution line for later danger today, for ensemble caution, and for unknown waves', async () => {
    expect((await render({ ...calm, laterDanger: '2026-12-05T14:00:00Z' })).textContent).toContain('Dangerous from 15:00');
    TestBed.resetTestingModule();
    expect((await render({ ...calm, danger: { level: 'caution', hit: 8, total: 51, causes: [] } })).textContent).toContain('8 of 51 forecasts');
    TestBed.resetTestingModule();
    expect((await render({ ...calm, wavesUnknown: true })).textContent).toContain('No wave data');
  });

  it('says "Low confidence" only when confidence is low', async () => {
    const el = await render({ ...calm, stars: { ...calm.stars!, confidence: 'low' } });
    expect(el.textContent).toContain('Low confidence');
  });
});
