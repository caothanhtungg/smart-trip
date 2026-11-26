import { getDestinationPhoto } from "@/lib/geo/destination-photos";
import type { RoadsidePoi } from "@/lib/types/roadside";

export interface MapPointPopupWeather {
  tempC: number;
  condition: "sunny" | "cloudy" | "rainy" | "storm";
  labelVi: string;
  isOutdoorWarning?: boolean;
  warningMessage?: string;
}

export interface MapPointPopupData {
  title: string;
  address?: string | null;
  photoUrl?: string | null;
  weather?: MapPointPopupWeather | null;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHttpUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || /[\u0000-\u001f\u007f'"\\()]/.test(trimmed)) {
    return null;
  }

  try {
    if (trimmed.startsWith("/")) {
      if (trimmed.startsWith("//")) return null;
      return trimmed;
    }

    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function buildFocusMapPopupHtml(name?: string | null): string {
  const safeName = escapeHtml(name?.trim() || "Địa điểm gợi ý");
  return `<div style="font-family: inherit; font-size: 13px; font-weight: 600; color: var(--color-yale-blue); padding: 2px;">📍 ${safeName}</div>`;
}

export function buildMapPointPopupHtml(point: MapPointPopupData): string {
  const fallbackPhoto = getDestinationPhoto(point.title, point.address ?? undefined).url;
  const rawPhotoUrl = point.photoUrl?.trim() ? point.photoUrl : fallbackPhoto;
  const safePhotoUrl = sanitizeHttpUrl(rawPhotoUrl);
  const safeTitle = escapeHtml(point.title);
  const safeAddress = point.address ? escapeHtml(point.address) : "";
  const weather = point.weather;

  return `
    <div style="font-family: 'Be Vietnam Pro', sans-serif; min-width: 200px; max-width: 240px; padding: 2px;">
      ${safePhotoUrl
      ? `
        <div style="
          width: 100%;
          height: 96px;
          border-radius: 8px;
          margin-bottom: 8px;
          background-image: url('${escapeHtml(safePhotoUrl)}');
          background-size: cover;
          background-position: center;
          box-shadow: inset 0 0 0 1px rgba(0,0,0,0.1);
        "></div>
      `
      : ""
    }
      <div style="font-weight: 700; font-size: 14px; color: var(--color-yale-blue); margin-bottom: 2px; line-height: 1.3;">
        ${safeTitle}
      </div>
      ${safeAddress
      ? `<div style="font-size: 11px; color: var(--color-text-muted); margin-bottom: 6px; line-height: 1.3;">${safeAddress}</div>`
      : ""
    }
      ${weather
      ? `
        <div style="
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: ${weather.isOutdoorWarning ? "var(--color-functional-warning-bg)" : "var(--color-surface-container)"};
          color: ${weather.isOutdoorWarning ? "var(--color-functional-warning)" : "var(--color-functional-positive)"};
          padding: 3px 8px;
          border-radius: 9999px;
          font-size: 11px;
          font-weight: 600;
        ">
          <span>${escapeHtml(String(weather.tempC))}°C</span>
          <span>•</span>
          <span>${escapeHtml(weather.labelVi)}</span>
        </div>
        ${weather.warningMessage
        ? `
          <div style="margin-top: 6px; font-size: 11px; color: var(--color-functional-warning); line-height: 1.4;">
            ⚠️ ${escapeHtml(weather.warningMessage)}
          </div>
        `
        : ""
      }
      `
      : ""
    }
    </div>
  `;
}

export function buildRoadsidePoiPopupHtml(poi: RoadsidePoi): string {
  const isGas = poi.type === "gas_station";
  const isLodging = poi.type === "lodging";
  const isFood = poi.type === "food";
  const isEmergency = poi.type === "emergency";
  const safeLat = Number.isFinite(poi.latitude) ? poi.latitude : 0;
  const safeLng = Number.isFinite(poi.longitude) ? poi.longitude : 0;
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${safeLat},${safeLng}`)}`;
  const sanitizedPhoneHref = poi.phone ? poi.phone.replace(/[^+\d]/g, "") : "";
  const safeBrand = poi.brand ? escapeHtml(poi.brand) : "";
  const safeName = escapeHtml(poi.name);
  const safeAddress = escapeHtml(poi.address);
  const safePhone = poi.phone ? escapeHtml(poi.phone) : "";

  let badgeBg = "var(--color-surface-container)";
  let badgeColor = "var(--color-cerulean)";
  let badgeText = "Sửa xe / Cứu hộ";

  if (isGas) {
    badgeBg = "var(--color-functional-warning-bg)";
    badgeColor = "var(--color-functional-warning)";
    badgeText = "Cây xăng";
  } else if (isLodging) {
    badgeBg = "#F3E8FF";
    badgeColor = "#7C3AED";
    badgeText = "Nhà nghỉ / Khách sạn";
  } else if (isFood) {
    badgeBg = "#FFEDD5";
    badgeColor = "#C2410C";
    badgeText = "Quán ăn / Cafe";
  } else if (isEmergency) {
    badgeBg = "#FEE2E2";
    badgeColor = "#B91C1C";
    badgeText = "Y tế / Cứu thương";
  }

  return `
    <div style="font-family: 'Be Vietnam Pro', sans-serif; min-width: 190px; padding: 4px;">
      <div style="display: flex; align-items: center; gap: 4px; margin-bottom: 2px;">
        <span style="font-size: 10px; font-weight: 700; background: ${badgeBg}; color: ${badgeColor}; padding: 2px 6px; border-radius: 4px;">
          ${badgeText}
        </span>
        ${safeBrand ? `<span style="font-size: 11px; color: var(--color-text-muted);">• ${safeBrand}</span>` : ""}
      </div>
      <div style="font-weight: 700; font-size: 13px; color: var(--color-yale-blue); margin-bottom: 3px;">
        ${safeName}
      </div>
      <div style="font-size: 11px; color: var(--color-text-muted); margin-bottom: 4px;">
        📍 ${safeAddress}
      </div>
      ${safePhone && sanitizedPhoneHref
      ? `
        <div style="font-size: 12px; font-weight: 600; color: var(--color-baltic-blue); margin-bottom: 8px;">
          📞 <a href="tel:${escapeHtml(sanitizedPhoneHref)}" style="color: inherit; text-decoration: none;">${safePhone}</a>
        </div>
      `
      : ""
    }
      <a href="${escapeHtml(googleMapsUrl)}" target="_blank" rel="noopener noreferrer" style="
        display: inline-block;
        background: var(--color-yale-blue);
        color: var(--color-surface-card);
        font-size: 11px;
        font-weight: 600;
        padding: 4px 10px;
        border-radius: 6px;
        text-decoration: none;
        text-align: center;
      ">
        Chỉ đường Google Maps ↗
      </a>
    </div>
  `;
}
