import { Component, ElementRef, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { type Spot, loadStatic, tileUrl } from '../../data/static-data';
import { type Lang, currentTheme } from '../../i18n';
import type { GeoJSONSource } from 'maplibre-gl';
import { ATTRIBUTION, mapStyle, spotsGeoJson } from './map-data';

// S-20 Spots map (plan Task 20, mockup spec/mockups/04-spots.png): base map, depth lines, spots and
// "no fishing" markers. Tap a spot → /spots/:id.
@Component({
  selector: 'app-spots',
  imports: [TranslatePipe],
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
  readonly loaded = this.load();

  constructor() {
    afterNextRender(async () => {
      await this.loaded;
      this.showMap();
    });
  }

  private async load() {
    this.spots.set((await loadStatic<Spot[]>('spots')) ?? []);
  }

  private async showMap() {
    // No WebGL (tests, very old phones): the list of spots stays usable without the map.
    if (typeof WebGLRenderingContext === 'undefined') return;
    const [base, depth] = await Promise.all([tileUrl('base_tiles'), tileUrl('depth_tiles')]);
    if (!base || !depth) {
      this.mapFailed.set(true);
      return;
    }
    const [{ Map, addProtocol, getRTLTextPluginStatus, setRTLTextPlugin }, { Protocol }] = await Promise.all([import('maplibre-gl'), import('pmtiles')]);
    addProtocol('pmtiles', new Protocol().tile);
    // MapLibre's CSS is built as maplibre.css (angular.json, not injected) and only loaded with the map.
    if (!document.querySelector('link[href="maplibre.css"]')) {
      document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'maplibre.css' }));
    }
    // Arabic labels need this plugin to join letters and run right to left (bundled, works offline).
    if (getRTLTextPluginStatus() === 'unavailable') setRTLTextPlugin('map/mapbox-gl-rtl-text.js', true);

    const lang = (this.translate.getCurrentLang() ?? 'en') as Lang;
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
