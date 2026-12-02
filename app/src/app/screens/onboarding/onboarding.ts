import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { Geolocation } from '@capacitor/geolocation';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { restoreBackup } from '../../data/backup';
import { driveAvailable, driveLatest, driveSignIn } from '../../data/drive';
import { GOVERNORATES } from '../../data/location';
import { setSetting } from '../../data/settings';
import { type Lang, LANGS, applyLanguage, currentLang } from '../../i18n';

// S-02 Onboarding (spec 09 S-02), without the account step (no accounts): language, safety charter,
// location, then restore a backup. The charter cannot be skipped; location and restore can.
@Component({
  selector: 'app-onboarding',
  imports: [MatButtonModule, TranslatePipe],
  templateUrl: './onboarding.html',
  styleUrl: './onboarding.scss',
})
export class OnboardingScreen {
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  protected readonly langs = LANGS;
  protected readonly governorates = GOVERNORATES;
  protected readonly charter = [1, 2, 3, 4, 5].map((n) => `onboarding.charter.rule${n}`);

  protected readonly step = signal<'language' | 'charter' | 'location' | 'restore'>('language');
  protected readonly lang = signal<Lang>(currentLang(this.translate));
  protected readonly askGovernorate = signal(false); // location refused or unavailable
  protected readonly governorate = signal<string | null>(null);
  protected readonly drive = signal(false);
  protected readonly message = signal<{ key: string; params?: object } | null>(null);
  protected readonly busy = signal(false);
  readonly loaded = this.load();

  private async load() {
    this.drive.set(await driveAvailable());
  }

  // Tests wait on this between clicks.
  idle(): boolean {
    return !this.busy();
  }

  private async run(task: () => Promise<void>) {
    this.busy.set(true);
    try {
      await task();
    } finally {
      this.busy.set(false);
    }
  }

  protected chooseLang(lang: Lang) {
    return this.run(async () => {
      this.lang.set(lang);
      await setSetting('lang', lang);
      await applyLanguage(lang, this.translate);
    });
  }

  protected acceptCharter() {
    return this.run(async () => {
      await setSetting('charterAcceptedAt', new Date().toISOString());
      this.step.set('location');
    });
  }

  // Asking for the position shows Android's permission prompt. Refused or no GPS: pick a governorate.
  protected useLocation() {
    return this.run(async () => {
      try {
        await Geolocation.getCurrentPosition({ timeout: 10_000 });
        this.step.set('restore');
      } catch {
        this.askGovernorate.set(true);
      }
    });
  }

  protected saveGovernorate() {
    return this.run(async () => {
      await setSetting('place', this.governorate());
      this.step.set('restore');
    });
  }

  protected restoreFromDrive() {
    return this.restore(async () => driveLatest(await driveSignIn()), 'drive.none');
  }

  protected restoreFromFile(file: File | undefined) {
    return file ? this.restore(async () => file, 'backup.notABackup') : undefined;
  }

  private restore(source: () => Promise<Blob | null>, noneKey: string) {
    return this.run(async () => {
      try {
        const zip = await source();
        this.message.set(zip ? { key: 'backup.restored', params: await restoreBackup(zip) } : { key: noneKey });
      } catch (e) {
        const key = (e as Error).message;
        this.message.set({ key: key.startsWith('backup.') ? key : 'drive.failed' });
      }
    });
  }

  protected finish() {
    return this.run(async () => {
      await setSetting('onboarded', true);
      await this.router.navigateByUrl('/today');
    });
  }
}
