'use client';

import React from 'react';
import { Fuel, Wrench, MapPin, Navigation, Phone, ExternalLink, Hotel, UtensilsCrossed, ShieldAlert } from 'lucide-react';
import { RoadsidePoi } from '@/lib/types/roadside';
import { formatDistance, formatTravelTime } from '@/lib/geo/roadside-format';
import type { TravelMode } from '@/lib/geo/routing-types';

const GOOGLE_MAPS_TRAVEL_MODES: Record<TravelMode, string> = {
  driving: 'driving',
  cycling: 'bicycling',
  walking: 'walking',
};

export function buildGoogleMapsDirectionsUrl(
  latitude: number,
  longitude: number,
  travelMode: TravelMode = 'driving'
): string {
  const gmapsMode = GOOGLE_MAPS_TRAVEL_MODES[travelMode] ?? 'driving';
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=${gmapsMode}`;
}

interface RoadsidePoiCardProps {
  poi: RoadsidePoi;
  onFocusOnMap?: (poi: RoadsidePoi) => void;
  travelMode?: TravelMode;
}

export default function RoadsidePoiCard({
  poi,
  onFocusOnMap,
  travelMode = 'driving',
}: RoadsidePoiCardProps) {
  let Icon = Wrench;
  let iconBg = 'bg-sky-100 dark:bg-sky-950/60 text-[#1A759F] dark:text-sky-300';
  let badgeStyle = 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-800/50';
  let badgeLabel = 'Sửa xe & Cứu hộ';

  if (poi.type === 'gas_station') {
    Icon = Fuel;
    iconBg = 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300';
    badgeStyle = 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800/50';
    badgeLabel = 'Cây xăng';
  } else if (poi.type === 'lodging') {
    Icon = Hotel;
    iconBg = 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300';
    badgeStyle = 'bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-800/50';
    badgeLabel = 'Nhà nghỉ / Khách sạn';
  } else if (poi.type === 'food') {
    Icon = UtensilsCrossed;
    iconBg = 'bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300';
    badgeStyle = 'bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-200 border-orange-200 dark:border-orange-800/50';
    badgeLabel = 'Quán ăn / Cafe';
  } else if (poi.type === 'emergency') {
    Icon = ShieldAlert;
    iconBg = 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300';
    badgeStyle = 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800/50';
    badgeLabel = 'Y tế / Cứu hộ';
  }

  const handleMapFocus = () => {
    if (onFocusOnMap) {
      onFocusOnMap(poi);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('smart-trip:focus-map', {
          detail: {
            latitude: poi.latitude,
            longitude: poi.longitude,
            name: poi.name,
          },
        })
      );
    }
  };

  const googleMapsUrl = buildGoogleMapsDirectionsUrl(
    poi.latitude,
    poi.longitude,
    travelMode
  );

  return (
    <div className="rounded-xl border border-[#DDEBD0] dark:border-[#24314A] bg-white dark:bg-[#141C2E] p-3 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
          >
            <Icon className="h-4 w-4" />
          </div>

          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold border ${badgeStyle}`}
              >
                {badgeLabel}
              </span>
              {poi.brand && (
                <span className="text-[11px] font-medium text-neutral-500 dark:text-slate-400">
                  • {poi.brand}
                </span>
              )}
            </div>

            <h4 className="mt-1 text-xs sm:text-sm font-semibold text-[#184E77] dark:text-slate-100 leading-snug">
              {poi.name}
            </h4>
          </div>
        </div>

        {poi.distanceKm !== undefined && (
          <div
            title={
              poi.routeSource === 'osrm'
                ? 'Khoảng cách & thời gian đường bộ thực tế (OSRM)'
                : 'Khoảng cách ước tính (đường chim bay)'
            }
            className="flex items-center gap-1 shrink-0 rounded-full bg-[#F4F9EC] dark:bg-emerald-950/50 px-2 py-0.5 text-xs font-bold text-[#184E77] dark:text-emerald-200 border border-[#B5E48C] dark:border-emerald-700/45"
          >
            <Navigation className="h-3 w-3 text-[#52B69A] dark:text-emerald-400" />
            <span>{formatDistance(poi.distanceKm)}</span>
            {poi.durationMinutes !== undefined && (
              <span className="font-semibold text-[#1A759F] dark:text-sky-300">
                • {formatTravelTime(poi.durationMinutes)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Address & Hotline */}
      <div className="mt-2 space-y-1 text-xs text-neutral-600 dark:text-slate-300 pl-10">
        <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-slate-400">
          <MapPin className="h-3 w-3 shrink-0 text-neutral-400 dark:text-slate-500" />
          <span className="truncate">{poi.address}</span>
        </div>

        {poi.phone && (
          <div className="flex items-center gap-1.5 pt-0.5">
            <a
              href={`tel:${poi.phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#184E77] dark:text-sky-300 hover:underline"
            >
              <Phone className="h-3 w-3 text-[#52B69A] dark:text-emerald-400" />
              <span>{poi.phone}</span>
            </a>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-[#F0F6EA] dark:border-[#1E2A42] pt-2">
        <button
          type="button"
          onClick={handleMapFocus}
          className="inline-flex items-center gap-1 rounded-lg border border-[#DDEBD0] dark:border-[#2E3C54] bg-white dark:bg-[#1E293B] px-2.5 py-1 text-xs font-medium text-[#184E77] dark:text-slate-200 transition hover:bg-[#F4F9EC] dark:hover:bg-[#28354E] cursor-pointer"
        >
          <MapPin className="h-3 w-3 text-[#52B69A] dark:text-emerald-400" />
          Xem bản đồ
        </button>

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-[#B5E48C] dark:border-emerald-700/50 bg-[#D9ED92]/30 dark:bg-emerald-950/50 px-2.5 py-1 text-xs font-medium text-[#184E77] dark:text-emerald-200 transition hover:bg-[#D9ED92] dark:hover:bg-emerald-900/60"
        >
          <ExternalLink className="h-3 w-3 text-[#184E77] dark:text-emerald-300" />
          Chỉ đường
        </a>
      </div>
    </div>
  );
}
