# Seabite UI mockups

Static mockups of key screens, following [09-product-spec.md](../09-product-spec.md) §7: Material Design 3, Roboto + Noto Sans Arabic, Material Symbols, no emoji, light theme by default. All data on the screens is **sample data**.

| File | Screen (09 §4) | Language / theme |
|----|----|----|
| `01-today.png` | S-10 Today | English, light |
| `02-forecast.png` | S-11 7-day forecast, with a dangerous day | English, light |
| `03-spots.png` | S-20/S-21 Spots map + finder | French, light |
| `04-catch.png` | S-31 Catch editor, offline | English, light |
| `05-coach.png` | S-40 Coach, "الريّس" persona | Tunisian Derja, RTL, light |
| `06-today-dark-ar.png` | S-10 Today, Gulf of Gabès with a real tide | Arabic, RTL, dark |
| `overview.png` | All six side by side | — |

Sources are in `src/` (one HTML file per screen + `m3.css` with the M3 colour roles from seed `#1F5FA8`). Re-render with `./render.sh` (needs a headless Chromium such as Playwright's `chrome-headless-shell`, ImageMagick, and the three fonts installed locally).
