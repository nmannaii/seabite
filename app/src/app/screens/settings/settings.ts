import { Component, inject, signal } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Lang, type Theme, LANGS, applyLanguage, applyTheme } from '../../i18n';
import { getSetting } from '../../data/settings';

@Component({
  selector: 'app-settings',
  imports: [MatRadioModule, TranslatePipe],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class SettingsScreen {
  private readonly translate = inject(TranslateService);
  protected readonly langs = LANGS;
  protected readonly themes: Theme[] = ['system', 'light', 'dark'];
  protected readonly lang = signal<Lang>('en');
  protected readonly theme = signal<Theme>('system');

  constructor() {
    getSetting<Lang>('lang', 'en').then((l) => this.lang.set(l));
    getSetting<Theme>('theme', 'system').then((t) => this.theme.set(t));
  }

  protected async chooseLang(lang: Lang) {
    this.lang.set(lang);
    await applyLanguage(lang, this.translate);
  }

  protected async chooseTheme(theme: Theme) {
    this.theme.set(theme);
    await applyTheme(theme);
  }

  // 'system' → 'settings.themeSystem'
  protected themeKey(theme: Theme): string {
    return 'settings.theme' + theme[0].toUpperCase() + theme.slice(1);
  }
}
