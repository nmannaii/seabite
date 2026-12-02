import { Component, computed, input } from '@angular/core';

// A plain SVG bar chart of one day's hourly percentile (0–100). No chart library: 24 bars are enough.
// Bars are drawn left to right in time; under <html dir="rtl"> the whole chart is mirrored by CSS,
// so Arabic reads the hours right to left like the table.
@Component({
  selector: 'app-hour-chart',
  template: `
    <svg viewBox="0 0 240 64" preserveAspectRatio="none" role="img" [attr.aria-label]="label()">
      @for (b of bars(); track $index) {
        <rect [attr.x]="b.x" [attr.y]="b.y" width="8" [attr.height]="b.h" rx="2" [class.danger]="b.danger" />
      }
    </svg>
  `,
  styles: `
    svg { width: 100%; height: 64px; display: block; }
    :host-context([dir='rtl']) svg { transform: scaleX(-1); }
    rect { fill: var(--sb-primary); }
    rect.danger { fill: var(--sb-error); }
  `,
})
export class HourChart {
  readonly hours = input.required<{ percentile: number | null; dangerous: boolean }[]>();
  readonly label = input('');

  protected readonly bars = computed(() =>
    this.hours().map((h, i) => {
      const height = h.dangerous ? 64 : Math.max(2, ((h.percentile ?? 0) / 100) * 64);
      return { x: i * 10 + 1, y: 64 - height, h: height, danger: h.dangerous };
    }),
  );
}
