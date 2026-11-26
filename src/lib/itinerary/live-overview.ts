import {
  calculateItemTimeStatus,
  formatLocalIsoDate,
  ItemTimeStatus,
  timeStringToMinutes,
} from "@/lib/itinerary/date";
import { ItineraryItem, TripDetailData } from "@/types/trip";

export type LiveOverviewMode = "today" | "upcoming-trip" | "ended-trip" | "no-trip-dates";

export interface LiveOverviewStopEntry {
  item: ItineraryItem;
  timeStatus: ItemTimeStatus;
}

export interface LiveOverviewSelection {
  mode: LiveOverviewMode;
  targetDate: string | null;
  totalStopsInTargetDay: number;
  completedStopsCount: number;
  remainingStops: LiveOverviewStopEntry[];
}

function sortDayStopsChronologically(items: readonly ItineraryItem[]): ItineraryItem[] {
  return [...items].sort((a, b) => {
    const minA = timeStringToMinutes(a.startTime);
    const minB = timeStringToMinutes(b.startTime);

    if (minA !== null && minB !== null && minA !== minB) {
      return minA - minB;
    }
    if (minA !== null && minB === null) return -1;
    if (minA === null && minB !== null) return 1;

    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  });
}

export function formatShortDayMonth(isoDate?: string | null): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}`;
}

/**
 * Selects only the current active day's stops for the Overview Live Map & route sidebar:
 * - While the trip is active today (`startDate <= today <= endDate`): picks ONLY today's stops
 *   and drops stops that have already ended (`isPast === true`).
 * - Before trip starts (`today < startDate`): previews ONLY Day 1 (`startDate`) stops.
 * - After trip ends (`today > endDate`): returns `ended-trip` with no active remaining stops.
 */
export function selectLiveOverviewStops(
  trip: Pick<TripDetailData, "startDate" | "endDate">,
  itineraryItems: readonly ItineraryItem[],
  referenceDate: Date
): LiveOverviewSelection {
  const todayStr = formatLocalIsoDate(referenceDate);
  const start = trip.startDate || "";
  const end = trip.endDate || "";

  let mode: LiveOverviewMode = "no-trip-dates";
  let targetDate: string | null = todayStr;

  if (start && end) {
    if (todayStr > end) {
      return {
        mode: "ended-trip",
        targetDate: null,
        totalStopsInTargetDay: 0,
        completedStopsCount: 0,
        remainingStops: [],
      };
    }

    if (todayStr < start) {
      mode = "upcoming-trip";
      targetDate = start;
    } else {
      mode = "today";
      targetDate = todayStr;
    }
  }

  const dayItems = sortDayStopsChronologically(
    itineraryItems.filter((it) => it.dayDate === targetDate)
  );

  let completedStopsCount = 0;
  const remainingStops: LiveOverviewStopEntry[] = [];

  for (const item of dayItems) {
    const timeStatus = calculateItemTimeStatus(
      item.dayDate,
      item.startTime,
      item.endTime,
      referenceDate
    );

    if (timeStatus.isPast) {
      completedStopsCount += 1;
    } else {
      remainingStops.push({ item, timeStatus });
    }
  }

  return {
    mode,
    targetDate,
    totalStopsInTargetDay: dayItems.length,
    completedStopsCount,
    remainingStops,
  };
}
