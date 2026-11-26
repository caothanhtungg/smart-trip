export interface PlaceSearchResult {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface ReverseGeocodeResult {
  displayLabel: string;
  address: string;
  lat: number;
  lng: number;
}

/**
 * Tìm kiếm gợi ý địa điểm qua OpenStreetMap Nominatim API (miễn phí, không cần key)
 */
export async function searchPlaces(query: string): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }

  try {
    const encoded = encodeURIComponent(trimmed);
    const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&addressdetails=1&limit=5&countrycodes=vn`;

    const res = await fetch(url, {
      headers: {
        'Accept-Language': 'vi,en;q=0.9',
        'User-Agent': 'SmartTripPlanner/2.0',
      },
    });

    if (!res.ok) {
      return [];
    }

    const data = await res.json();
    if (!Array.isArray(data)) {
      return [];
    }

    interface NominatimItem {
      place_id?: number | string;
      display_name?: string;
      lat: string;
      lon: string;
    }
    return (data as NominatimItem[]).map((item) => {
      const parts = (item.display_name || '').split(',');
      const shortName = parts[0]?.trim() || trimmed;
      const fullAddress = item.display_name || '';

      return {
        id: String(item.place_id || Math.random()),
        name: shortName,
        address: fullAddress,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      };
    });
  } catch {
    return [];
  }
}

function buildCompactVietnameseLabel(
  addressObj: Record<string, string | undefined> | undefined,
  displayName: string
): string {
  if (addressObj) {
    const locality =
      addressObj.city_district ||
      addressObj.town ||
      addressObj.city ||
      addressObj.county ||
      addressObj.suburb ||
      addressObj.village ||
      '';
    const province = addressObj.state || addressObj.region || '';

    const cleanParts: string[] = [];
    if (locality.trim()) cleanParts.push(locality.trim());
    if (
      province.trim() &&
      province.trim().toLowerCase() !== locality.trim().toLowerCase()
    ) {
      cleanParts.push(province.trim());
    }

    if (cleanParts.length > 0) {
      return cleanParts.join(', ');
    }
  }

  const rawParts = displayName
    .split(',')
    .map((p) => p.trim())
    .filter((p) => Boolean(p) && !/^(việt nam|vietnam|\d{4,6})$/i.test(p));

  if (rawParts.length >= 2) {
    return `${rawParts[0]}, ${rawParts[1]}`;
  }
  return rawParts[0] || '';
}

/**
 * Chuyển đổi tọa độ người dùng chấm trên bản đồ sang tên địa danh dễ đọc.
 * Trả về null an toàn nếu offline hoặc hết thời gian chờ.
 */
export async function reverseGeocodePlace(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 3000) : null;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&format=json&addressdetails=1&zoom=12`;

    const res = await fetch(url, {
      signal: controller?.signal,
      headers: {
        'Accept-Language': 'vi,en;q=0.9',
        'User-Agent': 'SmartTripPlanner/2.0',
      },
    });

    if (!res.ok) {
      return null;
    }

    interface NominatimReverseResponse {
      display_name?: string;
      address?: Record<string, string | undefined>;
    }

    const data = (await res.json()) as NominatimReverseResponse;
    const displayName = (data.display_name || '').trim();
    const compact = buildCompactVietnameseLabel(data.address, displayName);
    if (!compact) {
      return null;
    }

    return {
      displayLabel: compact.slice(0, 150),
      address: displayName,
      lat,
      lng,
    };
  } catch {
    return null;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
