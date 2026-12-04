# Seabite "simple" redesign mockups

Mockups for the [simple UI design](../../../docs/superpowers/specs/2026-12-04-simple-ui-design.md): answer first, colour over numbers, details on demand. All data on the screens is **sample data**.

| File | Screen |
|----|----|
| `01-today.png` | Today, good day |
| `02-today-danger.png` | Today, dangerous day (no stars, next safe window) |
| `03-day.png` | Day detail with the hour strip (replaces the 7-day forecast) |
| `04-map.png` | Map with spot markers (no score colours) and a bottom sheet of the best spots within 25 km (replaces Spots) |
| `05-spot.png` | Spot page |
| `overview.png` | All five side by side |

Sources are in `src/`: one HTML file per screen, plus `simple.css`. They reuse `../src/m3.css`, which imports `design/theme.css`. Re-render with `./render.sh`, which has the same requirements as `../render.sh`.
