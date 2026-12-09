import { expect, test } from "@playwright/test";
import { expectImagesLoaded, fetchJson, watchForProblems } from "./helpers";

type PlaceList = { data: Array<{ slug: string; name: string }> };

test("home page shows places with working images", async ({ page }) => {
  const watcher = watchForProblems(page);
  await page.goto("/");
  await expect(page).toHaveTitle(/Travel Explore/);
  await expect(page.locator('a[href^="/locations/"]').first()).toBeVisible();
  await expectImagesLoaded(page);
  watcher.assertClean();
});

test("locations list: sort survives a reload", async ({ page }) => {
  const watcher = watchForProblems(page);
  await page.goto("/locations?sort=newest");
  await expect(page.locator("article").first()).toBeVisible();
  const first = await page.locator("article h3").first().innerText();
  await page.reload();
  await expect(page).toHaveURL(/sort=newest/);
  await expect(page.locator("article h3").first()).toHaveText(first);
  await expectImagesLoaded(page);
  watcher.assertClean();
});

test("search without accents finds Chợ Bến Thành", async ({ page }) => {
  await page.goto("/locations?q=ben%20thanh");
  await expect(page.locator("article h3", { hasText: "Bến Thành" }).first()).toBeVisible();
});

test("place detail loads with gallery and reviews", async ({ page }) => {
  const watcher = watchForProblems(page);
  const { data } = await fetchJson<PlaceList>("/api/places?limit=1&sortBy=rating_desc");
  const place = data[0]!;
  await page.goto(`/locations/${place.slug}`);
  await expect(page.locator("h1")).toContainText(place.name.trim());
  await expect(page).toHaveTitle(new RegExp(place.name.trim()));
  await expect(page.getByRole("heading", { name: /Đánh giá/ }).first()).toBeVisible();
  await expectImagesLoaded(page);
  watcher.assertClean();
});

test("unknown place shows the not-found page without error toasts", async ({ page }) => {
  await page.goto("/locations/khong-ton-tai-123");
  await expect(page.getByText(/không tìm thấy/i).first()).toBeVisible();
  await expect(page.getByText("Không thể tải đánh giá")).toHaveCount(0);
});
