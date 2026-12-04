import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { localTiles } from '../../data/offline-maps';
import { type Spot, type TilesName, loadStatic, tileEntry } from '../../data/static-data';
import { GOVERNORATES, type PlaceChoice, getPlace, governorateId, governoratePlace } from '../../data/location';
import { setSetting } from '../../data/settings';
import { type Lang, currentTheme, currentLang } from '../../i18n';
import { starsFromPercentile } from '../../score/stars';
import { scoreClass } from '../../shared/hour-strip';
import { StarsRow } from '../../shared/stars';
import { type RankingData, loadRankingData, nearbyRanked } from './ranking';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { ATTRIBUTION, mapStyle, spotsGeoJson } from './map-data';

// Map (simple-ui §Map, mockup spec/mockups/simple/04-map.png): the map fills the screen (base, depth lines,
// spots, "no fishing" markers; no score colours: that would need a forecast per cell in view), one place
// choice, and a bottom sheet with the best spots within 25 km today. Tap a spot → /spots/:id.
@Component({
  selector: 'app-spots',
  imports: [MatButtonModule, MatSelectModule, RouterLink, StarsRow, TranslatePipe],
  templateUrl: './spots.html',
  styleUrl: './spots.scss',
})
export class SpotsScreen {
  private readonly translate = inject(TranslateService);
  private readonly router = inject(Router);
  private readonly mapElement = viewChild.required<ElementRef<HTMLElement>>('map');
  protected readonly attribution = ATTRIBUTION;
  protected readonly spots = signal<Spot[]>([]);
  protected readonly mapFailed = signal(false);
  protected readonly governorates = GOVERNORATES;
  protected readonly radiusKm = 25; // the same list as Today's best spots (request budget, simple-ui §Constraints)
  protected readonly ranked = signal<{ spot: Spot; distanceKm: number; stars: number; danger: boolean }[]>([]);
  protected readonly noPlace = signal(false);
  protected readonly placeId = signal<string | null>(null);
  protected readonly scoreClass = scoreClass;
  protected readonly sheetOpen = signal(false);
  private centre: { lat: number; lon: number } | null = null;
  private data: RankingData = { species: null, cells: null, percentiles: null };
  private map: MapLibreMap | null = null;
  readonly loaded = this.load();

  constructor() {
    afterNextRender(async () => {
      await this.loaded;
      this.showMap();
    });
  }

  private async load() {
    const [spots, place, data] = await Promise.all([loadStatic<Spot[]>('spots'), getPlace(), loadRankingData()]);
    this.spots.set(spots ?? []);
    this.data = data;
    await this.useCentre(place);
  }

  private async useCentre(place: PlaceChoice | null) {
    this.centre = place;
    this.noPlace.set(!place);
    this.placeId.set(governorateId(place) ?? (place ? 'here' : null)); // "here" reads "My location"
    if (!place) return;
    const ranked = await nearbyRanked(this.spots(), place, this.radiusKm, 0, this.data);
    // Danger spots last, labelled (simple-ui §Map); otherwise the ranking order.
    const sorted = [...ranked.filter((r) => !r.danger), ...ranked.filter((r) => r.danger)];
    this.ranked.set(sorted.slice(0, 20).map((r) => ({ spot: r.spot, distanceKm: r.distanceKm, danger: r.danger, stars: starsFromPercentile(r.percentile) })));
  }

  // The same place choice as Today: saved, then the map flies there and the list reloads.
  protected async choosePlace(id: string) {
    if (id === 'here') return this.recentre();
    await setSetting('place', id);
    await this.centreOn(governoratePlace(id)); // the picked place, not GPS
  }

  // "My location": GPS when allowed, else the saved governorate.
  protected async recentre() {
    await this.centreOn(await getPlace());
  }

  private async centreOn(place: PlaceChoice | null) {
    await this.useCentre(place);
    if (place) this.map?.flyTo({ center: [place.lon, place.lat], zoom: 10 });
  }

  protected name(spot: Spot) {
    return spot.names[this.lang];
  }

  private get lang(): Lang {
    return currentLang(this.translate);
  }

  private async showMap() {
    // No WebGL (tests, very old phones): the list of spots stays usable without the map.
    if (typeof WebGLRenderingContext === 'undefined') return;
    const [{ Map, addProtocol, getRTLTextPluginStatus, setRTLTextPlugin, setWorkerUrl }, { FileSource, PMTiles, Protocol }] = await Promise.all([
      import('maplibre-gl'),
      import('pmtiles'),
    ]);
    // MapLibre 6 loads its worker from a file next to its own script, which the bundler does not keep;
    // angular.json copies it to map/ (absolute URL: the PWA lives under /seabite/app/).
    setWorkerUrl(`${document.baseURI}map/maplibre-gl-worker.mjs`);
    const protocol = new Protocol();
    addProtocol('pmtiles', protocol.tile);
    // Downloaded tiles (Settings → offline maps) first, else the online files.
    const address = async (name: TilesName) => {
      const local = await localTiles(name);
      if (local) {
        protocol.add(new PMTiles(new FileSource(local))); // registered under the file's name
        return local.name;
      }
      return (await tileEntry(name).catch(() => null))?.url ?? null;
    };
    const [base, depth] = await Promise.all([address('base_tiles'), address('depth_tiles')]);
    if (!base || !depth) {
      this.mapFailed.set(true);
      return;
    }
    // MapLibre's CSS is built as maplibre.css (angular.json, not injected) and only loaded with the map.
    if (!document.querySelector('link[href="maplibre.css"]')) {
      document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'maplibre.css' }));
    }
    // Arabic labels need this plugin to join letters and run right to left (bundled, works offline).
    if (getRTLTextPluginStatus() === 'unavailable') setRTLTextPlugin('map/mapbox-gl-rtl-text.js', true);

    const lang = this.lang;
    const theme = currentTheme();
    const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    const map = new Map({
      container: this.mapElement().nativeElement,
      style: mapStyle(dark ? 'dark' : 'light', lang, base, depth),
      center: this.centre ? [this.centre.lon, this.centre.lat] : [10.2, 35.0], // else all of Tunisia's coast
      zoom: this.centre ? 10 : 5.5,
      attributionControl: false, // credits are shown under the map (ATTRIBUTION)
    });
    this.map = map;
    map.on('load', () => {
      const { open, restricted } = spotsGeoJson(this.spots(), lang);
      (map.getSource('spots') as GeoJSONSource).setData(open);
      (map.getSource('restricted') as GeoJSONSource).setData(restricted);
    });
    // A bubble opens on its spots: zoom in to where the group splits.
    map.on('click', 'spot-clusters', async (e) => {
      const feature = e.features?.[0];
      if (!feature) return;
      const zoom = await (map.getSource('spots') as GeoJSONSource).getClusterExpansionZoom(feature.properties['cluster_id']);
      map.easeTo({ center: (feature.geometry as { coordinates: [number, number] }).coordinates, zoom });
    });
    map.on('click', 'spots', (e) => {
      const id = e.features?.[0]?.properties?.['id'];
      if (id) this.router.navigate(['/spots', id]);
    });
  }
}
