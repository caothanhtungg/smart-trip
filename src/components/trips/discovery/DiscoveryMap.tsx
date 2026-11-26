"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import { DiscoveryDestination } from "@/lib/geo/destination-photos";
import type { MapPoint } from "@/components/map/TripLeafletMap";

interface DiscoveryMapProps {
  destinations: DiscoveryDestination[];
  selectedDestination?: DiscoveryDestination | null;
  onSelectDestination?: (destination: DiscoveryDestination) => void;
  onCreateTripToDestination?: (destination: DiscoveryDestination) => void;
  userLocation?: [number, number] | null;
  className?: string;
}

// Dynamically import InteractiveMap without SSR
const InteractiveMap = dynamic(
  () => import("@/components/map/InteractiveMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[420px] rounded-3xl bg-[#F8F9FA] dark:bg-[#141C2E] border border-[#E9ECEF] dark:border-[#1E2A42] flex flex-col items-center justify-center gap-3 animate-pulse text-yale-blue/60 dark:text-slate-400 p-6">
        <div className="w-10 h-10 rounded-full border-3 border-[#0284C7] dark:border-[#0EA5E9] border-t-transparent animate-spin" />
        <span className="text-sm font-semibold text-yale-blue dark:text-white">
          Đang tải bản đồ khám phá danh lam thắng cảnh...
        </span>
        <span className="text-xs text-text-muted dark:text-slate-400">
          Đang nạp danh lam thắng cảnh Việt Nam
        </span>
      </div>
    ),
  }
);

export function DiscoveryMap({
  destinations,
  selectedDestination,
  onSelectDestination,
  onCreateTripToDestination,
  userLocation,
  className = "w-full h-full min-h-[420px] rounded-3xl overflow-hidden shadow-sm border border-[#E9ECEF] dark:border-[#1E2A42]",
}: DiscoveryMapProps) {
  // Convert DiscoveryDestination items to MapPoints for Leaflet
  const mapPoints: MapPoint[] = useMemo(() => {
    return destinations.map((d, index) => ({
      id: d.id,
      title: `${d.name} (${d.province})`,
      address: `${d.badge} • ${d.estimatedBudget}`,
      latitude: d.coordinates[0],
      longitude: d.coordinates[1],
      sortOrder: index,
      isLocked: d.id === selectedDestination?.id,
      photoUrl: d.photo.url,
    }));
  }, [destinations, selectedDestination]);

  const mapCenter: [number, number] = useMemo(() => {
    if (selectedDestination) {
      return selectedDestination.coordinates;
    }
    if (userLocation) {
      return userLocation;
    }
    // Default: Center on Da Nang / Central Vietnam
    return [16.0544, 108.2022];
  }, [selectedDestination, userLocation]);

  const handleSelectPoint = (point: MapPoint) => {
    const matched = destinations.find((d) => d.id === point.id);
    if (matched && onSelectDestination) {
      onSelectDestination(matched);
    }
  };

  return (
    <div className={`relative isolate z-0 overflow-hidden border border-[#E9ECEF] dark:border-[#1E2A42] ${className}`}>
      <InteractiveMap
        points={mapPoints}
        center={mapCenter}
        zoom={selectedDestination ? 12 : 6}
        showRoute={false}
        onSelectPoint={handleSelectPoint}
        userLocation={userLocation}
        className="w-full h-full"
      />

      {/* Floating Selected Destination Quick Card on Map */}
      {selectedDestination && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md bg-white/95 dark:bg-[#141C2E]/95 backdrop-blur-md p-4 rounded-2xl shadow-xl dark:shadow-[0_16px_40px_rgba(0,0,0,0.55)] border border-[#E9ECEF] dark:border-[#24344F] z-10 animate-in slide-in-from-bottom-3 duration-200">
          <div className="flex gap-3.5 items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedDestination.photo.url}
              alt={selectedDestination.name}
              className="w-20 h-20 rounded-xl object-cover shrink-0 shadow-xs"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E0F2FE] dark:bg-sky-950/80 text-[#0284C7] dark:text-[#38BDF8] border border-transparent dark:border-sky-500/30">
                  {selectedDestination.badge}
                </span>
                <span className="text-[11px] text-text-muted dark:text-slate-400">
                  {selectedDestination.province}
                </span>
              </div>
              <h4 className="text-sm font-bold text-yale-blue dark:text-white truncate">
                {selectedDestination.name}
              </h4>
              <p className="text-xs text-text-muted dark:text-slate-300 line-clamp-1 mt-0.5">
                {selectedDestination.description}
              </p>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#184E77] dark:text-sky-300 truncate min-w-0">
                  {selectedDestination.estimatedBudget}
                </span>
                {onCreateTripToDestination && (
                  <button
                    type="button"
                    onClick={() => onCreateTripToDestination(selectedDestination)}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#0284C7] hover:bg-[#0369A1] dark:bg-[#0EA5E9] dark:hover:bg-[#38BDF8] text-white transition-colors shadow-2xs shrink-0 cursor-pointer"
                  >
                    Tạo chuyến đi
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

