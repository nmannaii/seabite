import type { Spot } from '../../data/static-data';
import { ATTRIBUTION, mapStyle, spotsGeoJson, tilesAddress } from './map-data';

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

  it('credits the data sources', () => {
    expect(ATTRIBUTION).toContain('OpenStreetMap');
    expect(ATTRIBUTION).toContain('EMODnet');
  });
});

describe('tiles address', () => {
  it('uses the downloaded file when there is one, else the online URL', () => {
    expect(tilesAddress(new File(['x'], 'tunisia-base.pmtiles'), 'https://x/base.pmtiles')).toBe('tunisia-base.pmtiles');
    expect(tilesAddress(null, 'https://x/base.pmtiles')).toBe('https://x/base.pmtiles');
    expect(tilesAddress(null, null)).toBeNull();
  });
});
