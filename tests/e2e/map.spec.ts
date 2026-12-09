import { expect, test, type Page } from "@playwright/test";
import { fetchJson, watchForProblems } from "./helpers";

type Place = { id: string; name: string; latitude: number | null; longitude: number | null };

const pins = (page: Page) => page.locator(".leaflet-marker-pane .te-map-pin");
const tiles = (page: Page) => page.locator(".leaflet-tile-pane img.leaflet-tile-loaded");

test("every place with coordinates gets a pin", async ({ page }) => {
  const watcher = watchForProblems(page);
  const { data } = await fetchJson<{ data: Place[] }>("/api/places?limit=100");
  const withCoords = data.filter((p) => p.latitude != null && p.longitude != null);
  const without = data.filter((p) => p.latitude == null || p.longitude == null).map((p) => p.name);
  if (without.length) test.info().annotations.push({ type: "not on map (no coordinates)", description: without.join(", ") });

  await page.goto("/locations/map");
  await expect(pins(page)).toHaveCount(withCoords.length);
  await expect(tiles(page).first()).toBeVisible();
  watcher.assertClean();
});

test("clicking a pin opens its popup with a working link", async ({ page }) => {
  await page.goto("/locations/map");
  await pins(page).first().click();
  const popup = page.locator(".leaflet-popup-content");
  await expect(popup).toBeVisible();
  await expect(popup.locator('a[href^="/locations/"]')).toBeVisible();
});

test("?q= from 'Xem trên bản đồ' filters the map", async ({ page }) => {
  await page.goto("/locations/map?q=ben%20thanh");
  await expect(pins(page)).toHaveCount(1);
});

test("map still works when openstreetmap.org and CARTO are blocked (VN ISP DNS)", async ({ page }) => {
  // Simulate a network that cannot resolve these hosts.
  await page.route(/(\.|\/\/)openstreetmap\.org\//, (route) => route.abort("namenotresolved"));
  await page.route(/basemaps\.cartocdn\.com/, (route) => route.abort("namenotresolved"));
  // Leaflet marker images from GitHub/cdnjs must not be needed at all.
  await page.route(/raw\.githubusercontent\.com|cdnjs\.cloudflare\.com/, (route) => route.abort("namenotresolved"));

  await page.goto("/locations/map");
  await expect(pins(page).first()).toBeVisible();
  // Falls back to the OpenStreetMap France tile server.
  await expect(page.locator('.leaflet-tile-pane img.leaflet-tile-loaded[src*="openstreetmap.fr"]').first()).toBeVisible({
    timeout: 30_000,
  });
});
