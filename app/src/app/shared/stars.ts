import { Component, computed, input } from '@angular/core';

// 1–5 stars, filled up to `count` (used by Today and Forecast).
@Component({
  selector: 'app-stars',
  template: `
    <span class="row" role="img" [attr.aria-label]="count() + '/5'">
      @for (on of row(); track $index) {
        <span class="material-symbols-rounded" [class.on]="on" [style.font-size.px]="size()" aria-hidden="true">star</span>
      }
    </span>
  `,
  styles: `
    .row { display: inline-flex; gap: 2px; }
    .material-symbols-rounded { color: var(--sb-score-2); } /* design/README: off stars */
    .on { color: var(--sb-score-5); font-variation-settings: 'FILL' 1; } /* sand, the top score colour */
  `,
})
export class StarsRow {
  readonly count = input.required<number>();
  readonly size = input(16);
  protected readonly row = computed(() => [1, 2, 3, 4, 5].map((n) => n <= this.count()));
}
