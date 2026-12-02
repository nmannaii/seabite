# Seabite design system

The reference for every UI decision. The app's theme must use these tokens; the images show how they look.

## Files

| File | What it is |
|----|----|
| `tokens.json` | Source of truth: M3 colour roles (light and dark), tonal palettes, star-scale colours, type scale, shape, spacing, motion |
| `theme.css` | The same tokens as CSS custom properties (`--sb-*`) and type classes (`.sb-title-large` …). Light by default; dark with `<html class="dark">` or the system setting |
| `generate.mjs` | Builds both files from the two brand colours with Google's `material-color-utilities` (tonal-spot scheme, brand primary and tertiary palettes) |
| `sheets/*.html` | Sources of the reference images |
| `render.sh` | Renders the images |

## Reference images

| Image | Shows |
|----|----|
| `01-colors.png` | Every colour role, light and dark, with hex values |
| `02-palettes.png` | The six tonal palettes (tones 0–100) behind the roles |
| `03-typography.png` | Type scale in English (Roboto Flex) and Arabic (Noto Sans Arabic), tabular numbers |
| `04-components-light.png` | Buttons, FABs, chips, segmented button, switch, text fields, top app bar, score card, cards, list, navigation bar, danger and caution banners, offline and source labels, snackbar, bottom sheet |
| `05-components-dark.png` | The same components in the dark theme |
| `06-icons-shape-spacing.png` | The Material Symbols used in the app, shape scale, 4 dp spacing, tonal elevation, motion |
| `07-data-colors.png` | Star-scale colours for markers, charts and tables; safety colours; tide curve |

## Brand inputs

- **Primary:** `#1F5FA8`, Mediterranean blue (Sidi Bou Said doors). It is exactly the light-theme `primary` role.
- **Tertiary:** `#C8A165`, beach sand. Stars use `score-5` (sand), never yellow emoji-style stars.

## Rules (from spec 09 §7)

- Components use **roles** (`--sb-primary`, `--sb-surface-container-low` …), never raw hex values or palette tones.
- Light theme is the default (sunlight at the shore). Dark follows the system or the user's choice.
- Danger uses only the `error` roles; caution uses the `tertiary-container` roles.
- Elevation is shown with tonal surfaces. Shadows only on the FAB and dialogs. No glow, blur or gradients.
- Material Symbols Rounded, weight 400, one style everywhere. No emoji anywhere in the UI.
- Numbers in data use tabular figures and stay left-to-right in Arabic.

## Change the theme

1. Edit `SEED` or `SAND` in `generate.mjs`.
2. `npm install` (first time), then `npm run tokens`.
3. `./render.sh` to refresh the images. It needs a headless Chromium, ImageMagick and the fonts Roboto Flex/Roboto, Noto Sans Arabic and Material Symbols Rounded.
4. Re-render the screen mockups too: `spec/mockups/render.sh` (they import `theme.css`).
