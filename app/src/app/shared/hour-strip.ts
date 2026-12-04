import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { type WindUnit, formatTime } from '../format';
import type { Hour } from '../score/model';
import type { RatedHour } from '../score/rate';
import { MAX_GUST_KMH } from '../score/safety';

// One hour of the strip (simple-ui §Today item 5).
export type StripHour = { time: string; stars: number | null; danger: boolean; windKmh: number; gustKmh: number; hsM: number | null };

// The global .score-* class for a cell, bar or dot (styles.scss, simple-ui §Principles 2).
export function scoreClass(danger: boolean, stars: number | null): string {
  return danger ? 'score-danger' : stars ? `score-${stars}` : 'score-none';
}

// Up to 24 strip hours from index `from`, from the forecast and its rated hours (same length, same order).
export function stripHours(hours: Hour[], rated: RatedHour[], from: number, count = 24): StripHour[] {
  return hours.slice(from, from + count).map((h, k) => ({
    time: h.time, windKmh: h.windKmh, gustKmh: h.gustKmh, hsM: h.hsM,
    stars: rated[from + k]?.stars ?? null,
    danger: rated[from + k]?.dangerous ?? false,
  }));
}

// Hour strip: colour first, numbers under it. 1-hour columns, eight in view, scrolls sideways.
// Used by Today, Day detail and Spot (simple-ui §Constraints). Numbers keep dir="ltr" in Arabic.
@Component({
  selector: 'app-hour-strip',
  imports: [TranslatePipe],
  template: `
    <div class="scroll">
      <div class="strip" [style.grid-template-columns]="columns()">
        <span></span>
        @for (h of hours(); track h.time; let first = $first) {
          <span class="t" [class.now]="first && nowFirst()" dir="ltr">{{ first && nowFirst() ? ('strip.now' | translate) : hourOf(h.time) }}</span>
        }
        <span class="k">{{ 'strip.fish' | translate }}</span>
        @for (h of hours(); track h.time) {
          <i class="cell" [class]="scoreClass(h.danger, h.stars)" [attr.aria-label]="h.danger ? ('strip.danger' | translate) : h.stars ? h.stars + '/5' : '–'"></i>
        }
        <span class="k">{{ (anyDanger() ? 'strip.gusts' : 'strip.wind') | translate }}</span>
        @for (h of hours(); track h.time) {
          @let v = anyDanger() ? h.gustKmh : h.windKmh;
          <span class="n" dir="ltr" [class.bad]="h.gustKmh > maxGust && anyDanger()">{{ speed(v) }}</span>
        }
        <span class="k">{{ 'strip.waves' | translate }}</span>
        @for (h of hours(); track h.time) {
          <span class="n" dir="ltr">{{ h.hsM === null ? '–' : h.hsM.toFixed(1) }}</span>
        }
      </div>
    </div>
    @if (anyDanger()) {
      <div class="legend"><i class="score-danger"></i>{{ 'strip.dangerLegend' | translate }}</div>
    }
  `,
  styles: `
    .scroll { overflow-x: auto; }
    .strip { display: grid; row-gap: 4px; align-items: center; }
    .k { font-size: 11px; line-height: 16px; color: var(--sb-on-surface-variant); position: sticky; inset-inline-start: 0; background: var(--sb-surface); }
    .t { font-size: 12px; text-align: center; color: var(--sb-on-surface-variant); font-variant-numeric: tabular-nums; }
    .t.now { color: var(--sb-on-surface); font-weight: 700; }
    .cell { height: 24px; border-inline-end: 1px solid var(--sb-surface); }
    .n { font-size: 13px; line-height: 20px; text-align: center; font-variant-numeric: tabular-nums; }
    .n.bad { color: var(--sb-error); font-weight: 700; }
    .legend { display: flex; align-items: center; gap: 4px; margin-top: 6px; font-size: 11px; color: var(--sb-on-surface-variant); }
    .legend i { width: 10px; height: 10px; }
  `,
})
export class HourStrip {
  readonly hours = input.required<StripHour[]>();
  readonly windUnit = input<WindUnit>('kmh');
  readonly nowFirst = input(false); // first column reads "Now" (Today, Spot), not an hour (Day detail)

  protected readonly maxGust = MAX_GUST_KMH;
  protected readonly scoreClass = scoreClass;
  protected readonly anyDanger = computed(() => this.hours().some((h) => h.danger));
  // Label column, then one column per hour; about eight hours fit on a phone, the rest scroll.
  protected readonly columns = computed(() => `44px repeat(${this.hours().length}, minmax(36px, 1fr))`);

  protected hourOf(iso: string) {
    return formatTime(iso, 'en').slice(0, 2);
  }

  protected speed(kmh: number) {
    return Math.round(this.windUnit() === 'kn' ? kmh / 1.852 : kmh);
  }
}
