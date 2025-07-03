// map.component.ts
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AfterViewInit, Component, Inject, PLATFORM_ID } from '@angular/core';

import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import { register } from 'ol/proj/proj4';
import proj4 from 'proj4';

import { fromLonLat } from 'ol/proj';
import OSM from 'ol/source/OSM';
import TileWMS from 'ol/source/TileWMS';
import VectorSource from 'ol/source/Vector';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';

// 1️⃣ Definición de EPSG:3116 (ajusta el +proj si tu CRS es distinto)
proj4.defs(
  'EPSG:3116',
  '+proj=utm +zone=18 +south +datum=WGS84 +units=m +no_defs'
);
register(proj4);

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.scss'],
})
export class MapComponent implements AfterViewInit {
  map!: Map;

  // 2️⃣ Configura aquí todas las capas WMS que quieras togglear
  layersConfig = [
    {
      title: 'Parques',
      workspace: 'geo-app',
      layer: 'parques',
      visible: true,
    },
    {
      title: 'Otra capa',
      workspace: 'geo-app',
      layer: 'otra_capa',
      visible: false,
    },
  ];

  // Capa vector para medir (se puede ignorar por ahora)
  private measureSource = new VectorSource();
  private measureLayer = new VectorLayer({
    source: this.measureSource,
    style: new Style({
      stroke: new Stroke({ width: 2, color: 'rgba(255,0,0,0.7)' }),
    }),
  });

  constructor(@Inject(PLATFORM_ID) private platformId: any) {}

  ngAfterViewInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.initMap();
    }
  }

  private initMap(): void {
    this.map = new Map({
      target: 'map',
      layers: [new TileLayer({ source: new OSM({ wrapX: false }) })],
      view: new View({
        center: fromLonLat([-74.12, 4.67]),
        zoom: 12,
      }),
    });

    this.map.addLayer(this.measureLayer);

    this.layersConfig.forEach((cfg) => {
      if (cfg.visible) {
        this.map.addLayer(this.createWmsLayer(cfg));
      }
    });
  }

  private createWmsLayer(cfg: {
    title: string;
    workspace: string;
    layer: string;
  }): TileLayer {
    const layer = new TileLayer({
      source: new TileWMS({
        url: `http://localhost:8080/geoserver/${cfg.workspace}/wms`,
        params: {
          VERSION: '1.3.0',
          CRS: 'EPSG:3116',
          LAYERS: `${cfg.workspace}:${cfg.layer}`,
          TILED: true,
        },
        serverType: 'geoserver',
      }),
    });
    layer.set('title', cfg.title);
    return layer;
  }

  /** Enciende/apaga la capa i-ésima del array */
  toggleLayer(i: number): void {
    const cfg = this.layersConfig[i];
    if (cfg.visible) {
      // Apaga
      this.map
        .getLayers()
        .getArray()
        .filter((l) => l.get('title') === cfg.title)
        .forEach((l) => this.map.removeLayer(l));
    } else {
      // Enciende
      this.map.addLayer(this.createWmsLayer(cfg));
    }
    cfg.visible = !cfg.visible;
  }
}
