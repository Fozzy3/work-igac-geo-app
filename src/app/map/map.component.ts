import { CommonModule, isPlatformBrowser } from '@angular/common';
import { AfterViewInit, Component, Inject, PLATFORM_ID } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import Draw from 'ol/interaction/Draw';

import { GeoPackageAPI, setSqljsWasmLocateFile } from '@ngageoint/geopackage';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import { register } from 'ol/proj/proj4';
import { getArea, getLength } from 'ol/sphere';

import GeoJSON from 'ol/format/GeoJSON';
import { Geometry } from 'ol/geom';
import { fromLonLat, transform } from 'ol/proj';
import OSM from 'ol/source/OSM';
import TileWMS from 'ol/source/TileWMS';
import VectorSource from 'ol/source/Vector';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import proj4 from 'proj4';
import { MeasureSnackbarComponent } from './measure-snackbar.component';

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

  layersConfig = [
    {
      title: 'Parques',
      workspace: 'geo-app',
      layer: 'parques',
      visible: true,
      type: 'WMS',
    },
    {
      title: 'Otra capa',
      workspace: 'geo-app',
      layer: 'otra_capa',
      visible: false,
      type: 'WMS',
    },
  ];

  private measureSource = new VectorSource();
  private measureLayer = new VectorLayer({
    source: this.measureSource,
    style: new Style({
      stroke: new Stroke({ width: 2, color: 'rgba(255,0,0,0.7)' }),
    }),
  });

  constructor(
    @Inject(PLATFORM_ID) private platformId: any,
    private snackBar: MatSnackBar
  ) {
    setSqljsWasmLocateFile((fileName) => `assets/${fileName}`);
  }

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
        url: 'http://localhost:8080/geoserver/geo-app/wms',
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

  toggleLayer(i: number): void {
    const cfg = this.layersConfig[i];
    if (cfg.visible) {
      this.map
        .getLayers()
        .getArray()
        .filter((l) => l.get('title') === cfg.title)
        .forEach((l) => this.map.removeLayer(l));
    } else {
      let layer;
      if (cfg.type === 'WMS') {
        layer = this.createWmsLayer(cfg);
      } else {
        layer = this.createGpkgLayer(cfg);
      }
      this.map.addLayer(layer);
    }
    cfg.visible = !cfg.visible;
  }

  private draw!: Draw;

  activateMeasure(type: 'Point' | 'LineString' | 'Polygon'): void {
    if (this.draw) {
      this.map.removeInteraction(this.draw);
    }
    this.measureSource.clear();

    const drawOptions: {
      source: VectorSource;
      type: 'Point' | 'LineString' | 'Polygon';
      maxPoints?: number;
    } = {
      source: this.measureSource,
      type,
    };

    if (type === 'LineString') {
      drawOptions.maxPoints = 2;
    }

    this.draw = new Draw(drawOptions);
    this.map.addInteraction(this.draw);

    this.draw.on('drawend', (evt) => {
      const geom = evt.feature.getGeometry() as Geometry;
      this.map.removeInteraction(this.draw);

      if (type === 'Point') {
        const coord = (geom as any).getCoordinates() as [number, number];
        const lonLat = transform(coord, 'EPSG:3116', 'EPSG:4326') as [
          number,
          number
        ];
        const msg = `<b>Coordenada:</b> ${lonLat[0].toFixed(
          6
        )}, ${lonLat[1].toFixed(6)}`;
        this.snackBar.openFromComponent(MeasureSnackbarComponent, {
          data: { message: msg },
          panelClass: ['polygon-snackbar'],
          duration: 10000,
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      } else if (type === 'LineString') {
        const coords = (geom as any).getCoordinates() as [number, number][];
        const ll = coords.map(
          (c) => transform(c, 'EPSG:3116', 'EPSG:4326') as [number, number]
        );
        const [p1, p2] = ll;
        const length = getLength(geom, {
          projection: this.map.getView().getProjection(),
        });
        const msg =
          `<b>Punto 1:</b> ${p1[0].toFixed(6)}, ${p1[1].toFixed(6)}<br>` +
          `<b>Punto 2:</b> ${p2[0].toFixed(6)}, ${p2[1].toFixed(6)}<br>` +
          `<b>Longitud:</b> ${length.toFixed(2)} m`;

        this.snackBar.openFromComponent(MeasureSnackbarComponent, {
          data: { message: msg },
          panelClass: ['line-snackbar'],
          duration: 10000,
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      } else if (type === 'Polygon') {
        const area = getArea(geom, {
          projection: this.map.getView().getProjection(),
        });
        const diameter = 2 * Math.sqrt(area / Math.PI);

        const msg =
          `<b>Área:</b> ${area.toFixed(2)} m²<br>` +
          `<b>Diámetro equiv.:</b> ${diameter.toFixed(2)} m`;

        this.snackBar.openFromComponent(MeasureSnackbarComponent, {
          data: { message: msg },
          panelClass: ['polygon-snackbar'],
          duration: 10000,
          horizontalPosition: 'right',
          verticalPosition: 'top',
        });
      }
    });
  }

  clearMeasurements(): void {
    if (this.draw) {
      this.map.removeInteraction(this.draw);
    }
    this.measureSource.clear();
  }

  async onUploadGeoPackage(evt: Event) {
    const input = evt.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];
    const arrayBuffer = await file.arrayBuffer();

    const uint8 = new Uint8Array(arrayBuffer);
    const gpkg = await GeoPackageAPI.open(uint8);
    const tables = gpkg.getFeatureTables();

    tables.forEach((tableName: string) => {
      const title = `${file.name.replace('.gpkg', '')} / ${tableName}`;
      const cfg: any = {
        title,
        type: 'GPKG',
        visible: true,
        tableName,
        gpkg,
      };
      this.layersConfig.push(cfg);
      const layer = this.createGpkgLayer(cfg);
      this.map.addLayer(layer);
    });
  }

  private createGpkgLayer(cfg: any): VectorLayer {
    const { gpkg, tableName, title } = cfg;
    const geojson = gpkg.iterateGeoJSONFeatures(tableName!);
    const featuresGeoJSON = [];
    for (let feat of geojson) {
      featuresGeoJSON.push(feat);
    }
    const format = new GeoJSON();
    const features = format.readFeatures(
      {
        type: 'FeatureCollection',
        features: featuresGeoJSON,
      },
      {
        featureProjection: this.map.getView().getProjection(),
      }
    );

    const source = new VectorSource({ features });
    const layer = new VectorLayer({
      source,
      style: new Style({
        stroke: new Stroke({ color: '#3399CC', width: 2 }),
        fill: new Fill({ color: 'rgba(51,153,204,0.1)' }),
      }),
    });
    layer.set('title', title);
    return layer;
  }
}
