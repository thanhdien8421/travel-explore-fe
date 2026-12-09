/**
 * Data fetching for server components (home page, place detail).
 *
 * Pages that use these are cached as static HTML and rebuilt at most once per
 * REVALIDATE_SECONDS (ISR), so a visitor gets the content in the first response
 * instead of waiting for the browser to call the API. Every helper returns null
 * when the API cannot be reached; the page then loads the data in the browser
 * as before, so a slow or offline API never breaks the build or the page.
 */
import { API_BASE_URL, type PlaceDetail, type PlaceSummary, type PlacesResponse, type Review } from "./api";

/** Keep in sync with `export const revalidate` in the pages (must be a literal there). */
export const REVALIDATE_SECONDS = 60;

const TIMEOUT_MS = 8000;

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchFeaturedPlaces(limit = 12): Promise<PlaceSummary[] | null> {
  const result = await getJson<PlacesResponse>(`/api/places?featured=true&limit=${limit}`);
  return result?.data ?? null;
}

/** Public view of a place (no login): null for unknown, hidden or pending places. */
export async function fetchPlace(slug: string): Promise<PlaceDetail | null> {
  return getJson<PlaceDetail>(`/api/places/${encodeURIComponent(slug)}`);
}

export async function fetchPlaceReviews(slug: string): Promise<Review[] | null> {
  const result = await getJson<{ reviews?: Review[] }>(`/api/places/${encodeURIComponent(slug)}/reviews`);
  return result ? (result.reviews ?? []) : null;
}
