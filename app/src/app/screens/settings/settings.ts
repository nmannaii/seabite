import { Component, inject, signal } from '@angular/core';
import { MatRadioModule } from '@angular/material/radio';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Lang, type Theme, LANGS, THEMES, applyLanguage, applyTheme, currentTheme } from '../../i18n';
import { setSetting } from '../../data/settings';

@Component({
  selector: 'app-settings',
  imports: [MatRadioModule, TranslatePipe],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class SettingsScreen {
  private readonly translate = inject(TranslateService);
  protected readonly langs = LANGS;
  protected readonly themes = THEMES;
  // Start from what the app shows now (applied at startup in app.config.ts).
  protected readonly lang = signal((this.translate.getCurrentLang() ?? 'en') as Lang);
  protected readonly theme = signal(currentTheme());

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
}
