/**
 * Shared Leaflet setup: base map tiles with automatic provider fallback, and
 * marker icons drawn as inline SVG.
 *
 * Why: some Vietnamese ISPs (e.g. VNPT DNS) do not resolve *.openstreetmap.org,
 * and raw.githubusercontent.com / cdnjs are often slow or blocked there too. So
 * the default tiles come from CARTO's CDN, and if a provider cannot load any tile
 * the map switches to the next one by itself. Markers need no network at all.
 *
 * Override the first provider with NEXT_PUBLIC_MAP_TILE_URL (a Leaflet URL
 * template such as https://{s}.example.com/{z}/{x}/{y}.png).
 */
import type * as Leaflet from "leaflet";

type LeafletModule = typeof Leaflet;

export interface TileProvider {
  name: string;
  url: string;
  attribution: string;
  subdomains?: string;
  maxZoom: number;
}

const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const TILE_PROVIDERS: TileProvider[] = [
  {
    name: "carto-voyager",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: `${OSM_ATTRIBUTION} &copy; <a href="https://carto.com/attributions">CARTO</a>`,
    subdomains: "abcd",
    maxZoom: 20,
  },
  {
    name: "osm",
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: OSM_ATTRIBUTION,
    maxZoom: 19,
  },
  {
    name: "osm-france",
    url: "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png",
    attribution: `${OSM_ATTRIBUTION} &copy; OpenStreetMap France`,
    subdomains: "abc",
    maxZoom: 19,
  },
];

export function getTileProviders(): TileProvider[] {
  const custom = process.env.NEXT_PUBLIC_MAP_TILE_URL;
  if (!custom) return TILE_PROVIDERS;
  return [{ name: "custom", url: custom, attribution: OSM_ATTRIBUTION, maxZoom: 19 }, ...TILE_PROVIDERS];
}

/** A provider is abandoned after this many failed tiles with none loaded. */
export const TILE_FAILURE_THRESHOLD = 3;

/**
 * Adds the base layer to `map`, moving to the next provider when the current one
 * fails `TILE_FAILURE_THRESHOLD` times before loading a single tile.
 * `onProviderChange` is told which provider is in use (again after each switch).
 */
export function addBaseTiles(
  L: LeafletModule,
  map: Leaflet.Map,
  onProviderChange?: (provider: TileProvider) => void
): void {
  const providers = getTileProviders();

  const switchTo = (index: number) => {
    const provider = providers[index];
    if (!provider) return;
    let loaded = 0;
    let failed = 0;
    let abandoned = false;

    const layer = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
      ...(provider.subdomains ? { subdomains: provider.subdomains } : {}),
    });
    layer.on("tileload", () => {
      loaded++;
    });
    layer.on("tileerror", () => {
      failed++;
      if (!abandoned && loaded === 0 && failed >= TILE_FAILURE_THRESHOLD && index + 1 < providers.length) {
        abandoned = true;
        console.error(`Map tiles from ${provider.name} failed; switching to ${providers[index + 1]!.name}`);
        map.removeLayer(layer);
        switchTo(index + 1);
      }
    });
    layer.addTo(map);
    onProviderChange?.(provider);
  };

  switchTo(0);
}

export type PinColor = "blue" | "red" | "green" | "orange";

const PIN_COLORS: Record<PinColor, string> = {
  blue: "#2563eb",
  red: "#dc2626",
  green: "#16a34a",
  orange: "#ea580c",
};

/** SVG markup of a map pin; exported for tests. */
export function pinSvg(color: PinColor, label?: string | number): string {
  const fill = PIN_COLORS[color];
  const text =
    label === undefined
      ? '<circle cx="14" cy="14" r="5" fill="#fff"/>'
      : `<text x="14" y="18.5" text-anchor="middle" font-size="12" font-weight="700" font-family="system-ui,sans-serif" fill="#fff">${String(label).replace(/[^0-9A-Za-z]/g, "").slice(0, 3)}</text>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40" aria-hidden="true">` +
    `<path d="M14 0C6.3 0 0 6.2 0 13.9 0 24.3 14 40 14 40s14-15.7 14-26.1C28 6.2 21.7 0 14 0z" fill="${fill}" stroke="#fff" stroke-width="1.5"/>` +
    text +
    `</svg>`
  );
}

/** A marker icon that needs no image download. */
export function pinIcon(L: LeafletModule, color: PinColor = "blue", label?: string | number): Leaflet.DivIcon {
  return L.divIcon({
    html: pinSvg(color, label),
    className: "te-map-pin",
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -36],
  });
}
