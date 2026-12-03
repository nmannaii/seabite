import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { RouterLink } from '@angular/router';
import { Network } from '@capacitor/network';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Lang, type Theme, LANGS, THEMES, applyLanguage, applyTheme, currentTheme, currentLang } from '../../i18n';
import { deleteAlert, listAlerts, syncAlertsToRunner } from '../../data/alerts';
import { exportBackup, restoreMessage } from '../../data/backup';
import { backUpToDrive, driveAvailable, driveLatest, driveSignIn } from '../../data/drive';
import { deleteMaps, downloadMaps, mayDownload, storedMapsSize } from '../../data/offline-maps';
import { getSetting, setSetting } from '../../data/settings';
import { type Spot, loadStatic } from '../../data/static-data';
import { type WindUnit, formatDateTime } from '../../format';

@Component({
  selector: 'app-settings',
  imports: [MatButtonModule, MatProgressBarModule, MatRadioModule, MatSlideToggleModule, RouterLink, TranslatePipe],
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
  protected readonly drive = signal(false); // shown only in the Android play build
  protected readonly driveAuto = signal(false);
  protected readonly driveLast = signal<string | null>(null);
  protected readonly driveBusy = signal(false);
  // Saved spots with alerts (plan Task 31)
  protected readonly saved = signal<{ spotId: string; name: string; minStars: number }[]>([]);
  readonly loaded = this.load();

  private async load() {
    const [windUnit, wifiOnly, size, drive, driveAuto, driveLast] = await Promise.all([
      getSetting<WindUnit>('windUnit', 'kmh'),
      getSetting('mapsWifiOnly', true),
      storedMapsSize(),
      driveAvailable(),
      getSetting('driveAuto', false),
      getSetting<string | null>('driveLastBackup', null),
      this.loadSaved(),
    ]);
    this.windUnit.set(windUnit);
    this.wifiOnly.set(wifiOnly);
    this.mapsMb.set(Math.round(size / 1e6));
    this.drive.set(drive);
    this.driveAuto.set(driveAuto);
    this.driveLast.set(driveLast);
  }

  private async loadSaved() {
    const [alerts, spots] = await Promise.all([listAlerts(), loadStatic<Spot[]>('spots')]);
    this.saved.set(alerts.map((a) => ({
      spotId: a.spotId,
      name: spots?.find((s) => s.id === a.spotId)?.names[this.lang()] ?? a.spotId,
      minStars: a.minStars,
    })));
  }

  protected async removeSaved(spotId: string) {
    await deleteAlert(spotId);
    await this.loadSaved();
  }

  protected async chooseLang(lang: Lang) {
    this.lang.set(lang);
    await applyLanguage(lang, this.translate);
    await setSetting('lang', lang);
    await syncAlertsToRunner(); // notifications in the new language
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
    if (file) this.backupMessage.set(await restoreMessage(async () => file, 'backup.notABackup'));
  }

  // Google Drive backup (plan Task 30)
  protected async setDriveAuto(on: boolean) {
    this.driveAuto.set(on);
    await setSetting('driveAuto', on);
  }

  protected async driveBackupNow() {
    await this.driveTask(async () => {
      await backUpToDrive();
      this.driveLast.set(new Date().toISOString());
      return { key: 'drive.done' };
    });
  }

  protected async driveRestore() {
    await this.driveTask(() => restoreMessage(async () => driveLatest(await driveSignIn()), 'drive.none'));
  }

  private async driveTask(task: () => Promise<{ key: string; params?: object }>) {
    this.driveBusy.set(true);
    try {
      this.backupMessage.set(await task());
    } catch {
      this.backupMessage.set({ key: 'drive.failed' });
    }
    this.driveBusy.set(false);
  }

  protected lastBackup(iso: string) {
    return formatDateTime(iso, this.lang());
  }
}
