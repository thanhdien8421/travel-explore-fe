import type { Metadata } from "next";
import LocationDetail from "@/components/place/place-detail";
import { fetchPlace, fetchPlaceReviews } from "@/lib/server-api";
import { getImageUrl } from "@/lib/image-utils";

interface Props {
  params: Promise<{ id: string }>;
}

// Each place page is rendered on its first visit, then served as static HTML
// and rebuilt at most once a minute (see src/lib/server-api.ts).
export const revalidate = 60;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const place = await fetchPlace(id);
  if (!place) return {};
  const description = place.description?.replace(/\s+/g, " ").trim().slice(0, 160) || undefined;
  return {
    title: place.name.trim(),
    description,
    openGraph: {
      title: place.name.trim(),
      description,
      images: place.cover_image_url ? [getImageUrl(place.cover_image_url)] : undefined,
    },
  };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  // Same URLs as generateMetadata: Next reuses that response instead of calling again.
  const [place, reviews] = await Promise.all([fetchPlace(id), fetchPlaceReviews(id)]);
  return <LocationDetail slug={id} initialPlace={place} initialReviews={reviews} />;
}
