<p align="center"><img src="docs/assets/banner.svg" width="100%" alt="Geo App: GeoServer web map with measuring and GeoPackage"></p>

A small Angular web map that shows WMS layers from a local GeoServer (parks and rural parcels), lets you measure points, lines and areas, and loads GeoPackage files in the browser. Carlos Mora built it in July 2025 during his contract work at IGAC (Instituto Geográfico Agustín Codazzi), Colombia's geographic and cadastral institute. The interface is in Spanish.

> **Status:** finished in 2025. Kept as an archive; not maintained.

## What it does

- OpenStreetMap base map with two GeoServer WMS layers, "Parques" and "Predios Rurales Estrato", that can be switched on and off.
- Click a feature to see its attributes in a popup (WMS GetFeatureInfo for GeoServer layers, properties for loaded vector features).
- Measuring tools: a point's coordinates, the length of a two-point line, and the area of a polygon with its equivalent diameter.
- Loads a `.gpkg` file in the browser with sql.js and adds each feature table as a vector layer.
- Works in EPSG:3116, registered with proj4, and reports coordinates in WGS84.

```mermaid
flowchart LR
  B[Angular + OpenLayers] -->|/geoserver proxy| G[GeoServer :8080 WMS]
  U[.gpkg file] -->|sql.js in the browser| B
  B --> O[OpenStreetMap tiles]
```

## Stack

Angular 19 (standalone, SSR) · Angular Material · OpenLayers 10 · proj4 · @ngageoint/geopackage · GeoServer

## Run it

Untested since 2025. From `package.json`:

```bash
npm install
npm start       # ng serve; /geoserver is proxied to http://localhost:8080 (proxy.conf.json)
npm run build
npm run serve:ssr:geo-app
```

It expects a GeoServer on port 8080 with a `geo-app` workspace that publishes the `parques` and `predioRurales` layers; those data are not in the repository.

## Structure

```
src/app/map/
  map.component.ts            map, layers, measuring, GeoPackage loading, popups
  map.component.html          layer list and tool buttons
  measure-snackbar.component.ts  measurement results
src/assets/sql-wasm.wasm      sql.js engine for GeoPackage
src/server.ts                 Angular SSR server
proxy.conf.json               dev proxy to GeoServer
```

## Credits

Carlos Mora.
