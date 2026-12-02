import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Catch, listCatches } from '../../data/catches';
import { loadStatic } from '../../data/static-data';
import type { Lang } from '../../i18n';
import type { Species } from '../../score/model';

// S-30 Log: the catch list, newest first. Private, on this phone only.
@Component({
  selector: 'app-log',
  imports: [MatButtonModule, RouterLink, TranslatePipe],
  templateUrl: './log.html',
  styleUrl: './log.scss',
})
export class LogScreen {
  private readonly translate = inject(TranslateService);
  protected readonly catches = signal<Catch[]>([]);
  private species: Species[] = [];
  readonly loaded = this.load();

  private async load() {
    const [catches, species] = await Promise.all([listCatches(), loadStatic<Species[]>('species')]);
    this.species = species ?? [];
    this.catches.set(catches);
  }

  private get lang(): Lang {
    return (this.translate.getCurrentLang() ?? 'en') as Lang;
  }
  protected speciesName(id: string) {
    return this.species.find((s) => s.id === id)?.names[this.lang] ?? id;
  }
  protected date(iso: string) {
    return new Intl.DateTimeFormat(`${this.lang}-TN-u-nu-latn`, { timeZone: 'Africa/Tunis', dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' }).format(new Date(iso));
  }
  protected size(c: Catch) {
    const parts = [];
    if (c.lengthMm !== null) parts.push(`${c.lengthMm / 10} cm`);
    if (c.weightG !== null) parts.push(`${c.weightG / 1000} kg`);
    return parts.join(' · ');
  }
}
