import { Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { formatTime } from '../format';
import type { Lang } from '../i18n';
import type { NowRating } from './rate-now';
import { StarsRow } from './stars';

// Danger banner, "fishing now" stars card and best windows (spec 09 S-10 items 2, 4, 5).
@Component({
  selector: 'app-now-rating',
  imports: [MatButtonModule, StarsRow, TranslatePipe],
  templateUrl: './now-rating.html',
  styleUrl: './now-rating.scss',
})
export class NowRatingCard {
  private readonly translate = inject(TranslateService);
  readonly rating = input.required<NowRating>();
  protected readonly showWhy = signal(false);

  protected time(iso: string) {
    return formatTime(iso, (this.translate.getCurrentLang() ?? 'en') as Lang);
  }
}
