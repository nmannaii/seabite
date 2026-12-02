import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { applyLanguage, provideI18n } from '../../i18n';
import { type Catch, newCatch } from '../../data/catches';
import { db } from '../../data/db';
import type { Session } from '../../data/sessions';
import { StatsScreen, computeStats } from './stats';

const session = (start: string, hours: number, catchCount: number): Session => ({
  id: crypto.randomUUID(), start, end: new Date(Date.parse(start) + hours * 3_600_000).toISOString(),
  lat: 36.85, lon: 11.1, spotId: null, cellId: '36.85_11.15', group: null, catchCount, updatedAt: start,
});
const fish = (speciesId: string, time: string, weightG: number | null, count = 1): Catch => ({ ...newCatch(), speciesId, time, weightG, count });

describe('personal stats', () => {
  it('counts catches, species, weight, months and catch per hour', () => {
    const sessions = [session('2026-06-01T05:00:00Z', 2, 1), session('2026-06-08T05:00:00Z', 3, 2), session('2026-07-01T05:00:00Z', 1, 0)];
    const catches = [fish('bass', '2026-06-01T06:00:00Z', 1200), fish('bass', '2026-06-08T06:00:00Z', 800, 2), fish('bream', '2026-07-01T06:00:00Z', null)];
    const s = computeStats(catches, sessions);
    expect(s.catchPerHour).toBe(0.5);
    expect(s.totals).toEqual({ catches: 4, species: 2, kg: 2 }); // a row's weight is the weight of the whole row
    expect(s.bySpecies).toEqual([{ speciesId: 'bass', count: 3 }, { speciesId: 'bream', count: 1 }]);
    expect(s.byMonth[5]).toBe(3);
    expect(s.byMonth[6]).toBe(1);
  });

  it('has no catch rate without sessions', () => {
    expect(computeStats([], []).catchPerHour).toBeNull();
  });

  it('the screen says when there is nothing yet', async () => {
    await db.catches.clear();
    await db.sessions.clear();
    TestBed.configureTestingModule({ imports: [StatsScreen], providers: [provideI18n(), provideRouter([])] });
    await applyLanguage('en', TestBed.inject(TranslateService));
    const fixture = TestBed.createComponent(StatsScreen);
    await fixture.componentInstance.loaded;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No sessions or catches yet');
  });
});
