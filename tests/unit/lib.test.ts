import { describe, expect, it, vi } from "vitest";
import { escapeHtml } from "@/lib/html";
import { getRoleLabel } from "@/lib/roles";
import { formatRating, hasRating } from "@/lib/rating-utils";
import { fitWithin, jpegName, shouldCompress, COMPRESS_THRESHOLD_BYTES } from "@/lib/image-compress";

describe("escapeHtml", () => {
  it("neutralises markup used in Leaflet popups", () => {
    expect(escapeHtml(`<img src=x onerror="alert('x')">`)).toBe(
      "&lt;img src=x onerror=&quot;alert(&#39;x&#39;)&quot;&gt;"
    );
  });
  it("treats null and undefined as empty text", () => {
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
  });
  it("escapes ampersands first (no double escaping)", () => {
    expect(escapeHtml("a & <b>")).toBe("a &amp; &lt;b&gt;");
  });
});

describe("getRoleLabel", () => {
  it.each([
    ["ADMIN", "Quản trị viên"],
    ["PARTNER", "Đối tác"],
    ["CONTRIBUTOR", "Cộng tác viên"],
    ["USER", "Người dùng"],
    [undefined, "Người dùng"],
  ])("%s -> %s", (role, label) => {
    expect(getRoleLabel(role)).toBe(label);
  });
});

describe("rating display", () => {
  it("0 and missing mean 'no reviews yet'", () => {
    expect(hasRating(0)).toBe(false);
    expect(hasRating(null)).toBe(false);
    expect(formatRating(undefined)).toBe("Chưa có đánh giá");
  });
  it("shows one decimal", () => {
    expect(formatRating(4)).toBe("4.0");
    expect(formatRating(4.25)).toBe("4.3");
  });
});

describe("image compression helpers", () => {
  it("fits large photos inside 1920px keeping the aspect ratio", () => {
    expect(fitWithin(5114, 3101)).toEqual({ width: 1920, height: 1164 });
    expect(fitWithin(1920, 3100)).toEqual({ width: 1189, height: 1920 });
  });
  it("never upscales small images", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });
  it("renames to .jpg", () => {
    expect(jpegName("photo.final.PNG")).toBe("photo.final.jpg");
    expect(jpegName("noext")).toBe("noext.jpg");
  });
  it("only re-encodes large still photos", () => {
    const big = COMPRESS_THRESHOLD_BYTES + 1;
    expect(shouldCompress({ type: "image/jpeg", size: big })).toBe(true);
    expect(shouldCompress({ type: "image/png", size: big })).toBe(true);
    expect(shouldCompress({ type: "image/jpeg", size: 1000 })).toBe(false);
    expect(shouldCompress({ type: "image/gif", size: big })).toBe(false);
    expect(shouldCompress({ type: "image/svg+xml", size: big })).toBe(false);
  });
});

describe("getImageUrl", () => {
  it("builds Supabase URLs for bare file names and keeps other URLs", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proj.supabase.co");
    vi.resetModules();
    const { getImageUrl } = await import("@/lib/image-utils");
    expect(getImageUrl("cho-ben-thanh.jpg")).toBe(
      "https://proj.supabase.co/storage/v1/object/public/images/cho-ben-thanh.jpg"
    );
    expect(getImageUrl("/cho-ben-thanh.jpg")).toBe(
      "https://proj.supabase.co/storage/v1/object/public/images/cho-ben-thanh.jpg"
    );
    expect(getImageUrl("https://images.unsplash.com/x.jpg")).toBe("https://images.unsplash.com/x.jpg");
    expect(getImageUrl("/images/placeholder.png")).toBe("/images/placeholder.png");
    expect(getImageUrl(null)).toBe("/images/placeholder.png");
    expect(getImageUrl("")).toBe("/images/placeholder.png");
    vi.unstubAllEnvs();
  });
});
