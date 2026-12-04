import { Component, computed, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { formatTime, tunisDate } from '../format';
import { currentLang } from '../i18n';
import type { Hour } from '../score/model';
import type { NowRating } from './rate-now';
import { StarsRow } from './stars';

// The answer card (simple-ui §Today item 3, §Safety display, §Old data, §Verdict). One card, four states:
// danger, stale, stars, no stars. Used by Today, Day detail and Spot.
@Component({
  selector: 'app-answer-card',
  imports: [MatButtonModule, StarsRow, TranslatePipe],
  templateUrl: './answer-card.html',
  styleUrl: './answer-card.scss',
})
export class AnswerCard {
  private readonly translate = inject(TranslateService);
  readonly rating = input.required<NowRating>();
  readonly title = input.required<string>(); // translation key, e.g. answer.fishingNow
  readonly titleParams = input<Record<string, string>>({});
  readonly now = input.required<Hour>(); // the hour the danger values are read from

  protected readonly showWhy = signal(false);
  protected readonly danger = computed(() => this.rating().danger.level === 'danger');

  // The one caution line inside a non-danger card, most urgent first (simple-ui §Today item 3).
  protected readonly caution = computed(() => {
    const r = this.rating();
    if (r.danger.level === 'caution') return { key: 'answer.cautionSome', params: { hit: r.danger.hit, total: r.danger.total } };
    if (r.laterDanger) return { key: 'answer.dangerFrom', params: { time: this.time(r.laterDanger) } };
    if (r.wavesUnknown) return { key: 'danger.wavesUnknown', params: {} };
    return null;
  });

  // "today", "tomorrow" or the weekday of the next safe window, in Tunis time.
  protected readonly nextSafeDay = computed(() => {
    const next = this.rating().nextSafe;
    if (!next) return '';
    const days = Math.round((Date.parse(tunisDate(next)) - Date.parse(tunisDate(this.now().time))) / 86_400_000);
    if (days === 0) return this.translate.instant('answer.today');
    if (days === 1) return this.translate.instant('answer.tomorrow');
    return new Intl.DateTimeFormat(currentLang(this.translate), { weekday: 'long', timeZone: 'Africa/Tunis' }).format(new Date(next));
  });

  protected time(iso: string) {
    return formatTime(iso, currentLang(this.translate));
  }
}
