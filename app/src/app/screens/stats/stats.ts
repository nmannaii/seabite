import { Component, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Catch, listCatches } from '../../data/catches';
import { type Session, listSessions, sessionHours } from '../../data/sessions';
import { tunisDate } from '../../format';
import { loadStatic } from '../../data/static-data';
import { type Lang, currentLang } from '../../i18n';
import type { Species } from '../../score/model';

export type Stats = {
  totals: { catches: number; species: number; kg: number };
  bySpecies: { speciesId: string; count: number }[]; // most caught first
  byMonth: number[]; // 12 values, January first (month in Tunisia)
  catchPerHour: number | null; // over closed sessions; null without any
};

// A catch row with count 3 is 3 fish.
export function computeStats(catches: Catch[], sessions: Session[]): Stats {
  const bySpecies = new Map<string, number>();
  const byMonth = Array(12).fill(0);
  let fish = 0;
  let grams = 0;
  for (const c of catches) {
    fish += c.count;
    grams += c.weightG ?? 0;
    bySpecies.set(c.speciesId, (bySpecies.get(c.speciesId) ?? 0) + c.count);
    byMonth[Number(tunisDate(c.time).slice(5, 7)) - 1] += c.count; // month in Tunisia
  }
  const closed = sessions.filter((s) => s.end !== null);
  const hours = closed.reduce((sum, s) => sum + sessionHours(s), 0);
  const sessionCatches = closed.reduce((sum, s) => sum + s.catchCount, 0);
  return {
    totals: { catches: fish, species: bySpecies.size, kg: Math.round(grams / 100) / 10 },
    bySpecies: [...bySpecies].map(([speciesId, count]) => ({ speciesId, count })).sort((a, b) => b.count - a.count),
    byMonth,
    catchPerHour: hours > 0 ? Math.round((sessionCatches / hours) * 100) / 100 : null,
  };
}

// /stats (plan Task 27): personal statistics from the log and the sessions. Nothing leaves the phone.
@Component({
  selector: 'app-stats',
  imports: [TranslatePipe],
  templateUrl: './stats.html',
  styleUrl: './stats.scss',
})
export class StatsScreen {
  private readonly translate = inject(TranslateService);
  protected readonly stats = signal<Stats | null>(null);
  private readonly lang: Lang = currentLang(this.translate);
  private species: Species[] = [];
  // Short month names, January first
  protected readonly monthNames = Array.from({ length: 12 }, (_, m) =>
    new Intl.DateTimeFormat(`${this.lang}-TN-u-nu-latn`, { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, m, 15))),
  );
  readonly loaded = this.load();

  private async load() {
    const [catches, sessions, species] = await Promise.all([listCatches(), listSessions(), loadStatic<Species[]>('species')]);
    this.species = species ?? [];
    this.stats.set(catches.length || sessions.length ? computeStats(catches, sessions) : null);
  }

  protected speciesName(id: string) {
    return this.species.find((s) => s.id === id)?.names[this.lang] ?? id;
  }


  // Bar height relative to the best month, in percent.
  protected barHeight(stats: Stats, value: number) {
    const max = Math.max(...stats.byMonth);
    return max ? Math.round((value / max) * 100) : 0;
  }
}
