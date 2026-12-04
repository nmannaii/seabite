import type { Spot } from '../../data/static-data';
import { ATTRIBUTION, mapStyle, spotsGeoJson } from './map-data';

const spot = (id: string, restricted: boolean): Spot => ({
  id, names: { en: id, fr: id, ar: id }, lat: 36.85, lon: 11.1, structure: 'pier', shoreNormalDeg: 90,
  depth50m: -5, governorate: 'nabeul', cellId: '36.85_11.15', staticScore: 0.7, restricted, source: 'osm',
});

describe('spot map data', () => {
  it('has one open feature per non-restricted spot, restricted ones only in the protected source', () => {
    const { open, restricted } = spotsGeoJson([spot('a', false), spot('b', true), spot('c', false)], 'fr');
    expect(open.features.map((f) => f.properties.id)).toEqual(['a', 'c']);
    expect(restricted.features.map((f) => f.properties.id)).toEqual(['b']);
    expect(open.features[0].geometry.coordinates).toEqual([11.1, 36.85]);
  });

  it('builds a style with the base, depth and spot layers', () => {
    const style = mapStyle('dark', 'ar', 'https://x/base.pmtiles', 'https://x/depth.pmtiles');
    expect(style.sources['protomaps']).toMatchObject({ type: 'vector', url: 'pmtiles://https://x/base.pmtiles' });
    expect(style.sources['depth']).toMatchObject({ url: 'pmtiles://https://x/depth.pmtiles' });
    const ids = style.layers.map((l) => l.id);
    expect(ids).toContain('depth-contours');
    expect(ids.indexOf('spots')).toBeGreaterThan(ids.indexOf('depth-contours'));
    expect(ids).toContain('protected');
  });

  // Zoomed out, 1 600 pins cover the whole coast: nearby spots merge into one bubble with a count.
  it('groups nearby spots into counted bubbles until zoomed in; protected markers only up close', () => {
    const style = mapStyle('light', 'en', 'b', 'd');
    expect(style.sources['spots']).toMatchObject({ type: 'geojson', cluster: true });
    const layer = (id: string) => style.layers.find((l) => l.id === id) as any;
    expect(layer('spot-clusters').filter).toEqual(['has', 'point_count']);
    expect(layer('spot-count').layout['text-field']).toEqual(['get', 'point_count_abbreviated']);
    expect(layer('spots').filter).toEqual(['!', ['has', 'point_count']]);
    expect(layer('protected').minzoom).toBeGreaterThanOrEqual(9);
  });

  it('credits the data sources', () => {
    expect(ATTRIBUTION).toContain('OpenStreetMap');
    expect(ATTRIBUTION).toContain('EMODnet');
  });
});

