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
    // Fonts and icons of the Protomaps base map, shipped with the app (scripts/fetch-map-assets.mjs) so
    // labels show offline. MapLibre wants absolute URLs; the base URI keeps the PWA's /app/ prefix.
    glyphs: `${document.baseURI}map/fonts/{fontstack}/{range}.pbf`,
    sprite: `${document.baseURI}map/sprites/${theme}`,
    sources: {
      protomaps: { type: 'vector', url: `pmtiles://${baseUrl}`, attribution: ATTRIBUTION },
      depth: { type: 'vector', url: `pmtiles://${depthUrl}` },
      // Zoomed out, ~1 600 pins would cover the coast: spots within 50 px merge into one bubble with a
      // count, until zoom 12 where each spot is its own pin.
      spots: { type: 'geojson', data: EMPTY, cluster: true, clusterRadius: 50, clusterMaxZoom: 11 },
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
        // "No fishing" markers, only once zoomed in to a stretch of coast
        id: 'protected',
        type: 'circle',
        source: 'restricted',
        minzoom: 9,
        paint: { 'circle-radius': 6, 'circle-color': role('outline'), 'circle-opacity': 0.8 },
      },
      {
        // A bubble per group of spots, larger for more spots; tapping it zooms in (spots.ts)
        id: 'spot-clusters',
        type: 'circle',
        source: 'spots',
        filter: ['has', 'point_count'],
        paint: {
          'circle-radius': ['step', ['get', 'point_count'], 14, 10, 18, 50, 24],
          'circle-color': role('primary-container'),
          'circle-stroke-width': 2,
          'circle-stroke-color': role('primary'),
        },
      },
      {
        id: 'spot-count',
        type: 'symbol',
        source: 'spots',
        filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Medium'], 'text-size': 12 },
        paint: { 'text-color': role('on-primary-container') },
      },
      {
        id: 'spots',
        type: 'circle',
        source: 'spots',
        filter: ['!', ['has', 'point_count']],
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

