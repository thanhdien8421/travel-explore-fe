import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiService } from "@/lib/api";

/** Browser globals the API client touches when a session expires. */
function fakeBrowser() {
  const store = new Map<string, string>([
    ["auth_token", "t"],
    ["auth_user", "{}"],
  ]);
  const location = { href: "/locations" };
  vi.stubGlobal("window", { location });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  });
  return { store, location };
}

function respond(status: number, body: unknown, contentType = "application/json") {
  return vi.fn().mockResolvedValue(
    new Response(typeof body === "string" ? body : JSON.stringify(body), {
      status,
      headers: { "Content-Type": contentType },
    })
  );
}

describe("api client error handling", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("logs out on 401 for an authenticated request", async () => {
    const { store, location } = fakeBrowser();
    vi.stubGlobal("fetch", respond(401, { error: "Invalid or expired token" }));
    await expect(apiService.getMyStats("expired")).rejects.toThrow(/hết hạn/);
    expect(store.has("auth_token")).toBe(false);
    expect(store.has("auth_user")).toBe(false);
    expect(location.href).toBe("/");
  });

  it("does NOT log out on 403 (not allowed is not expired)", async () => {
    const { store, location } = fakeBrowser();
    vi.stubGlobal("fetch", respond(403, { error: "Forbidden: insufficient role" }));
    await expect(apiService.getMyStats("valid")).rejects.toThrow("Forbidden: insufficient role");
    expect(store.has("auth_token")).toBe(true);
    expect(location.href).toBe("/locations");
  });

  it("surfaces the server's message", async () => {
    fakeBrowser();
    vi.stubGlobal("fetch", respond(400, { message: "Name and ward are required" }));
    await expect(apiService.getMyStats("valid")).rejects.toThrow("Name and ward are required");
  });

  it("copes with a non-JSON gateway error page", async () => {
    fakeBrowser();
    vi.stubGlobal("fetch", respond(502, "<html>Bad gateway</html>", "text/html"));
    await expect(apiService.getMyStats("valid")).rejects.toThrow(/502/);
  });

  it("geocodes through our API, not nominatim.openstreetmap.org", async () => {
    fakeBrowser();
    const fetchMock = respond(200, { data: [{ lat: 10.77, lon: 106.7, displayName: "Bến Thành" }] });
    vi.stubGlobal("fetch", fetchMock);
    const results = await apiService.geocodeSearch("chợ bến thành", "token");
    expect(results[0]!.displayName).toBe("Bến Thành");
    const calledUrl = String(fetchMock.mock.calls[0]![0]);
    expect(calledUrl).toContain("/api/geocode/search?q=");
    expect(calledUrl).not.toContain("openstreetmap");
  });
});
