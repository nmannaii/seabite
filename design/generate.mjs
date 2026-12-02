// Seabite design tokens generator.
// Builds the Material 3 colour roles from two brand colours with Google's
// material-color-utilities, then writes tokens.json and theme.css.
//
// Run: npm run tokens   (bundles this file with esbuild, then runs it)

import {
  argbFromHex, hexFromArgb, Hct, TonalPalette, SchemeTonalSpot,
  DynamicScheme, MaterialDynamicColors, Variant,
} from '@material/material-color-utilities';
import { writeFileSync } from 'node:fs';

// Brand colours (spec 09 §7.2): Mediterranean blue and beach sand.
const SEED = '#1F5FA8';
const SAND = '#C8A165';

// The M3 colour roles we export, in the order they appear in the sheets.
const ROLES = [
  'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer',
  'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
  'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
  'error', 'onError', 'errorContainer', 'onErrorContainer',
  'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant',
  'surfaceDim', 'surfaceBright',
  'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer',
  'surfaceContainerHigh', 'surfaceContainerHighest',
  'outline', 'outlineVariant', 'inverseSurface', 'inverseOnSurface',
  'inversePrimary', 'scrim', 'shadow',
];

// Standard M3 "tonal spot" scheme (light containers, calm surfaces), but with the
// exact brand palettes: primary from the blue seed, tertiary from the sand colour.
function scheme(isDark) {
  const base = new SchemeTonalSpot(Hct.fromInt(argbFromHex(SEED)), isDark, 0);
  return new DynamicScheme({
    sourceColorHct: base.sourceColorHct,
    variant: Variant.TONAL_SPOT,
    contrastLevel: 0,
    isDark,
    primaryPalette: TonalPalette.fromInt(argbFromHex(SEED)),
    secondaryPalette: base.secondaryPalette,
    tertiaryPalette: TonalPalette.fromInt(argbFromHex(SAND)),
    neutralPalette: base.neutralPalette,
    neutralVariantPalette: base.neutralVariantPalette,
  });
}

function roles(s) {
  const out = {};
  for (const name of ROLES) out[name] = hexFromArgb(MaterialDynamicColors[name].getArgb(s));
  return out;
}

const TONES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100];
function tones(palette) {
  return Object.fromEntries(TONES.map((t) => [t, hexFromArgb(palette.tone(t))]));
}

const light = scheme(false);
const dark = scheme(true);

// Score colours for the 1–5 star scale (spec 14 §6.1), used for map markers
// and chart bands. Light theme uses darker tones, dark theme lighter tones.
// 1 = neutral grey, 2–4 = brand blue getting stronger, 5 = sand/gold.
function scoreScale(s, isDark) {
  const t = (light, darkTone) => (isDark ? darkTone : light);
  return {
    1: hexFromArgb(s.neutralVariantPalette.tone(t(60, 60))),
    2: hexFromArgb(s.primaryPalette.tone(t(80, 40))),
    3: hexFromArgb(s.primaryPalette.tone(t(60, 60))),
    4: hexFromArgb(s.primaryPalette.tone(t(40, 80))),
    5: hexFromArgb(s.tertiaryPalette.tone(t(60, 80))),
  };
}

const tokens = {
  source: { seed: SEED, tertiary: SAND, generator: '@material/material-color-utilities tonal spot, brand primary and tertiary palettes' },
  light: { ...roles(light), score: scoreScale(light, false) },
  dark: { ...roles(dark), score: scoreScale(dark, true) },
  palettes: {
    primary: tones(light.primaryPalette),
    secondary: tones(light.secondaryPalette),
    tertiary: tones(light.tertiaryPalette),
    neutral: tones(light.neutralPalette),
    neutralVariant: tones(light.neutralVariantPalette),
    error: tones(light.errorPalette),
  },
  // M3 type scale (Roboto Flex for Latin, Noto Sans Arabic for Arabic).
  // [size px, line-height px, weight, letter-spacing px]
  type: {
    displayLarge: [57, 64, 400, -0.25], displayMedium: [45, 52, 400, 0], displaySmall: [36, 44, 400, 0],
    headlineLarge: [32, 40, 400, 0], headlineMedium: [28, 36, 400, 0], headlineSmall: [24, 32, 400, 0],
    titleLarge: [22, 28, 400, 0], titleMedium: [16, 24, 500, 0.15], titleSmall: [14, 20, 500, 0.1],
    bodyLarge: [16, 24, 400, 0.5], bodyMedium: [14, 20, 400, 0.25], bodySmall: [12, 16, 400, 0.4],
    labelLarge: [14, 20, 500, 0.1], labelMedium: [12, 16, 500, 0.5], labelSmall: [11, 16, 500, 0.5],
  },
  shape: { none: 0, extraSmall: 4, small: 8, medium: 12, large: 16, extraLarge: 28, full: 9999 },
  spacing: { unit: 4, gutter: 16, cardPadding: 16, listItemMinHeight: 56, touchTarget: 48 },
  motion: { standard: '300ms cubic-bezier(0.2, 0, 0, 1)', emphasized: '500ms cubic-bezier(0.2, 0, 0, 1)', exit: '200ms cubic-bezier(0.3, 0, 1, 1)' },
};

writeFileSync('tokens.json', JSON.stringify(tokens, null, 2) + '\n');

// theme.css: CSS custom properties, light by default, dark under .dark or the system setting.
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
function cssVars(set) {
  const lines = ROLES.map((r) => `  --sb-${kebab(r)}: ${set[r]};`);
  for (const [k, v] of Object.entries(set.score)) lines.push(`  --sb-score-${k}: ${v};`);
  return lines.join('\n');
}
// Type roles as classes (.sb-title-large …); the font family is inherited, so the
// same class works for Latin and Arabic text.
const typeClasses = Object.entries(tokens.type)
  .map(([k, [size, lh, w, ls]]) => `.sb-${kebab(k)} { font-size: ${size}px; line-height: ${lh}px; font-weight: ${w}; letter-spacing: ${ls}px; }`)
  .join('\n');
const css = `/* Generated by design/generate.mjs. Do not edit by hand. */
:root {
${cssVars(tokens.light)}
  --sb-font: "Roboto Flex Variable", "Roboto Flex", "Roboto", "Noto Sans Arabic Variable", "Noto Sans Arabic", sans-serif;
  --sb-font-ar: "Noto Sans Arabic Variable", "Noto Sans Arabic", "Roboto Flex Variable", "Roboto Flex", sans-serif;
  --sb-radius-xs: 4px; --sb-radius-s: 8px; --sb-radius-m: 12px; --sb-radius-l: 16px; --sb-radius-xl: 28px;
}
:root.dark {
${cssVars(tokens.dark)}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light) {
${cssVars(tokens.dark).replace(/^/gm, '  ')}
  }
}
[lang="ar"], .ar { font-family: var(--sb-font-ar); letter-spacing: 0; }
${typeClasses}
`;
writeFileSync('theme.css', css);
console.log('wrote tokens.json and theme.css');
