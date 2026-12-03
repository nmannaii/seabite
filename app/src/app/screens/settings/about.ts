import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { REPO_URL } from '../../data/feedback';

// Every data source the app or its data build uses, with its licence (plan Task 33).
// Names and licences stay in their original form; what each one is used for is translated.
const SOURCES = [
  { name: 'Open-Meteo', use: 'forecast', licence: 'CC BY 4.0', url: 'https://open-meteo.com' },
  { name: 'Copernicus Marine Service', use: 'sea', licence: 'Copernicus Marine licence', url: 'https://marine.copernicus.eu' },
  { name: 'ERA5, Copernicus Climate Change Service', use: 'history', licence: 'Copernicus licence', url: 'https://cds.climate.copernicus.eu' },
  { name: '© OpenStreetMap contributors', use: 'map', licence: 'ODbL', url: 'https://www.openstreetmap.org/copyright' },
  { name: 'EMODnet Bathymetry', use: 'depth', licence: 'CC BY 4.0', url: 'https://emodnet.ec.europa.eu' },
  { name: 'GEBCO', use: 'depth', licence: 'Public domain', url: 'https://www.gebco.net' },
  { name: 'AquaMaps / FishBase', use: 'species', licence: 'CC BY-NC 4.0', url: 'https://www.aquamaps.org' },
  { name: 'OBIS', use: 'species', licence: 'CC BY 4.0', url: 'https://obis.org' },
  { name: 'MAPAMED, SPA/RAC and MedPAN (via EMODnet)', use: 'protected', licence: 'CC BY-NC-SA 4.0', url: 'https://www.mapamed.org' },
  { name: 'Natural Earth', use: 'coast', licence: 'Public domain', url: 'https://www.naturalearthdata.com' },
];

@Component({
  selector: 'app-about',
  imports: [MatButtonModule, RouterLink, TranslatePipe],
  templateUrl: './about.html',
  styleUrl: './about.scss',
})
export class AboutScreen {
  protected readonly sources = SOURCES;
  protected readonly repo = REPO_URL;
}
