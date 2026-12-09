import { describe, expect, it, vi } from "vitest";
import type * as Leaflet from "leaflet";
import { addBaseTiles, getTileProviders, pinSvg, TILE_FAILURE_THRESHOLD, TILE_PROVIDERS } from "@/lib/map";

/** Just enough of Leaflet to drive addBaseTiles: layers whose events we fire by hand. */
function fakeLeaflet() {
  type Handler = () => void;
  const layers: Array<{ url: string; handlers: Record<string, Handler[]>; removed: boolean; fire: (e: string) => void }> = [];
  const map = {
    removeLayer: (layer: { removed: boolean }) => {
      layer.removed = true;
    },
  };
  const L = {
    tileLayer: (url: string) => {
      const layer = {
        url,
        handlers: {} as Record<string, Handler[]>,
        removed: false,
        on(event: string, handler: Handler) {
          (this.handlers[event] ??= []).push(handler);
          return this;
        },
        addTo() {
          return this;
        },
        fire(event: string) {
          for (const handler of this.handlers[event] ?? []) handler();
        },
      };
      layers.push(layer);
      return layer;
    },
  };
  return { L: L as unknown as typeof Leaflet, map: map as unknown as Leaflet.Map, layers };
}

describe("map tiles", () => {
  it("starts with the OSM France server (reachable where VN DNS blocks openstreetmap.org)", () => {
    expect(TILE_PROVIDERS[0]!.url).toContain("tile.openstreetmap.fr");
    expect(TILE_PROVIDERS.some((p) => p.url.includes("tile.openstreetmap.org"))).toBe(true);
  });

  it("every provider credits OpenStreetMap", () => {
    for (const provider of TILE_PROVIDERS) expect(provider.attribution).toContain("OpenStreetMap");
  });

  it("switches to the next provider when tiles keep failing", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { L, map, layers } = fakeLeaflet();
    const seen: string[] = [];
    addBaseTiles(L, map, (p) => seen.push(p.name));

    for (let i = 0; i < TILE_FAILURE_THRESHOLD; i++) layers[0]!.fire("tileerror");
    expect(layers[0]!.removed).toBe(true);
    expect(seen).toEqual([TILE_PROVIDERS[0]!.name, TILE_PROVIDERS[1]!.name]);

    // Last provider also failing: stays on it rather than leaving a blank map.
    for (let i = 0; i < TILE_FAILURE_THRESHOLD + 2; i++) layers[1]!.fire("tileerror");
    expect(seen).toEqual(TILE_PROVIDERS.slice(0, 2).map((p) => p.name));
    expect(layers).toHaveLength(2);
  });

  it("keeps a provider that has loaded tiles even if some fail later", () => {
    const { L, map, layers } = fakeLeaflet();
    addBaseTiles(L, map);
    layers[0]!.fire("tileload");
    for (let i = 0; i < 10; i++) layers[0]!.fire("tileerror");
    expect(layers).toHaveLength(1);
    expect(layers[0]!.removed).toBe(false);
  });

  it("puts NEXT_PUBLIC_MAP_TILE_URL first when set", () => {
    vi.stubEnv("NEXT_PUBLIC_MAP_TILE_URL", "https://tiles.example.com/{z}/{x}/{y}.png");
    expect(getTileProviders()[0]!.url).toBe("https://tiles.example.com/{z}/{x}/{y}.png");
    vi.unstubAllEnvs();
    expect(getTileProviders()[0]!.name).toBe(TILE_PROVIDERS[0]!.name);
  });
});

describe("pins", () => {
  it("is self-contained SVG (no image URLs to block)", () => {
    const svg = pinSvg("blue");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });

  it("only allows short alphanumeric labels inside the SVG", () => {
    expect(pinSvg("red", 12)).toContain(">12</text>");
    expect(pinSvg("red", "<script>")).not.toContain("<script>");
  });
});
