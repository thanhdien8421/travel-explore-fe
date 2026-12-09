import HomePage from "@/components/home/home-page";
import { fetchFeaturedPlaces } from "@/lib/server-api";

// Static HTML, rebuilt at most once a minute (see src/lib/server-api.ts).
export const revalidate = 60;

export default async function Page() {
  const places = await fetchFeaturedPlaces(12);
  return <HomePage initialPlaces={places} />;
}
