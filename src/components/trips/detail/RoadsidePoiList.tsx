'use client';

import React, { useState, useMemo } from 'react';
import { Fuel, Wrench, Layers, Hotel, UtensilsCrossed } from 'lucide-react';
import { RoadsidePoi, RoadsidePoiType } from '@/lib/types/roadside';
import type { TravelMode } from '@/lib/geo/routing-types';
import RoadsidePoiCard from './RoadsidePoiCard';

interface RoadsidePoiListProps {
  pois: RoadsidePoi[];
  onFocusOnMap?: (poi: RoadsidePoi) => void;
  isLoading?: boolean;
  travelMode?: TravelMode;
}

export default function RoadsidePoiList({
  pois,
  onFocusOnMap,
  isLoading = false,
  travelMode = 'driving',
}: RoadsidePoiListProps) {
  const [selectedFilter, setSelectedFilter] = useState<'all' | RoadsidePoiType>('all');

  const filteredPois = useMemo(() => {
    if (selectedFilter === 'all') return pois;
    return pois.filter((p) => p.type === selectedFilter);
  }, [pois, selectedFilter]);

  const lodgingCount = useMemo(() => pois.filter((p) => p.type === 'lodging').length, [pois]);
  const repairCount = useMemo(() => pois.filter((p) => p.type === 'repair_shop').length, [pois]);
  const gasCount = useMemo(() => pois.filter((p) => p.type === 'gas_station').length, [pois]);
  const foodCount = useMemo(() => pois.filter((p) => p.type === 'food').length, [pois]);

  return (
    <div className="space-y-3">
      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setSelectedFilter('all')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            selectedFilter === 'all'
              ? 'bg-[#184E77] dark:bg-sky-600 text-white shadow-sm'
              : 'bg-[#F4F9EC] dark:bg-[#1E293B] text-[#184E77] dark:text-slate-200 border border-[#DDEBD0] dark:border-[#2E3C54] hover:bg-[#D9ED92] dark:hover:bg-[#28354E]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Tất cả ({pois.length})
        </button>

        {lodgingCount > 0 && (
          <button
            type="button"
            onClick={() => setSelectedFilter('lodging')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedFilter === 'lodging'
                ? 'bg-purple-700 text-white shadow-sm'
                : 'bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800/50 hover:bg-purple-100 dark:hover:bg-purple-900/50'
            }`}
          >
            <Hotel className="h-3.5 w-3.5" />
            Nhà nghỉ / Khách sạn ({lodgingCount})
          </button>
        )}

        <button
          type="button"
          onClick={() => setSelectedFilter('repair_shop')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            selectedFilter === 'repair_shop'
              ? 'bg-[#1A759F] dark:bg-sky-600 text-white shadow-sm'
              : 'bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800/50 hover:bg-sky-100 dark:hover:bg-sky-900/50'
          }`}
        >
          <Wrench className="h-3.5 w-3.5" />
          Sửa xe / Cứu hộ ({repairCount})
        </button>

        <button
          type="button"
          onClick={() => setSelectedFilter('gas_station')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
            selectedFilter === 'gas_station'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800/50 hover:bg-amber-100 dark:hover:bg-amber-900/50'
          }`}
        >
          <Fuel className="h-3.5 w-3.5" />
          Cây xăng ({gasCount})
        </button>

        {foodCount > 0 && (
          <button
            type="button"
            onClick={() => setSelectedFilter('food')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
              selectedFilter === 'food'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-200 border border-orange-200 dark:border-orange-800/50 hover:bg-orange-100 dark:hover:bg-orange-900/50'
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" />
            Quán ăn / Cafe ({foodCount})
          </button>
        )}
      </div>

      {/* Loading state */}
      {isLoading ? (
        <div className="space-y-2 py-4">
          <div className="h-20 animate-pulse rounded-xl bg-neutral-100 dark:bg-slate-800" />
          <div className="h-20 animate-pulse rounded-xl bg-neutral-100 dark:bg-slate-800" />
        </div>
      ) : filteredPois.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#DDEBD0] dark:border-[#24314A] bg-[#F4F9EC] dark:bg-[#141C2E] p-6 text-center text-xs text-neutral-500 dark:text-slate-400">
          Chưa tìm thấy địa điểm nào phù hợp trong khu vực này. Bạn có thể bật GPS để tìm kiếm chính xác hơn.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
          {filteredPois.map((poi) => (
            <RoadsidePoiCard
              key={poi.id}
              poi={poi}
              onFocusOnMap={onFocusOnMap}
              travelMode={travelMode}
            />
          ))}
        </div>
      )}
    </div>
  );
}
