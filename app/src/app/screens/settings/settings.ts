import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Network } from '@capacitor/network';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Lang, type Theme, LANGS, THEMES, applyLanguage, applyTheme, currentTheme, currentLang } from '../../i18n';
import { exportBackup, restoreBackup } from '../../data/backup';
import { deleteMaps, downloadMaps, mayDownload, storedMapsSize } from '../../data/offline-maps';
import { getSetting, setSetting } from '../../data/settings';
import type { WindUnit } from '../../format';

@Component({
  selector: 'app-settings',
  imports: [MatButtonModule, MatProgressBarModule, MatRadioModule, MatSlideToggleModule, TranslatePipe],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class SettingsScreen {
  private readonly translate = inject(TranslateService);
  protected readonly langs = LANGS;
  protected readonly themes = THEMES;
  protected readonly windUnits: WindUnit[] = ['kmh', 'kn'];
  // Start from what the app shows now (applied at startup in app.config.ts).
  protected readonly lang = signal(currentLang(this.translate));
  protected readonly theme = signal(currentTheme());
  protected readonly windUnit = signal<WindUnit>('kmh');

  // Offline maps (plan Task 23)
  protected readonly wifiOnly = signal(true);
  protected readonly mapsMb = signal(0);
  protected readonly progress = signal<number | null>(null); // null = not downloading
  protected readonly mapsMessage = signal<string | null>(null); // translation key

  protected readonly backupMessage = signal<{ key: string; params?: object } | null>(null);
  readonly loaded = this.load();

  private async load() {
    const [windUnit, wifiOnly, size] = await Promise.all([
      getSetting<WindUnit>('windUnit', 'kmh'),
      getSetting('mapsWifiOnly', true),
      storedMapsSize(),
    ]);
    this.windUnit.set(windUnit);
    this.wifiOnly.set(wifiOnly);
    this.mapsMb.set(Math.round(size / 1e6));
  }

  protected async chooseLang(lang: Lang) {
    this.lang.set(lang);
    await applyLanguage(lang, this.translate);
    await setSetting('lang', lang);
  }

  protected async chooseTheme(theme: Theme) {
    this.theme.set(theme);
    applyTheme(theme);
    await setSetting('theme', theme);
  }

  protected async chooseWindUnit(unit: WindUnit) {
    this.windUnit.set(unit);
    await setSetting('windUnit', unit);
  }

  protected async setWifiOnly(on: boolean) {
    this.wifiOnly.set(on);
    await setSetting('mapsWifiOnly', on);
  }

  protected async download() {
    const { connectionType } = await Network.getStatus();
    if (!mayDownload(this.wifiOnly(), connectionType)) {
      this.mapsMessage.set(connectionType === 'none' ? 'maps.offline' : 'maps.needWifi');
      return;
    }
    this.mapsMessage.set(null);
    this.progress.set(0);
    try {
      await downloadMaps((p) => this.progress.set(p));
    } catch {
      this.mapsMessage.set('maps.failed');
    }
    this.progress.set(null);
    this.mapsMb.set(Math.round((await storedMapsSize()) / 1e6));
  }

  protected async remove() {
    await deleteMaps();
    this.mapsMb.set(0);
  }

  // Backup file (plan Task 29)
  protected async export() {
    await exportBackup();
  }

  protected async import(file: File | undefined) {
    if (!file) return;
    try {
      const counts = await restoreBackup(file);
      this.backupMessage.set({ key: 'backup.restored', params: counts });
    } catch (e) {
      const key = (e as Error).message;
      this.backupMessage.set({ key: key.startsWith('backup.') ? key : 'backup.notABackup' });
    }
  }
}
