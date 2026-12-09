import { placesData } from './seed-data';

import { API_BASE_URL } from './api';

interface PlaceData {
  name: string;
  description: string;
  addressText: string;
  district: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string;
  openingHours: string;
  priceInfo: string;
  tipsNotes: string;
  isFeatured?: boolean;
}

/** Ward is required by the API; seed rows carry it inside the address text. */
const extractWard = (address: string, fallback: string): string => {
  const match = address.match(/(Phường|Xã|Thị trấn)\s+[^,]+/);
  return match ? match[0].trim() : fallback;
};

class DuplicatePlaceError extends Error {}

/**
 * Create a place via the admin API (published immediately).
 */
const createPlace = async (placeData: PlaceData, token: string) => {
  const response = await fetch(`${API_BASE_URL}/api/admin/places`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      name: placeData.name,
      description: placeData.description,
      streetAddress: placeData.addressText,
      ward: extractWard(placeData.addressText, placeData.district),
      district: placeData.district,
      provinceCity: 'TP. Hồ Chí Minh',
      latitude: placeData.latitude,
      longitude: placeData.longitude,
      coverImageUrl: placeData.coverImageUrl,
      openingHours: placeData.openingHours,
      priceInfo: placeData.priceInfo,
      tipsNotes: placeData.tipsNotes,
      isFeatured: placeData.isFeatured ?? false,
    }),
  });

  if (response.status === 409) {
    throw new DuplicatePlaceError('đã tồn tại');
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `HTTP ${response.status}`);
  }

  return await response.json();
};

export interface BulkUploadSummary {
  created: number;
  skipped: number;
  failed: number;
}

/**
 * Create every place from the seed data, reporting progress through `onLog`.
 * Images must already be in Supabase Storage with the seed filenames.
 * Places that already exist (same name) are skipped.
 */
export const bulkUploadPlaces = async (
  token: string,
  onLog: (line: string) => void = () => {},
): Promise<BulkUploadSummary> => {
  const summary: BulkUploadSummary = { created: 0, skipped: 0, failed: 0 };
  onLog(`Bắt đầu tải lên ${placesData.length} địa điểm...`);

  for (let i = 0; i < placesData.length; i++) {
    const placeData = placesData[i];
    const progress = `[${i + 1}/${placesData.length}]`;
    try {
      await createPlace(placeData, token);
      summary.created++;
      onLog(`${progress} ✅ ${placeData.name}`);
    } catch (error) {
      if (error instanceof DuplicatePlaceError) {
        summary.skipped++;
        onLog(`${progress} ⏭️ ${placeData.name} (đã tồn tại)`);
      } else {
        summary.failed++;
        onLog(`${progress} ❌ ${placeData.name}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  onLog(`Hoàn tất: ${summary.created} tạo mới, ${summary.skipped} bỏ qua, ${summary.failed} lỗi.`);
  return summary;
};
