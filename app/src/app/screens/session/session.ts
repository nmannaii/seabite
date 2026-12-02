import { Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { db } from '../../data/db';
import { getPlace } from '../../data/location';
import { type Session, addPastSession, openSession, startSession, stopSession } from '../../data/sessions';
import { formatTime } from '../../format';
import { currentLang } from '../../i18n';

// /session (plan Task 26): the open session with Stop, or Start here and the "add a past session" form.
// Reached from the Today banner, the spot page (?spot=&lat=&lon=) and the Log screen.
@Component({
  selector: 'app-session',
  imports: [MatButtonModule, TranslatePipe],
  templateUrl: './session.html',
  styleUrl: './session.scss',
})
export class SessionScreen {
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  // From the spot page: fish at this spot. Otherwise the current place (GPS or saved governorate).
  readonly spot = input<string>();
  readonly lat = input<string>();
  readonly lon = input<string>();

  protected readonly open = signal<Session | null>(null);
  protected readonly catchCount = signal(0);
  protected readonly error = signal<string | null>(null); // translation key
  readonly loaded = this.load();

  private async load() {
    const open = await openSession();
    this.open.set(open);
    // Prefill with the catches logged during this session; the person can correct it.
    if (open) this.catchCount.set(await db.catches.where({ sessionId: open.id }).count().catch(() => 0));
  }

  private async where() {
    if (this.lat() && this.lon()) return { lat: Number(this.lat()), lon: Number(this.lon()), spotId: this.spot() ?? null };
    const place = await getPlace();
    return place ? { lat: place.lat, lon: place.lon, spotId: null } : null;
  }

  async start(): Promise<void> {
    const where = await this.where();
    if (!where) {
      this.error.set('session.noPlace');
      return;
    }
    try {
      this.open.set(await startSession(where));
      this.error.set(null);
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }

  async stop(): Promise<void> {
    const open = this.open();
    if (!open) return;
    await stopSession(open.id, this.catchCount());
    this.open.set(null);
    await this.router.navigate(['/log']);
  }

  // Times come from <input type="datetime-local"> (the phone's own time).
  async addPast(start: string, end: string, catchCount: number): Promise<void> {
    const where = await this.where();
    if (!where || !start || !end) {
      this.error.set(where ? 'session.endBeforeStart' : 'session.noPlace');
      return;
    }
    try {
      await addPastSession({
        start: new Date(start).toISOString(), end: new Date(end).toISOString(), lat: where.lat, lon: where.lon,
        spotId: where.spotId, group: null, catchCount,
      });
      this.error.set(null);
      await this.router.navigate(['/log']);
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }

  protected time(iso: string) {
    return formatTime(iso, currentLang(this.translate));
  }
}
