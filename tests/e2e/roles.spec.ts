import { expect, test } from "@playwright/test";
import { API_URL, DEMO_ACCOUNTS, expectImagesLoaded, signInAs, watchForProblems, type Role } from "./helpers";

test.skip(!process.env.DEMO_PASSWORD, "set DEMO_PASSWORD to run the signed-in tests");

test("login through the modal", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Đăng nhập/ }).first().click();
  await page.locator('input[type="email"]').fill(DEMO_ACCOUNTS.USER);
  await page.locator('input[type="password"]').fill(process.env.DEMO_PASSWORD!);
  await page.locator('form button[type="submit"]').click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("auth_token"))).not.toBeNull();
});

/** Pages each role must be able to open without being bounced or logged out. */
const PAGES: Record<Role, string[]> = {
  USER: ["/user", "/user/visits", "/user/plans", "/user/bookings", "/user/reviews", "/user/profile"],
  CONTRIBUTOR: ["/contributor/dashboard", "/contributor/locations", "/contributor/locations/add"],
  PARTNER: ["/partner/dashboard", "/partner/locations", "/partner/bookings"],
  ADMIN: ["/admin", "/admin/approvals", "/admin/users", "/admin/bookings", "/admin/partners"],
};

for (const role of Object.keys(PAGES) as Role[]) {
  for (const path of PAGES[role]) {
    test(`${role} opens ${path}`, async ({ page }) => {
      const watcher = watchForProblems(page);
      await signInAs(page, role);
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      // Still on the page (route guards did not bounce us to "/") and still signed in.
      expect(new URL(page.url()).pathname).toBe(path);
      expect(await page.evaluate(() => localStorage.getItem("auth_token"))).not.toBeNull();
      await expect(page.locator("main, body").first()).not.toContainText("Something went wrong");
      await expectImagesLoaded(page);
      watcher.assertClean();
    });
  }
}

test("a USER is kept out of the admin area", async ({ page }) => {
  await signInAs(page, "USER");
  await page.goto("/admin");
  await expect(page.getByText("Không có quyền truy cập")).toBeVisible();
  await expect(page.getByText("Tổng quan").first()).not.toBeVisible();
});

test("contributor's add-place form can look up an address through the API", async ({ page }) => {
  await signInAs(page, "CONTRIBUTOR");
  await page.goto("/contributor/locations/add");
  await page.getByRole("button", { name: /Thông tin chi tiết & Vị trí/ }).click();
  const geocode = page.waitForResponse((r) => r.url().includes("/api/geocode/search"));
  const search = page.getByPlaceholder("Tìm kiếm địa chỉ, địa điểm...");
  await search.fill("Nhà thờ Đức Bà Sài Gòn");
  await search.press("Enter");
  const response = await geocode;
  // 502 = the API itself could not reach Nominatim (e.g. a local backend on a
  // network whose DNS blocks *.openstreetmap.org). The form must then say so
  // and leave the map usable instead of failing silently.
  expect([200, 502]).toContain(response.status());
  if (response.status() === 502) {
    await expect(page.getByText("Không thể tìm địa chỉ lúc này")).toBeVisible();
  }
});

test("a signed-in visitor of a server-rendered place page gets their own data (visited flag)", async ({ page }) => {
  await signInAs(page, "USER");
  // The HTML comes from the cache without login; the page must then ask the API with the token.
  const authed = page.waitForRequest(
    (r) => /\/api\/places\/buu-dien-trung-tam-sai-gon$/.test(r.url()) && !!r.headers()["authorization"]
  );
  await page.goto("/locations/buu-dien-trung-tam-sai-gon");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Bưu điện");
  await authed;
});

test("admin edit form shows the saved data, including 'Địa điểm nổi bật'", async ({ page }) => {
  // A featured place with a street address and opening hours.
  const place = await (await fetch(`${API_URL}/api/places/buu-dien-trung-tam-sai-gon`)).json();
  await signInAs(page, "ADMIN");
  await page.goto(`/admin/locations/${place.id}/edit`);
  await expect(page.locator("#street_address")).toHaveValue(place.street_address);
  await page.getByRole("button", { name: /Thông tin chi tiết & Vị trí/ }).click();
  await expect(page.locator("#opening_hours")).toHaveValue(place.opening_hours);
  await expect(page.locator("#is_featured")).toBeChecked();
});

test("partner and contributor forms have no 'Địa điểm nổi bật' option", async ({ page }) => {
  for (const [role, path] of [["PARTNER", "/partner/locations/add"], ["CONTRIBUTOR", "/contributor/locations/add"]] as const) {
    await signInAs(page, role);
    await page.goto(path);
    await page.getByRole("button", { name: /Thông tin chi tiết & Vị trí/ }).click();
    await expect(page.locator("#opening_hours")).toBeVisible();
    await expect(page.locator("#is_featured")).toHaveCount(0);
  }
});
