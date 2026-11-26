import { TRAVEL_GUIDES, TravelGuide, GuideSectionDay } from "@/lib/guides/guide-data";
import {
  findStrictItinerarySpotsForDestination,
  ItinerarySpot,
  normalizeText,
  resolveStrictDestinationKey,
} from "@/lib/geo/destination-spots";
import { resolveItemCoordinates } from "@/lib/geo/destination-coords";
import { minutesToTimeString, timeStringToMinutes, TripDayInfo } from "@/lib/itinerary/date";
import { CreateItineraryItemFormData, ItineraryItem } from "@/types/trip";

export interface SuggestedSpotOption {
  spot: ItinerarySpot;
  isAlreadyAdded: boolean;
  suggestedStartTime: string;
  suggestedEndTime: string;
}

export type GuideTemplateApplyScope =
  | { mode: "single-day"; dayIndex: number; targetDate: string }
  | { mode: "all-days" };

const DEFAULT_TEMPLATE_SLOTS: ReadonlyArray<{ startTime: string; endTime: string }> = [
  { startTime: "08:00", endTime: "09:30" },
  { startTime: "10:00", endTime: "11:30" },
  { startTime: "12:00", endTime: "13:30" },
  { startTime: "14:30", endTime: "16:30" },
  { startTime: "17:00", endTime: "19:00" },
  { startTime: "19:30", endTime: "21:00" },
];

const STRICT_KEY_TO_DEFAULT_GUIDE_ID: Record<string, string> = {
  "ha-long": "guide-halong-quangninh",
  "da-lat": "guide-da-lat",
  "da-nang": "guide-ba-na-hills",
  "hoi-an": "guide-hoi-an",
  "my-son": "guide-my-son-hoian",
  "ninh-binh": "guide-trangan-tamcoc",
  "sa-pa": "guide-sapa-fansipan",
  "ha-giang": "guide-hagiang-loop",
  "phu-quoc": "guide-phu-quoc",
  "con-dao": "guide-con-dao",
  "nha-trang": "guide-nha-trang",
  "quy-nhon": "guide-eo-gio",
  "hue": "guide-co-do-hue",
  "phan-thiet": "guide-mui-ne",
  "cat-ba": "guide-cat-ba",
  "cao-bang": "guide-thac-ban-gioc",
  "phong-nha": "guide-sondoong-phongnha",
  "mai-chau": "guide-mai-chau",
  "nui-ba-den": "guide-nui-ba-den",
  "tam-dao": "guide-tam-dao",
  "ba-vi": "guide-ba-vi",
  "ham-lon": "guide-ham-lon",
  "sam-son": "guide-sam-son",
  "tam-chuc": "guide-tam-chuc",
  "bat-trang": "guide-bat-trang",
};

/**
 * Checks whether a trip's destination or title strictly maps to a supported Vietnam destination
 * rather than generic placeholder text (e.g. "Chưa xác định") or unsupported coordinates.
 */
export function hasExplicitDestinationMatch(
  destinationName?: string | null,
  tripName?: string | null
): boolean {
  return resolveStrictDestinationKey(destinationName, tripName) !== null;
}

/**
 * Finds the best-matching curated TravelGuide for a trip's destination/name.
 * Strictly prioritizes `destinationName` (including "lat, lng" map coordinates) so
 * unrecognized locations return null instead of falling back to an unrelated city.
 */
export function findMatchingGuideForTrip(
  destinationName?: string | null,
  tripName?: string | null
): TravelGuide | null {
  const strictKey = resolveStrictDestinationKey(destinationName, tripName);
  if (strictKey) {
    const combinedNorm = normalizeText(`${destinationName || ""} ${tripName || ""}`);
    if (
      strictKey === "hue" &&
      (combinedNorm.includes("thien mu") ||
        combinedNorm.includes("nha vuon") ||
        combinedNorm.includes("kim long"))
    ) {
      return TRAVEL_GUIDES.find((g) => g.id === "guide-chua-thien-mu") || null;
    }

    const mappedGuideId = STRICT_KEY_TO_DEFAULT_GUIDE_ID[strictKey];
    if (mappedGuideId) {
      return TRAVEL_GUIDES.find((g) => g.id === mappedGuideId) || null;
    }
    return null;
  }

  return null;
}

/**
 * Computes the next non-overlapping 24h time window for a given day's items.
 */
export function computeNextSuggestedTimeSlot(
  dayItems: readonly Pick<ItineraryItem, "startTime" | "endTime">[]
): { startTime: string; endTime: string } {
  if (!dayItems || dayItems.length === 0) {
    return { startTime: "08:30", endTime: "10:30" };
  }

  let latestEndMinutes = 8 * 60;
  for (const item of dayItems) {
    const startMin = timeStringToMinutes(item.startTime);
    const endMin = timeStringToMinutes(item.endTime);

    if (endMin !== null) {
      latestEndMinutes = Math.max(latestEndMinutes, endMin);
    } else if (startMin !== null) {
      latestEndMinutes = Math.max(latestEndMinutes, startMin + 90);
    }
  }

  const nextStartMin = Math.min(latestEndMinutes + 30, 22 * 60 + 30);
  const nextEndMin = Math.min(nextStartMin + 120, 23 * 60 + 50);

  return {
    startTime: minutesToTimeString(nextStartMin),
    endTime: minutesToTimeString(Math.max(nextEndMin, nextStartMin + 30)),
  };
}

/**
 * Checks whether a candidate place name closely duplicates an existing item in the same day.
 */
export function isDuplicatePlaceInDay(
  candidateName: string,
  dayItems: readonly Pick<ItineraryItem, "placeName">[]
): boolean {
  const normCandidate = normalizeText(candidateName);
  if (!normCandidate) return false;

  return dayItems.some((item) => {
    const normExisting = normalizeText(item.placeName);
    if (!normExisting) return false;
    return (
      normExisting === normCandidate ||
      (normCandidate.length >= 6 && normExisting.includes(normCandidate)) ||
      (normExisting.length >= 6 && normCandidate.includes(normExisting))
    );
  });
}

/**
 * Returns destination-matched attraction suggestions annotated with duplicate status and next suggested slot.
 */
export function getSuggestedSpotsForDay(
  destinationName: string | null | undefined,
  tripName: string | null | undefined,
  dayItems: readonly ItineraryItem[]
): SuggestedSpotOption[] {
  const spots = findStrictItinerarySpotsForDestination(destinationName, tripName);
  if (spots.length === 0) return [];
  const nextSlot = computeNextSuggestedTimeSlot(dayItems);

  return spots.map((spot) => ({
    spot,
    isAlreadyAdded: isDuplicatePlaceInDay(spot.name, dayItems),
    suggestedStartTime: nextSlot.startTime,
    suggestedEndTime: nextSlot.endTime,
  }));
}

/**
 * Builds a schema-valid payload to add a single curated spot to a target day.
 */
export function buildSingleSpotPayload(
  spot: ItinerarySpot,
  dayDate: string,
  dayItems: readonly ItineraryItem[]
): CreateItineraryItemFormData {
  const { startTime, endTime } = computeNextSuggestedTimeSlot(dayItems);

  return {
    dayDate,
    placeName: spot.name.slice(0, 200),
    address: spot.address ? spot.address.slice(0, 500) : undefined,
    latitude: spot.lat,
    longitude: spot.lng,
    isLocked: false,
    startTime,
    endTime,
    note: spot.category ? `Gợi ý tham quan · ${spot.category}` : undefined,
  };
}

function clampPlaceTitle(rawTitle: string): string {
  const trimmed = rawTitle.trim();
  if (trimmed.length <= 200) return trimmed;
  return `${trimmed.slice(0, 197).trimEnd()}...`;
}

function buildDayPayloadsFromGuideSection(
  guideDay: GuideSectionDay,
  targetDate: string,
  existingDayItems: readonly ItineraryItem[],
  destinationHint: string,
  provinceHint?: string
): CreateItineraryItemFormData[] {
  const workingItems: Array<Pick<ItineraryItem, "placeName" | "startTime" | "endTime">> = [
    ...existingDayItems,
  ];
  const payloads: CreateItineraryItemFormData[] = [];
  const dayHasNoItemsYet = existingDayItems.length === 0;
  const cleanAddress = (provinceHint || destinationHint || "").trim().slice(0, 500) || undefined;

  guideDay.places.forEach((rawPlace, idx) => {
    const placeName = clampPlaceTitle(rawPlace);
    if (!placeName || isDuplicatePlaceInDay(placeName, workingItems)) {
      return;
    }

    let slot: { startTime: string; endTime: string };
    if (dayHasNoItemsYet && idx < DEFAULT_TEMPLATE_SLOTS.length) {
      slot = DEFAULT_TEMPLATE_SLOTS[idx];
    } else {
      slot = computeNextSuggestedTimeSlot(workingItems);
    }

    const coords = resolveItemCoordinates({ placeName }, destinationHint);

    const payload: CreateItineraryItemFormData = {
      dayDate: targetDate,
      placeName,
      address: cleanAddress,
      latitude: coords ? coords[0] : null,
      longitude: coords ? coords[1] : null,
      isLocked: false,
      startTime: slot.startTime,
      endTime: slot.endTime,
      note: idx === 0 && guideDay.note ? guideDay.note.slice(0, 1000) : undefined,
    };

    payloads.push(payload);
    workingItems.push({
      placeName: payload.placeName,
      startTime: payload.startTime,
      endTime: payload.endTime ?? null,
    });
  });

  return payloads;
}

/**
 * Converts a TravelGuide's sampleDays into deduplicated, coordinate-resolved itinerary payloads
 * for either a single selected day or across matching trip days.
 */
export function buildGuideTemplatePayloads(
  guide: TravelGuide,
  tripDays: readonly TripDayInfo[],
  existingItems: readonly ItineraryItem[],
  scope: GuideTemplateApplyScope
): CreateItineraryItemFormData[] {
  const sampleDays = guide.sections.sampleDays;
  if (!sampleDays || sampleDays.length === 0) {
    return [];
  }

  const destinationHint = guide.destination;
  const provinceHint = guide.province;

  if (scope.mode === "single-day") {
    const guideDay = sampleDays[scope.dayIndex % sampleDays.length];
    const dayExisting = existingItems.filter((it) => it.dayDate === scope.targetDate);
    return buildDayPayloadsFromGuideSection(
      guideDay,
      scope.targetDate,
      dayExisting,
      destinationHint,
      provinceHint
    );
  }

  const daysToApply = Math.min(tripDays.length, sampleDays.length);
  const allPayloads: CreateItineraryItemFormData[] = [];

  for (let i = 0; i < daysToApply; i++) {
    const tripDay = tripDays[i];
    const guideDay = sampleDays[i];
    const dayExisting = existingItems.filter((it) => it.dayDate === tripDay.dateString);
    const dayPayloads = buildDayPayloadsFromGuideSection(
      guideDay,
      tripDay.dateString,
      dayExisting,
      destinationHint,
      provinceHint
    );
    allPayloads.push(...dayPayloads);
  }

  return allPayloads;
}
