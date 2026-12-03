import { Component, type OnInit, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Catch, TECHNIQUES, catchProblems, getCatch, keptThatDayG, listCatches, newCatch, saveCatch } from '../../data/catches';
import { getPlace } from '../../data/location';
import { openSession } from '../../data/sessions';
import { MAX_PHOTOS, addPhoto, photoUrl } from '../../data/photos';
import { loadStatic } from '../../data/static-data';
import { fromTunisInput, toTunisInput } from '../../format';
import { type Lang, currentLang } from '../../i18n';
import type { Species } from '../../score/model';

// S-31 Catch editor, with up to 4 photos, without visibility (no accounts). Routes /log/new, /log/:id.
@Component({
  selector: 'app-catch-editor',
  imports: [MatButtonModule, TranslatePipe],
  templateUrl: './catch-editor.html',
  styleUrl: './catch-editor.scss',
})
export class CatchEditor implements OnInit {
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  readonly id = input<string>(); // from the route; empty = new catch

  protected readonly techniques = TECHNIQUES;
  protected readonly species = signal<Species[]>([]);
  protected readonly draft = signal<Catch>(newCatch());
  protected readonly errors = signal<string[]>([]);
  private readonly others = signal<Catch[]>([]); // the rest of the log, for the daily limit
  protected readonly maxPhotos = MAX_PHOTOS;
  protected readonly photoSrc = signal<Record<string, string>>({}); // path → what <img> shows

  ngOnInit() {
    this.load();
  }

  async load(): Promise<void> {
    const [species, existing, all] = await Promise.all([loadStatic<Species[]>('species'), this.id() ? getCatch(this.id()!) : undefined, listCatches()]);
    this.species.set(species ?? []);
    if (existing) this.draft.set(existing);
    this.others.set(all.filter((c) => c.id !== this.draft().id));
    await this.showPhotos();
  }

  protected async takePhoto(source: 'camera' | 'gallery') {
    try {
      const path = await addPhoto(this.draft().id, source);
      this.set({ photoPaths: [...this.draft().photoPaths, path] });
      const src = await photoUrl(path);
      this.photoSrc.update((m) => ({ ...m, [path]: src }));
    } catch {
      // cancelled or permission refused: nothing to do
    }
  }

  // Only the path leaves the catch; the file is deleted with the catch (or stays until then).
  protected removePhoto(path: string) {
    this.set({ photoPaths: this.draft().photoPaths.filter((p) => p !== path) });
  }

  private async showPhotos() {
    const entries = await Promise.all(this.draft().photoPaths.map(async (p) => [p, await photoUrl(p)] as const));
    this.photoSrc.set(Object.fromEntries(entries));
  }

  protected warnings() {
    const c = this.draft();
    return catchProblems(c, this.species(), new Date(), keptThatDayG(this.others(), c.time)).warnings;
  }

  protected set(patch: Partial<Catch>) {
    this.draft.update((c) => ({ ...c, ...patch }));
  }

  // Inputs in the units people use (kg, cm); stored in grams and millimetres.
  protected setNumber(field: 'weightG' | 'lengthMm', value: string, factor: number) {
    this.set({ [field]: value === '' ? null : Math.round(Number(value) * factor) });
  }

  protected setTime(value: string) {
    if (value) this.set({ time: fromTunisInput(value) });
  }

  async save(): Promise<void> {
    let c = this.draft();
    const { errors } = catchProblems(c, this.species(), new Date());
    this.errors.set(errors);
    if (errors.length) return;
    // The position is private; it is taken from GPS or the saved governorate when none was given.
    // A catch logged while a session is open belongs to it, and is caught where the session is.
    const session = !this.id() && c.sessionId === null ? await openSession() : null; // new catches only
    if (session) c = { ...c, sessionId: session.id, spotId: c.spotId ?? session.spotId, lat: c.lat ?? session.lat, lon: c.lon ?? session.lon };
    if (c.lat === null) {
      const place = await getPlace();
      if (place) c = { ...c, lat: place.lat, lon: place.lon };
    }
    await saveCatch(c);
    await this.router.navigate(['/log']);
  }

  protected speciesName(s: Species) {
    return s.names[currentLang(this.translate)];
  }
  protected localTime() {
    return toTunisInput(this.draft().time);
  }
  protected kg() {
    return this.draft().weightG === null ? '' : this.draft().weightG! / 1000;
  }
  protected cm() {
    return this.draft().lengthMm === null ? '' : this.draft().lengthMm! / 10;
  }
}
