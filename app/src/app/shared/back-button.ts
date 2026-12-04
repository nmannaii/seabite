import { Component, inject, input } from '@angular/core';
import { Location } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

// Back arrow of a screen opened from another (Spot, Day detail; simple-ui §Spot "Top bar: back, name").
// Opened from a link with no screen before it in the app: goes to `fallback` instead of leaving the app.
@Component({
  selector: 'app-back-button',
  imports: [MatButtonModule, TranslatePipe],
  template: `
    <button mat-icon-button type="button" (click)="back()" [attr.aria-label]="'nav.back' | translate">
      <span class="material-symbols-rounded" aria-hidden="true">arrow_back</span>
    </button>
  `,
  // The arrow points the way you came: right in Arabic.
  styles: `:host-context([dir='rtl']) span { transform: scaleX(-1); }`,
})
export class BackButton {
  private readonly location = inject(Location);
  private readonly router = inject(Router);
  readonly fallback = input('/today');

  protected back() {
    // The router numbers its navigations; 1 means this screen was the first one.
    if ((history.state?.navigationId ?? 1) > 1) this.location.back();
    else this.router.navigateByUrl(this.fallback());
  }
}
