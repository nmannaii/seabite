// Map style and spot layers for the Spots map (plan Task 20). Plain data, no map object, so it can be
// tested without WebGL.
import { layers, namedFlavor } from '@protomaps/basemaps';
import type { StyleSpecification } from 'maplibre-gl';
import type { Spot } from '../../data/static-data';
import type { Lang } from '../../i18n';

export const ATTRIBUTION = '© OpenStreetMap contributors, Protomaps, EMODnet Bathymetry';

type SpotFeature = {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: { id: string; name: string; score: number };
};
type Collection = { type: 'FeatureCollection'; features: SpotFeature[] };

// Restricted spots (inside a protected area) are only shown as "no fishing" markers (CLAUDE.md: protected
// areas always excluded from the open spots).
export function spotsGeoJson(spots: Spot[], lang: Lang): { open: Collection; restricted: Collection } {
  const feature = (s: Spot): SpotFeature => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
    properties: { id: s.id, name: s.names[lang], score: s.staticScore },
  });
  const collection = (list: Spot[]): Collection => ({ type: 'FeatureCollection', features: list.map(feature) });
  return { open: collection(spots.filter((s) => !s.restricted)), restricted: collection(spots.filter((s) => s.restricted)) };
}

// A design role as a CSS colour (MapLibre cannot read CSS variables itself).
function role(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--sb-${name}`).trim() || 'gray';
}

const EMPTY: Collection = { type: 'FeatureCollection', features: [] };

export function mapStyle(theme: 'light' | 'dark', lang: Lang, baseUrl: string, depthUrl: string): StyleSpecification {
  return {
    version: 8,
    // Fonts and icons of the Protomaps base map. TODO(Task 23): bundle them for offline use.
    glyphs: 'https://protomaps.github.io/basemaps-assets/fonts/{fontstack}/{range}.pbf',
    sprite: `https://protomaps.github.io/basemaps-assets/sprites/v4/${theme}`,
    sources: {
      protomaps: { type: 'vector', url: `pmtiles://${baseUrl}`, attribution: ATTRIBUTION },
      depth: { type: 'vector', url: `pmtiles://${depthUrl}` },
      spots: { type: 'geojson', data: EMPTY },
      restricted: { type: 'geojson', data: EMPTY },
    },
    layers: [
      ...layers('protomaps', namedFlavor(theme), { lang }),
      {
        id: 'depth-contours',
        type: 'line',
        source: 'depth',
        'source-layer': 'contours',
        paint: { 'line-color': role('primary'), 'line-opacity': 0.35, 'line-width': 0.8 },
      },
      {
        id: 'protected',
        type: 'circle',
        source: 'restricted',
        paint: { 'circle-radius': 6, 'circle-color': role('error'), 'circle-opacity': 0.6 },
      },
      {
        id: 'spots',
        type: 'circle',
        source: 'spots',
        paint: {
          'circle-radius': 7,
          'circle-color': role('primary'),
          'circle-stroke-width': 2,
          'circle-stroke-color': role('on-primary'),
        },
      },
    ],
  };
}

// What follows "pmtiles://" in the style: the downloaded file's name (registered with the pmtiles
// protocol as a FileSource, plan Task 23), else the online URL.
export function tilesAddress(local: File | null, online: string | null): string | null {
  return local?.name ?? online;
}
