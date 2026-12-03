import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatChipsModule } from '@angular/material/chips';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { localTiles } from '../../data/offline-maps';
import { type Spot, type TilesName, loadStatic, tileEntry } from '../../data/static-data';
import { getPlace } from '../../data/location';
import { type Lang, currentTheme, currentLang } from '../../i18n';
import { starsFromPercentile } from '../../score/stars';
import { StarsRow } from '../../shared/stars';
import { type RankingData, loadRankingData, nearbyRanked } from './ranking';
import type { GeoJSONSource } from 'maplibre-gl';
import { ATTRIBUTION, mapStyle, spotsGeoJson } from './map-data';

// S-20 Spots (plan Tasks 20–21, mockup spec/mockups/04-spots.png): the map (base, depth lines, spots,
// "no fishing" markers) and the nearby spots ranked for a chosen day and radius. Tap a spot → /spots/:id.
@Component({
  selector: 'app-spots',
  imports: [MatChipsModule, RouterLink, StarsRow, TranslatePipe],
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
  protected readonly radii = [5, 10, 25, 50];
  protected readonly radius = signal(25);
  protected readonly dayOffset = signal(0);
  protected readonly days = Array.from({ length: 7 }, (_, i) => i);
  protected readonly ranked = signal<{ spot: Spot; distanceKm: number; stars: number }[]>([]);
  protected readonly noPlace = signal(false);
  private centre: { lat: number; lon: number } | null = null;
  private data: RankingData = { species: null, cells: null, percentiles: null };
  private rankRequest = 0; // only the newest chip choice may fill the list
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
    this.centre = place;
    this.noPlace.set(!place);
    await this.rank();
  }

  async setRadius(km: number) {
    this.radius.set(km);
    await this.rank();
  }

  protected async setDay(offset: number) {
    this.dayOffset.set(offset);
    await this.rank();
  }

  private async rank() {
    if (!this.centre) return;
    const request = ++this.rankRequest;
    const ranked = await nearbyRanked(this.spots(), this.centre, this.radius(), this.dayOffset(), this.data);
    if (request !== this.rankRequest) return; // a newer choice was made meanwhile
    this.ranked.set(ranked.slice(0, 20).map((r) => ({ spot: r.spot, distanceKm: r.distanceKm, stars: starsFromPercentile(r.percentile) })));
  }

  protected name(spot: Spot) {
    return spot.names[this.lang];
  }

  protected dayLabel(offset: number) {
    if (offset === 0) return this.translate.instant('spots.today');
    const date = new Date(Date.now() + offset * 86_400_000);
    return new Intl.DateTimeFormat(`${this.lang}-TN-u-nu-latn`, { timeZone: 'Africa/Tunis', weekday: 'short' }).format(date);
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
      center: [10.2, 35.0], // all of Tunisia's coast
      zoom: 5.5,
      attributionControl: false, // credits are shown under the map (ATTRIBUTION)
    });
    map.on('load', () => {
      const { open, restricted } = spotsGeoJson(this.spots(), lang);
      (map.getSource('spots') as GeoJSONSource).setData(open);
      (map.getSource('restricted') as GeoJSONSource).setData(restricted);
    });
    map.on('click', 'spots', (e) => {
      const id = e.features?.[0]?.properties?.['id'];
      if (id) this.router.navigate(['/spots', id]);
    });
  }
}
