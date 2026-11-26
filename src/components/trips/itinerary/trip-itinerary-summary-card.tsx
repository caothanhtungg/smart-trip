"use client";

import * as React from "react";
import { ItineraryItem, TripExpense, TripDetailData } from "@/types/trip";
import { TripDayInfo } from "@/lib/itinerary/date";
import { formatVnd } from "@/lib/money/format";
import InteractiveMap, { MapPoint } from "@/components/map/InteractiveMap";
import { getDestinationCoordinates, resolveItemCoordinates } from "@/lib/geo/destination-coords";

interface TripItinerarySummaryCardProps {
  trip: TripDetailData;
  tripDays: TripDayInfo[];
  selectedDate: string;
  items: ItineraryItem[];
  expenses: TripExpense[];
}

export function TripItinerarySummaryCard({
  trip,
  tripDays,
  selectedDate,
  items,
  expenses,
}: TripItinerarySummaryCardProps) {
  const currentDayInfo = tripDays.find((d) => d.dateString === selectedDate) || tripDays[0];

  const dayItems = React.useMemo(() => {
    return items.filter((it) => it.dayDate === selectedDate);
  }, [items, selectedDate]);

  const timeSpanText = React.useMemo(() => {
    if (dayItems.length === 0) return "—";
    const startTimes = dayItems
      .map((it) => it.startTime)
      .filter((t): t is string => Boolean(t))
      .sort();
    const endTimes = dayItems
      .map((it) => it.endTime || it.startTime)
      .filter((t): t is string => Boolean(t))
      .sort();

    if (startTimes.length === 0) return "—";
    const earliest = startTimes[0];
    const latest = endTimes[endTimes.length - 1];
    return `${earliest}–${latest}`;
  }, [dayItems]);

  const { totalLinkedAmount } = React.useMemo(() => {
    let sum = 0;
    const seenExpenseIds = new Set<string>();

    for (const item of dayItems) {
      if (item.expenseId && !seenExpenseIds.has(item.expenseId)) {
        seenExpenseIds.add(item.expenseId);
        const exp = expenses.find((e) => e.id === item.expenseId);
        if (exp) {
          sum += exp.amount;
        }
      }
    }
    return { totalLinkedAmount: sum };
  }, [dayItems, expenses]);

  const mapPoints = React.useMemo<MapPoint[]>(() => {
    const savedCoordCounts = new Map<string, number>();
    for (const it of dayItems) {
      if (it.latitude != null && it.longitude != null) {
        const key = `${it.latitude.toFixed(4)},${it.longitude.toFixed(4)}`;
        savedCoordCounts.set(key, (savedCoordCounts.get(key) || 0) + 1);
      }
    }

    const destHint = trip.destination || trip.name;
    const list: MapPoint[] = [];
    for (let idx = 0; idx < dayItems.length; idx++) {
      const it = dayItems[idx];
      let coords: [number, number] | null = resolveItemCoordinates(it, destHint);

      // Self-heal legacy template items saved with identical collapsed fallback coords
      if (it.latitude != null && it.longitude != null) {
        const key = `${it.latitude.toFixed(4)},${it.longitude.toFixed(4)}`;
        if ((savedCoordCounts.get(key) || 0) > 1) {
          const refined = resolveItemCoordinates(
            { placeName: it.placeName },
            destHint
          );
          if (refined) {
            coords = refined;
          }
        }
      }

      if (coords) {
        list.push({
          id: it.id,
          title: it.placeName,
          address: it.address ?? undefined,
          latitude: coords[0],
          longitude: coords[1],
          sortOrder: idx,
          isLocked: it.isLocked,
        });
      }
    }
    return list;
  }, [dayItems, trip.destination, trip.name]);

  const defaultCenter = React.useMemo(() => {
    if (mapPoints.length > 0) {
      return [mapPoints[0].latitude, mapPoints[0].longitude] as [number, number];
    }
    return getDestinationCoordinates(trip.destination, trip.name);
  }, [mapPoints, trip.destination, trip.name]);

  return (
    <div className="flex flex-col bg-slate-50/50 dark:bg-[#0E1526]">
      {/* Interactive Route Map with capped viewport height */}
      <div className="relative isolate z-0 w-full h-[280px] sm:h-[320px] lg:h-[400px]">
        <InteractiveMap
          points={mapPoints}
          center={defaultCenter}
          showRoute={true}
          zoom={mapPoints.length > 0 ? 13 : 12}
          className="w-full h-full"
        />
        <div className="absolute top-3 left-3 z-10 px-3 py-1 rounded-full bg-white/95 dark:bg-[#141C2E]/95 backdrop-blur-xs border border-border-hairline dark:border-[#24314A] text-[11px] font-semibold text-yale-blue dark:text-slate-200 shadow-xs flex items-center gap-1.5 max-w-[calc(100%-24px)]">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              mapPoints.length > 0 ? "bg-cerulean dark:bg-[#38BDF8]" : "bg-emerald-500"
            }`}
            aria-hidden="true"
          />
          <span className="truncate">
            {mapPoints.length > 0
              ? `Tuyến ${currentDayInfo?.dayLabel || "ngày"} (${mapPoints.length} điểm)`
              : `Bản đồ ${trip.destination || trip.name}`}
          </span>
        </div>
      </div>

      {/* Unified 3-Metric Compact Footer */}
      <div className="grid grid-cols-3 divide-x divide-border-hairline dark:divide-[#1E2A42] border-t border-border-hairline dark:border-[#1E2A42] bg-white/90 dark:bg-[#141C2E] px-2 py-3 text-center">
        <div className="px-1">
          <p className="text-xs sm:text-sm font-bold text-yale-blue dark:text-white tabular-nums">
            {dayItems.length} điểm
          </p>
          <p className="text-[10.5px] text-text-muted dark:text-slate-400">
            Ghé thăm
          </p>
        </div>
        <div className="px-1">
          <p className="text-xs sm:text-sm font-bold text-yale-blue dark:text-white tabular-nums truncate">
            {timeSpanText}
          </p>
          <p className="text-[10.5px] text-text-muted dark:text-slate-400">
            Khung giờ
          </p>
        </div>
        <div className="px-1">
          <p className="text-xs sm:text-sm font-bold text-cerulean dark:text-[#38BDF8] tabular-nums truncate">
            {totalLinkedAmount > 0 ? formatVnd(totalLinkedAmount) : "0 ₫"}
          </p>
          <p className="text-[10.5px] text-text-muted dark:text-slate-400">
            Chi tiêu
          </p>
        </div>
      </div>
    </div>
  );
}
