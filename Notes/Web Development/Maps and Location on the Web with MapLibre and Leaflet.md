---
created: 2026-12-01
updated: 2026-12-01
tags: [web-development, maps, maplibre, leaflet, geolocation, postgis, geocoding, pmtiles, openstreetmap]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Add maps to a website or web app without surprise bills: MapLibre GL JS 6 vs Leaflet vs Google/Mapbox, free and paid tile sources (OpenFreeMap, OSM vector tiles, self-hosted PMTiles on R2, MapTiler/Stadia), React wrappers, markers and clustering, store/event locators backed by PostGIS radius and bounding-box queries, geocoding rules (Nominatim policy), the Geolocation API and privacy, accessible list fallbacks, lazy loading, and custom game-world maps with Leaflet CRS.Simple — with complete code."
use-when: ["adding a map, store locator, event map or 'near me' search to a website", "choosing a map library and tile provider without a per-load bill", "storing locations and querying by distance or map bounds in Postgres", "building an interactive map of a game world for a wiki or fan site", "handling user location and geocoding within usage policies and privacy law"]
stack: [maplibre-gl, leaflet, react, react-map-gl, pmtiles, postgis, postgres, typescript, cloudflare-r2]
level: intermediate
verified: 2026-12-01
---

# Maps and Location on the Web with MapLibre and Leaflet

> [!summary] TL;DR
> - **Default library: MapLibre GL JS 6.x** (open source, BSD-3, WebGL vector maps; 6.20.0 on npm 2026-12-01). Use **Leaflet 1.9.4** for simple raster maps, game-world maps and tiny bundles (Leaflet 2.0 is at beta 5 — not yet stable). Google Maps or Mapbox only when you need their data (Places, Street View) and accept keys and per-load billing.
> - **Tiles cost money, not the library.** Free options: **OpenFreeMap** (no keys, no limits on map views, commercial use allowed, donation-funded), self-hosted **Protomaps PMTiles** on R2/S3 (one file, pennies). The OSMF raster and vector tile servers are **best-effort, not for heavy or commercial-scale use**.
> - **Show attribution** ("© OpenStreetMap contributors" plus the tile provider) — it is a licence requirement, not decoration.
> - **Back "near me" with PostGIS**: `geography(Point, 4326)`, GiST index, `ST_DWithin` for radius, `<->` for nearest, `&&` with a bbox for "search this area". Return ≤ 500 points; cluster on the client.
> - **Geocoding is the hidden cost.** Nominatim's public server: max 1 request/second, no autocomplete, cache results. For autocomplete use a paid geocoder or self-host Photon/Pelias.
> - **Maps are not accessible on their own** — always render the same results as a **list**, and lazy-load the map (static preview until interaction).

## Use this note when
- A site needs a map: contact page, store/event locator, delivery zones, community meetups, a fleet or tracker view, a game-world map.
- Picking a library and tile provider for a commercial site without per-view surprises.
- Storing coordinates and querying by distance or viewport.
- Wrong note? Native mobile maps, geofencing and background location: [[Location, Maps and Geofencing in Mobile Apps]]. Data-heavy charts: [[Data Visualisation and Chart Design]]. Heavy third-party embeds and facades: [[Web Performance and Core Web Vitals]]. Postgres basics and pooling: [[Databases SQL Engines and NoSQL]]. Tilemaps *inside* a game: [[Tilemaps and Level Design Workflow]].

## Library picker (checked 2026-12-01)

| Library | Version | Licence / cost | Rendering | Pick when |
|---|---|---|---|---|
| **MapLibre GL JS** `maplibre-gl` | 6.20.0 (v6 major shipped 2026-07, breaking from v5) | BSD-3, free | WebGL vector tiles, rotation, pitch, 3D terrain, globe | Default for modern sites and apps; styled maps; many points |
| **Leaflet** `leaflet` | 1.9.4 stable; 2.0.0-beta.5 on the `beta` tag | BSD-2, free | DOM/SVG/Canvas raster tiles | Simple maps, older devices, game-world maps (`CRS.Simple`), smallest learning curve |
| **OpenLayers** `ol` | not checked | BSD-2, free | Canvas/WebGL | GIS-heavy apps: projections, WMS/WFS, editing |
| **deck.gl** | not checked | MIT | WebGL layers over MapLibre/Google | 100k–millions of points, heatmaps, trips animation |
| **Mapbox GL JS v3** | not checked | Proprietary terms, token, billed per map load after free tier | WebGL | You want Mapbox styles/data and accept billing |
| **Google Maps JS API** | — | Key, billed per load after monthly free usage (**check current pricing**) | Google | You need Places autocomplete, Street View, Google's POI data |
| **Static map image** | — | Provider-dependent | `<img>` | Contact page "where we are" — no JS at all |

React and framework wrappers:

| Package | Version (2026-12-01) | Notes |
|---|---|---|
| `react-map-gl` / `@vis.gl/react-maplibre` | 8.1.3 | Declarative `<Map>`, `<Marker>`, `<Source>`, `<Layer>`; import from `react-map-gl/maplibre` or the scoped package |
| `react-leaflet` | not checked | v4/v5 for React 18/19 with Leaflet 1.9 (**check** compatibility before Leaflet 2) |
| `svelte-maplibre-gl` | 1.4.1 | Svelte 5 components |

## Tile sources and what they cost

| Source | Type | Cost | Limits / rules | Good for |
|---|---|---|---|---|
| **OpenFreeMap** (`tiles.openfreemap.org`) | Vector (OpenMapTiles schema), styles Liberty, Bright, Positron, Dark, Fiord, 3D | Free, donation-funded | No keys, no cookies, no stated view limits; offline downloads capped (3,000 tiles / 50 MB per download); attribution required | Most small and medium sites |
| **OSMF vector tiles** (`vector.openstreetmap.org`, Shortbread schema) | Vector | Free, best-effort | No SLA; may block problem traffic without notice; valid User-Agent/Referer; cache ≥ 7 days; **no bulk download/offline** | Low-traffic, non-commercial projects |
| **OSMF raster** (`tile.openstreetmap.org`) | Raster PNG | Free, best-effort | Heavy use forbidden without permission; Referer and User-Agent required; don't hard-code URLs in apps | Prototypes, low traffic only |
| **Protomaps PMTiles, self-hosted** | Vector, one `.pmtiles` file on R2/S3 + HTTP range requests | Storage + requests (R2 has free egress) | You build or download the extract; update monthly-ish | Production with predictable cost, offline-capable, privacy (no third-party requests) |
| **MapTiler / Stadia / Thunderforest / Mapbox / Google** | Vector/raster, hosted | Free tier then per-request or per-load (**check pricing**) | Keys; domain restrictions | Polished styles, satellite imagery, SLAs |
| **Your own tile server** (Martin, Tegola, pg_tileserv from PostGIS) | Vector from your DB | Your server | You run it | Your own data layers (parcels, zones, live assets) |

Rules of thumb:
- **Never ship a hosted-provider key that has no domain restriction.** Map keys are public in the browser by design; restrict by HTTP referrer/origin in the provider dashboard and set a budget alert.
- Every tile request sends the visitor's IP to the tile host. For EU/UK privacy-sensitive sites, self-hosted PMTiles avoids a third-party processor; otherwise list the provider in your privacy notice. See [[GDPR and Data Protection for Small Apps]].

## MapLibre: a complete map in plain TypeScript

Not run — check before use. `maplibre-gl` 6.x, Vite.

```ts
// src/map.ts
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export function createMap(container: HTMLElement) {
  const map = new maplibregl.Map({
    container,
    style: "https://tiles.openfreemap.org/styles/liberty",  // free, no key
    center: [-0.1276, 51.5072],                            // [lng, lat] — longitude first!
    zoom: 11,
    attributionControl: { compact: true },                 // keep attribution visible
    cooperativeGestures: true,                             // page scroll is not hijacked; ctrl/two-finger to zoom
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  map.addControl(new maplibregl.GeolocateControl({ trackUserLocation: false }), "top-right");
  map.addControl(new maplibregl.ScaleControl({ unit: "metric" }));
  return map;
}
```

Key gotchas:
- **Coordinates are `[longitude, latitude]`** in MapLibre, GeoJSON and PostGIS (`ST_MakePoint(lng, lat)`). Leaflet and most humans use `[lat, lng]`. This is the most common map bug.
- The container needs an explicit **height** (`height: 60vh` or a flex child), or the map renders 0 px tall.
- `cooperativeGestures` avoids the "trapped in the map while scrolling the page" problem on phones.
- v6 is a breaking major — read the official v5 → v6 migration guide before upgrading old code; examples online are mostly v4/v5.

### Many points: GeoJSON source with clustering

Not run — check before use.

```ts
// src/points.ts
import type { Map, GeoJSONSource } from "maplibre-gl";

export type Place = { id: string; name: string; lng: number; lat: number; category: string };

export function addPlaces(map: Map, places: Place[], onSelect: (id: string) => void) {
  const data: GeoJSON.FeatureCollection<GeoJSON.Point> = {
    type: "FeatureCollection",
    features: places.map((p) => ({
      type: "Feature",
      id: p.id,
      geometry: { type: "Point", coordinates: [p.lng, p.lat] },
      properties: { id: p.id, name: p.name, category: p.category },
    })),
  };

  map.addSource("places", { type: "geojson", data, cluster: true, clusterRadius: 50, clusterMaxZoom: 14 });

  map.addLayer({
    id: "clusters", type: "circle", source: "places", filter: ["has", "point_count"],
    paint: {
      "circle-color": "#2563EB",
      "circle-radius": ["step", ["get", "point_count"], 16, 25, 22, 100, 28],
      "circle-stroke-width": 2, "circle-stroke-color": "#ffffff",
    },
  });
  map.addLayer({
    id: "cluster-count", type: "symbol", source: "places", filter: ["has", "point_count"],
    layout: { "text-field": ["get", "point_count_abbreviated"], "text-size": 13, "text-font": ["Noto Sans Bold"] },
    paint: { "text-color": "#ffffff" },
  });
  map.addLayer({
    id: "place", type: "circle", source: "places", filter: ["!", ["has", "point_count"]],
    paint: { "circle-color": "#DC2626", "circle-radius": 7, "circle-stroke-width": 2, "circle-stroke-color": "#ffffff" },
  });

  map.on("click", "clusters", async (e) => {
    const f = e.features?.[0]; if (!f) return;
    const src = map.getSource("places") as GeoJSONSource;
    const zoom = await src.getClusterExpansionZoom(f.properties!.cluster_id);   // promise-based in v5+ (check v6)
    map.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
  });
  map.on("click", "place", (e) => { const id = e.features?.[0]?.properties?.id; if (id) onSelect(id); });
  for (const layer of ["clusters", "place"]) {
    map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
    map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
  }
}
```

The `text-font` names must exist in the style's glyph set — check the style JSON (`"glyphs"` URL and fonts used by its layers). Wrong font names silently render no text.

When to use DOM markers (`new maplibregl.Marker()`) instead: fewer than ~100 points that need rich HTML. GeoJSON layers scale to tens of thousands; deck.gl beyond that.

### Self-hosted PMTiles on R2

Not run — check before use. `pmtiles` 4.x, MapLibre 6.x.

```ts
import maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";

const protocol = new Protocol();
maplibregl.addProtocol("pmtiles", protocol.tile);

// In your style JSON (served from your own domain):
// "sources": { "protomaps": { "type": "vector",
//    "url": "pmtiles://https://maps.example.com/basemap-2026-11.pmtiles",
//    "attribution": "© <a href=\"https://openstreetmap.org/copyright\">OpenStreetMap</a> contributors" } }
```

Setup outline:
1. Download a planet or regional extract build from Protomaps (or `pmtiles extract` a bounding box for one country/city — much smaller).
2. Upload to R2/S3 behind a custom domain; enable CORS for `GET`/`HEAD` with `Range` header from your site origin.
3. Generate a style with `@protomaps/basemaps` (5.7.x on npm) for light/dark flavours, host glyphs and sprites yourself.
4. Cache: set `Cache-Control: public, max-age=86400` and version the filename monthly.
Storage and egress maths: [[File Storage and CDNs]].

## React with react-map-gl

Not run — check before use. `react-map-gl` 8.x (`react-map-gl/maplibre`), React 19.

```tsx
"use client";
import Map, { Marker, NavigationControl, Popup, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { useRef, useState } from "react";

type Place = { id: string; name: string; lng: number; lat: number; address: string };

export function PlacesMap({ places, selectedId, onSelect, onBoundsChange }: {
  places: Place[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onBoundsChange: (bbox: [number, number, number, number]) => void;
}) {
  const ref = useRef<MapRef>(null);
  const selected = places.find((p) => p.id === selectedId) ?? null;

  return (
    <Map
      ref={ref}
      initialViewState={{ longitude: -98.5, latitude: 39.8, zoom: 3.5 }}
      mapStyle="https://tiles.openfreemap.org/styles/positron"
      style={{ width: "100%", height: "70vh" }}
      cooperativeGestures
      onMoveEnd={() => {
        const b = ref.current?.getBounds();
        if (b) onBoundsChange([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
      }}
    >
      <NavigationControl position="top-right" showCompass={false} />
      {places.length <= 100 && places.map((p) => (
        <Marker key={p.id} longitude={p.lng} latitude={p.lat} anchor="bottom"
                onClick={(e) => { e.originalEvent.stopPropagation(); onSelect(p.id); }}>
          <button className="pin" aria-label={p.name} />
        </Marker>
      ))}
      {selected && (
        <Popup longitude={selected.lng} latitude={selected.lat} anchor="top" onClose={() => onSelect(null)} closeOnClick={false}>
          <strong>{selected.name}</strong><br />{selected.address}
        </Popup>
      )}
    </Map>
  );
}
```

Next.js: render the map in a Client Component and load it with `dynamic(() => import("./PlacesMap"), { ssr: false })` — MapLibre needs `window` and WebGL. Astro: `client:visible` so it hydrates only when scrolled into view.

## Leaflet: simple raster map

Not run — check before use. `leaflet` 1.9.4.

```ts
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const map = L.map("map", { scrollWheelZoom: false }).setView([48.8566, 2.3522], 12);   // [lat, lng] in Leaflet
L.tileLayer("https://{s}.tile.example-provider.com/{z}/{x}/{y}.png?key=YOUR_PUBLIC_RESTRICTED_KEY", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, &copy; Provider',
}).addTo(map);
L.marker([48.8584, 2.2945]).addTo(map).bindPopup("Meetup venue");
```

Bundlers break Leaflet's default marker icon paths; import the icon images and set `L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl })`, or use `L.divIcon` with your own CSS. Leaflet 2.0 changes to ES modules, classes instead of factories (`new Map()` vs `L.map()`), and pointer events — plugins need updates; stay on 1.9.4 for production until 2.0 is stable.

## Backend: storing places and querying by distance (PostGIS)

Not run — check before use. Postgres 16–19 + PostGIS 3.x.

```sql
create extension if not exists postgis;

create table places (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null,
  name        text not null,
  category    text not null,
  address     text not null,
  location    geography(Point, 4326) not null,      -- metres-based distance maths
  published   boolean not null default true,
  updated_at  timestamptz not null default now()
);
create index places_location_gix on places using gist (location);
create index places_org on places (org_id) where published;

-- Insert: note ST_MakePoint(lng, lat)
insert into places (org_id, name, category, address, location)
values ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography);

-- 1) Within radius, nearest first (uses the GiST index via ST_DWithin)
select id, name, address,
       ST_X(location::geometry) as lng, ST_Y(location::geometry) as lat,
       round(ST_Distance(location, ST_MakePoint($2, $1)::geography)) as metres
from places
where published and ST_DWithin(location, ST_MakePoint($2, $1)::geography, $3)   -- $1 lat, $2 lng, $3 metres
order by location <-> ST_MakePoint($2, $1)::geography
limit 50;

-- 2) "Search this area": everything inside the visible bounding box
select id, name, ST_X(location::geometry) as lng, ST_Y(location::geometry) as lat
from places
where published
  and location && ST_MakeEnvelope($1, $2, $3, $4, 4326)::geography              -- west, south, east, north
limit 500;
```

No PostGIS (SQLite, D1, or a managed DB without extensions)? Store `lat`/`lng` as `double precision`, prefilter with a bounding box on indexed columns, then compute haversine distance in SQL or code. Fine up to ~100k rows. For SQLite there is also SpatiaLite; for big datasets use H3 or geohash cells as an indexed column.

### API endpoint with validation

Not run — check before use. Hono 4 + `postgres` driver + Zod 4.

```ts
import { Hono } from "hono";
import { z } from "zod";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!);
export const places = new Hono();

const Near = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().int().min(100).max(100_000).default(25_000),
});
const BBox = z.object({ bbox: z.string() }).transform(({ bbox }, ctx) => {
  const n = bbox.split(",").map(Number);
  const [w, s, e, nn] = n;
  if (n.length !== 4 || n.some((x) => !Number.isFinite(x)) || w < -180 || e > 180 || s < -90 || nn > 90 || s >= nn) {
    ctx.addIssue({ code: "custom", message: "bbox must be west,south,east,north" }); return z.NEVER;
  }
  if ((e - w) * (nn - s) > 400) { ctx.addIssue({ code: "custom", message: "area too large, zoom in" }); return z.NEVER; }
  return { w, s, e, n: nn };
});

places.get("/places/near", async (c) => {
  const q = Near.parse(c.req.query());
  const rows = await sql`
    select id, name, address, ST_X(location::geometry) lng, ST_Y(location::geometry) lat,
           round(ST_Distance(location, ST_MakePoint(${q.lng}, ${q.lat})::geography)) metres
    from places
    where published and ST_DWithin(location, ST_MakePoint(${q.lng}, ${q.lat})::geography, ${q.radius})
    order by location <-> ST_MakePoint(${q.lng}, ${q.lat})::geography
    limit 50`;
  c.header("Cache-Control", "public, max-age=60");
  return c.json(rows);
});

places.get("/places/in-view", async (c) => {
  const b = BBox.parse(c.req.query());
  const rows = await sql`
    select id, name, ST_X(location::geometry) lng, ST_Y(location::geometry) lat
    from places
    where published and location && ST_MakeEnvelope(${b.w}, ${b.s}, ${b.e}, ${b.n}, 4326)::geography
    limit 500`;
  return c.json(rows);
});
```

Round coordinates in cache keys (e.g. to 3 decimals ≈ 100 m) so nearby requests share CDN cache entries. Antimeridian-crossing boxes (west > east) need splitting into two boxes — handle or reject.

## Geocoding (address ↔ coordinates)

| Option | Cost | Rules | Use for |
|---|---|---|---|
| **Nominatim public** (`nominatim.openstreetmap.org`) | Free | Max **1 request/second**, identifying User-Agent/Referer, **no autocomplete/search-as-you-type**, cache results, attribution | Occasional server-side geocoding (admin saves an address) |
| **Self-hosted Nominatim / Photon / Pelias** | Server + disk (country extracts are manageable; planet is large) | Your rules | Autocomplete, high volume, privacy |
| **Commercial** (Google Places, Mapbox, MapTiler, Geoapify, OpenCage, Stadia…) | Free tier then per request (**check pricing**) | Storage/caching terms vary — some forbid storing results | Autocomplete UX, global quality |
| **Browser Geolocation API** | Free | Needs HTTPS and user permission | "Use my location" |
| **IP geolocation** | Free/cheap databases | City-level at best, often wrong | Default map centre only |

Rules:
- Geocode **on save** (server side), store coordinates, never geocode the same address on every page view.
- Debounce autocomplete (250–300 ms), require ≥ 3 characters, and cancel stale requests with `AbortController`.
- Read the provider's terms on **storing** results — some only allow display on their own map.

## User location: Geolocation API and privacy

Not run — check before use.

```ts
export function getUserLocation(timeoutMs = 8000): Promise<{ lat: number; lng: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (err) => reject(err),                                      // 1 denied, 2 unavailable, 3 timeout
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 5 * 60_000 },
    );
  });
}
```

- Ask **only after a click** on "Use my location", never on page load (browsers penalise and users deny).
- Always offer a postcode/city box as the alternative.
- Round coordinates before sending them to your server (2–3 decimals is enough for "near me") and do not log them. Precise location is **sensitive personal information** under several US state laws (e.g. CPRA "precise geolocation") and personal data under UK/EU GDPR — see [[GDPR and Data Protection for Small Apps]].
- Permissions-Policy: if your page is embedded, the parent must allow `geolocation` for your iframe.

## Accessibility and the list view

Maps are visual and pointer-heavy. Make the **list the primary interface** and the map an enhancement:
- Results list (name, address, distance, opening hours, link to directions) rendered in HTML, in the same order as the map.
- Selecting a list item highlights the pin and pans the map; selecting a pin scrolls to and focuses the list item.
- The map container gets `role="region"` and an `aria-label` ("Map of 12 stores near Leeds"); interactive pins are buttons with names.
- Keyboard: MapLibre supports arrow-key panning and +/- zoom when the canvas is focused; do not trap focus.
- "Get directions" links open the user's map app: `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG` or `geo:` URIs on Android, `maps://` on Apple devices (**check** current URL schemes).
More: [[Web Accessibility WCAG 2.2 AA]].

## Performance

| Concern | Fix |
|---|---|
| MapLibre JS + CSS is large (hundreds of kB uncompressed) | Lazy-load: show a static preview image or a "Show map" button; import the map module on interaction or `IntersectionObserver` |
| LCP on contact pages | Static map image (pre-rendered once, served from your CDN) instead of a live map |
| Thousands of DOM markers | GeoJSON layer + clustering, or deck.gl |
| Re-fetch on every pan | Fetch on `moveend` with debounce, cache by rounded bbox, cancel stale requests |
| Mobile GPU memory | Limit `maxZoom`, avoid 3D terrain on low-end devices, `pixelRatio` cap |
| Third-party tile latency | Self-host PMTiles on your CDN domain; `preconnect` to the tile host |
Measurement and budgets: [[Web Performance and Core Web Vitals]].

## Custom game-world maps (Leaflet CRS.Simple)

Interactive maps for game wikis (indie games, Roblox experiences, Minecraft servers) use a big image of the world, cut into tiles, with **pixel coordinates** instead of latitude/longitude.

Pipeline:
1. Export a large world image (e.g. 16,384 × 16,384 px) from the engine — top-down orthographic camera, or stitched screenshots.
2. Cut it into a tile pyramid: `vips dzsave world.png tiles --layout google --suffix .webp[Q=85]` (libvips) or `gdal2tiles.py --profile=raster`. Upload to R2/S3 with long cache headers.
3. Store markers (chests, NPCs, bosses, spawn points) as **world coordinates** from the game, converted to pixels by a known scale and origin.

Not run — check before use. `leaflet` 1.9.4.

```ts
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const SIZE = 16384;            // full image size in px
const MAX_ZOOM = 6;            // 256 * 2^6 = 16384
const map = L.map("worldmap", { crs: L.CRS.Simple, minZoom: 1, maxZoom: MAX_ZOOM + 1, zoomSnap: 0.5 });

const toLatLng = (x: number, y: number) => map.unproject([x, y], MAX_ZOOM);   // pixel -> map coords
const bounds = L.latLngBounds(toLatLng(0, SIZE), toLatLng(SIZE, 0));

L.tileLayer("https://maps.example-game.com/world/{z}/{x}/{y}.webp", {
  bounds, maxNativeZoom: MAX_ZOOM, noWrap: true, attribution: "Map data © Example Game",
}).addTo(map);
map.fitBounds(bounds);
map.setMaxBounds(bounds.pad(0.1));

// Game world units -> image pixels (measure two reference points in-game to get these)
const WORLD_ORIGIN = { x: -4096, z: -4096 };   // world coords at image pixel (0,0)
const PX_PER_STUD = 2;
const worldToPx = (wx: number, wz: number) => [(wx - WORLD_ORIGIN.x) * PX_PER_STUD, (wz - WORLD_ORIGIN.z) * PX_PER_STUD] as const;

type Poi = { id: string; name: string; kind: "boss" | "chest" | "npc"; wx: number; wz: number };
export function addPois(pois: Poi[]) {
  const layers: Record<string, L.LayerGroup> = { boss: L.layerGroup(), chest: L.layerGroup(), npc: L.layerGroup() };
  for (const p of pois) {
    const [x, y] = worldToPx(p.wx, p.wz);
    L.marker(toLatLng(x, y), { title: p.name, alt: p.name, keyboard: true })
      .bindPopup(`<strong>${escapeHtml(p.name)}</strong>`)
      .addTo(layers[p.kind]);
  }
  Object.values(layers).forEach((l) => l.addTo(map));
  L.control.layers(undefined, { Bosses: layers.boss, Chests: layers.chest, NPCs: layers.npc }).addTo(map);
}
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
```

Add a shareable URL hash (`#x=1200&y=860&z=4`) so players can link a spot, and a search box over POI names. Roblox note: Roblox's world axes are X/Z for the ground plane (Y is up); export POIs from Studio with a plugin script or a CSV. Keep the map data in the wiki's repo so community edits are reviewed.

## What great looks like
- [ ] Library and tile source chosen from the tables; no unrestricted keys; budget alerts on any paid provider.
- [ ] Attribution visible and correct for both data (OpenStreetMap) and the tile/style provider.
- [ ] `[lng, lat]` vs `[lat, lng]` handled deliberately at every boundary (DB, API, map library).
- [ ] Map lazy-loaded; static preview or list first; `cooperativeGestures` (or scroll-wheel zoom off) so the page scrolls.
- [ ] PostGIS `geography` column with GiST index; radius via `ST_DWithin`, nearest via `<->`, viewport via `&&` + limit.
- [ ] Bbox and radius inputs validated and capped; responses cached by rounded keys.
- [ ] Geocoding on save, cached; Nominatim policy respected or a proper geocoder used for autocomplete.
- [ ] "Use my location" only after a click, with a postcode fallback; coordinates rounded, not logged.
- [ ] Accessible results list mirrors the map; pins are named buttons; directions links work on phones.
- [ ] Clustering for > 100 points; no thousands of DOM markers.

## Worked example: event finder for a mobile app's website

A community fitness app (Expo on phones) has a website with "Find a run near you" for its public events; the same API serves the app.

1. **Data**: `events` table with `location geography(Point,4326)`, `starts_at timestamptz`, `timezone text`, `capacity`, `org_id`. Organisers type an address in the admin; the server geocodes it once via a commercial geocoder (Nominatim's 1 req/s is fine at this volume too) and stores coordinates.
2. **API**: `/events/near?lat&lng&radius&from&to` and `/events/in-view?bbox&from&to`, both `ST_DWithin`/`&&` + time filters, limit 200, `Cache-Control: public, max-age=60`.
3. **Web UI** (Astro + a React island): left column list (date, name, distance), right column map with OpenFreeMap Positron style and clustering. "Search this area" button appears after the user pans (do not refetch on every move).
4. **Location**: postcode box first; "Use my location" button second; coordinates rounded to 3 decimals before calling the API.
5. **Times**: event times shown in the event's own time zone with the zone name ("Sat 7 Feb, 08:00 GMT") — see [[Dates, Times, Calendars and Booking UI on the Web]].
6. **SEO**: each event has its own page with `Event` JSON-LD including `location.geo` — [[SEO and Metadata]].
7. **Mobile app**: uses the same endpoints with native maps — [[Location, Maps and Geofencing in Mobile Apps]].
8. **Privacy notice** lists the tile provider and geocoder as recipients of IP address/address data.

## Worked example 2: interactive world map for an indie game wiki

A small studio's survival game has a fan-facing wiki built with Astro Starlight ([[Static Sites, Docs and Blogs]]).

1. **Image**: a 16k × 16k orthographic render of the world exported from the engine; tiles generated with libvips `dzsave` to WebP; ~40 MB of tiles on R2 behind `maps.example-game.com`.
2. **Map**: Leaflet 1.9.4 with `CRS.Simple`, the code above, loaded as an Astro island with `client:visible`.
3. **POIs**: `pois.json` generated from the game's level data at build time (single source of truth), with kind, name, world coordinates and a wiki slug. Popups link to the item/boss page.
4. **Layers and search**: toggles per POI kind; a search input filters and flies to a POI; URL hash for sharing.
5. **Updates**: each game patch regenerates tiles only for changed regions (store tiles under `/world/v12/` and switch the URL atomically).
6. **Accessibility**: every POI also appears in a sortable table below the map ([[Data Tables, Filters and Dashboards in React]]).
7. **No third parties**: tiles self-hosted, no API keys, no tracking — nothing to put in a cookie banner.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Uses `tile.openstreetmap.org` for a production commercial site | Violates the tile usage policy for heavy use; can be blocked without notice | OpenFreeMap, self-hosted PMTiles, or a paid provider |
| Swaps latitude and longitude | Points land in the ocean or Antarctica | MapLibre/GeoJSON/PostGIS use `[lng, lat]`; Leaflet uses `[lat, lng]` |
| Uses Mapbox GL JS v2+ thinking it is open source | Proprietary licence, token and billing | MapLibre GL JS (the open fork) |
| Stores coordinates as `geometry` and measures distance in degrees | Wrong distances, wrong radius search | `geography(Point,4326)` or transform to a metric projection |
| No spatial index | Full table scans on every pan | GiST index; query with index-aware operators |
| Calls Nominatim on every keystroke | Breaks the usage policy (no autocomplete), gets you blocked | Self-host Photon/Pelias or use a commercial autocomplete |
| Requests geolocation on page load | High denial rate, browsers may block, poor trust | Ask after a click; postcode fallback |
| Removes or hides attribution | Licence breach (ODbL) and provider terms | Keep visible attribution (compact is fine) |
| Renders 5,000 `<Marker>` components | Slow, janky, high INP | GeoJSON source + clustering |
| Map without a height | Blank map | Explicit container height |
| Loads the map on every page in the layout | Bundle bloat everywhere | Lazy-load on the pages and interaction that need it |
| Puts hosted-provider keys in the repo without referrer restrictions | Key scraped, bill runs up | Domain restrictions + budget alerts; see [[Web Security - OWASP Top 10 2025, CSP and Headers]] |

## FAQ

**MapLibre or Leaflet?** Vector basemaps, smooth zoom, rotation, styling or > 1,000 points → MapLibre. Raster tiles, game maps, minimal code, older devices → Leaflet.

**Can I use Google's map tiles inside MapLibre or Leaflet?** Only through Google's official Map Tiles API under its terms; scraping Google tile URLs is prohibited.

**Do I need consent for map tiles under GDPR?** Loading tiles from a third party sends the visitor's IP to them. Many UK/EU sites treat an embedded third-party map as needing either a legitimate-interest assessment and privacy-notice disclosure or a click-to-load consent gate; self-hosting avoids the question. Not legal advice — see [[Web Analytics, Privacy and Cookie Consent]].

**How do I draw delivery zones?** Store polygons (`geography(Polygon,4326)`), test `ST_Covers(zone, point)` on checkout; draw with a GeoJSON `fill` layer. For editing polygons in the admin use `terra-draw` or `@mapbox/mapbox-gl-draw` (MapLibre-compatible forks exist) — **check** current packages.

**How do I show live positions (couriers, buses, players)?** Push updates over SSE/WebSocket, update a GeoJSON source with `setData` at ≤ 1 Hz, interpolate on the client. Backend fan-out: [[API Styles and Realtime]].

**Offline maps in a PWA?** PMTiles extracts for a region cached via the Cache API, or MBTiles in native apps. OSMF tile servers forbid offline bulk download; OpenFreeMap caps offline downloads. See [[PWAs and Installable Web Apps]].

**Directions and routing?** Hand off to the user's map app with a directions link. If you must compute routes, self-host OSRM/Valhalla/GraphHopper or use a commercial routing API.

### More FAQ

**Dark mode maps?** Switch the style URL (`positron` ↔ `dark` on OpenFreeMap, or Protomaps light/dark flavours) on `prefers-color-scheme` change; `map.setStyle()` drops custom layers, so re-add them on `style.load`.

**What zoom shows a city vs a street?** Roughly: 3–4 country, 10–11 city, 14–15 neighbourhood, 17+ building.

## Pitfalls
- **CSS missing**: forgetting `maplibre-gl.css` or `leaflet.css` makes controls and popups appear in random places.
- **Hidden containers**: maps initialised inside a closed tab or modal render wrong; call `map.resize()` (MapLibre) or `invalidateSize()` (Leaflet) after showing.
- **SSR crashes**: map libraries touch `window` at import time; load them client-only.
- **Popups with user content**: escape HTML (`setText`/`textContent`), never `setHTML` with raw database strings.
- **Cache keys with full-precision coordinates**: every request is a cache miss; round them.
- **Antimeridian and polar boxes**: validate or split; Web Mercator cannot show the poles.
- **Map style URLs change**: keep the style URL in config, not hard-coded across components.
- **CSP**: allow `worker-src blob:` and the tile/style/glyph hosts in `connect-src` and `img-src` for MapLibre — **check** the current MapLibre CSP docs for v6.

## Unverified / changes fast
- `maplibre-gl` 6.20.0 (npm, 2026-11-27); v6 breaking changes not reviewed line by line — **check** the v5 → v6 migration guide; `getClusterExpansionZoom` promise signature assumed from v5.
- `leaflet` 1.9.4 latest stable; 2.0.0-beta.5 on the `beta` dist-tag (2026-12-01).
- `react-map-gl` 8.1.3, `pmtiles` 4.5.0, `@protomaps/basemaps` 5.7.2, `svelte-maplibre-gl` 1.4.1 (npm, 2026-12-01).
- OpenFreeMap terms (no keys, no view limits, offline caps 3,000 tiles/50 MB) — from openfreemap.org on 2026-12-01; donation-funded services can change terms.
- OSMF vector tile service policy (best-effort, no bulk/offline, cache ≥ 7 days) — operations.osmfoundation.org, 2026-12-01.
- Nominatim usage policy (1 req/s, no autocomplete) — from prior knowledge; **check** operations.osmfoundation.org/policies/nominatim.
- Google Maps Platform and Mapbox pricing and free tiers — **not checked**; change often.
- Map-app directions URL schemes — **check** current Apple/Google docs.

## Real-world references
- **OpenStreetMap.org** itself runs on Leaflet; the OSM website's vector tiles use the Shortbread schema.
- **Protomaps** (Brandon Liu): single-file PMTiles basemaps served from object storage — the reference for cheap self-hosted maps.
- **OpenFreeMap**: free hosted vector tiles, open-source deployment you can self-host.
- **Felt, Strava, Komoot**: production vector maps with heavy custom layers (Strava heatmaps as tiles).
- **Game wiki maps** (e.g. community maps for open-world games) commonly use Leaflet `CRS.Simple` with image tile pyramids.

## Sources
- MapLibre newsletters (maplibre.org/news) — v6 release July 2026, 6.x cadence; checked 2026-12-01.
- npm registry (`npm view`) — versions and dist-tags above; 2026-12-01.
- Leaflet blog and migration guide (leafletjs.com, unpkg `leaflet@2.0.0-beta.1/MIGRATION.md`) — 2.0 ESM/classes/pointer events; 2.0 still beta.
- OSMF Operations: Tile Usage Policy and Vector Tile Usage Policy (operations.osmfoundation.org/policies/tiles, /vector) — fetched 2026-12-01.
- openfreemap.org — offer, limits and attribution; fetched 2026-12-01.
- PostGIS documentation: `geography` type, `ST_DWithin`, KNN `<->`, `ST_MakeEnvelope` — stable.
- MDN Geolocation API; W3C Permissions Policy — stable.
- OpenStreetMap copyright and attribution guidelines (openstreetmap.org/copyright) — ODbL attribution requirement.

## Related
- [[Web Development MOC]] · [[Location, Maps and Geofencing in Mobile Apps]] · [[Web Performance and Core Web Vitals]] · [[Web Accessibility WCAG 2.2 AA]]
- [[Databases SQL Engines and NoSQL]] · [[Schema Design Indexes and Migrations]] · [[File Storage and CDNs]] · [[Caching and Scaling Just Enough]]
- [[GDPR and Data Protection for Small Apps]] · [[Web Analytics, Privacy and Cookie Consent]] · [[SEO and Metadata]]
- [[Data Tables, Filters and Dashboards in React]] · [[Static Sites, Docs and Blogs]] · [[PWAs and Installable Web Apps]] · [[API Styles and Realtime]]
- [[Dates, Times, Calendars and Booking UI on the Web]] · [[Embeddable Widgets and Script Snippets for Other Websites]] · [[Tilemaps and Level Design Workflow]]
