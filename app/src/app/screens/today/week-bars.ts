import { Component, computed, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { tunisDate } from '../../format';
import type { RatedHour } from '../../score/rate';
import { bestWindows, starsFromPercentile } from '../../score/stars';

// One bar of "This week" (simple-ui §Today item 6).
export type DayBar = { key: string; time: string; stars: number | null; danger: boolean };

// Days in Tunis time, at most 7. A day is danger when it has no safe 3-hour window and some hour is
// dangerous (simple-ui §Safety display); otherwise its stars are those of its best safe window.
export function dayBars(rated: RatedHour[]): DayBar[] {
  const byDay = new Map<string, RatedHour[]>();
  for (const r of rated) {
    const key = tunisDate(r.time);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(r);
  }
  return [...byDay.entries()].slice(0, 7).map(([key, rows]) => {
    const anyDanger = rows.some((r) => r.dangerous);
    const safeRun = rows.some((_, i) => i + 3 <= rows.length && rows.slice(i, i + 3).every((r) => !r.dangerous));
    const best = bestWindows(rows.filter((r): r is RatedHour & { percentile: number } => r.percentile !== null), 1)[0];
    return { key, time: rows[0].time, danger: anyDanger && !safeRun, stars: best ? starsFromPercentile(best.percentile) : null };
  });
}

// Seven bars: height and colour from the day's best stars; best day highlighted; danger day hatched.
@Component({
  selector: 'app-week-bars',
  imports: [TranslatePipe],
  template: `
    <div class="week">
      @for (d of days(); track d.key; let i = $index) {
        <button type="button" class="d" [class.best]="i === best()" (click)="pick.emit(i)"
          [attr.aria-label]="label(d) + ': ' + (d.danger ? ('strip.danger' | translate) : d.stars ? d.stars + '/5' : '–')">
          <i class="bar" [class]="barClass(d)" [style.height.px]="d.danger ? 70 : (d.stars ?? 0) * 14"></i>
          <span class="l">{{ label(d) }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    .week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; align-items: end; height: 96px; }
    .d { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; height: 100%;
      border: 0; border-radius: var(--sb-radius-m); padding: 4px 0 6px; background: none; cursor: pointer; font: inherit; }
    .d.best { background: var(--sb-tertiary-container); }
    .bar { width: 18px; border-radius: 6px; }
    .l { font-size: 12px; font-weight: 500; color: var(--sb-on-surface-variant); }
    .d.best .l { color: var(--sb-on-surface); font-weight: 700; }
  `,
})
export class WeekBars {
  readonly days = input.required<DayBar[]>();
  readonly lang = input('en');
  readonly pick = output<number>();

  // The best day: most stars, first on ties; none when no day has stars.
  protected readonly best = computed(() => {
    let best = -1;
    this.days().forEach((d, i) => {
      if (!d.danger && d.stars && (best < 0 || d.stars > this.days()[best].stars!)) best = i;
    });
    return best;
  });

  protected barClass(d: DayBar) {
    return 'bar ' + (d.danger ? 'score-danger' : d.stars ? `score-${d.stars}` : 'score-none');
  }

  protected label(d: DayBar) {
    return new Intl.DateTimeFormat(this.lang(), { weekday: 'short', timeZone: 'Africa/Tunis' }).format(new Date(d.time));
  }
}
