import { describe, expect, it } from "vitest";
import { TRAVEL_GUIDES } from "@/lib/guides/guide-data";
import {
  buildGuideTemplatePayloads,
  buildSingleSpotPayload,
  computeNextSuggestedTimeSlot,
  findMatchingGuideForTrip,
  getSuggestedSpotsForDay,
  hasExplicitDestinationMatch,
  isDuplicatePlaceInDay,
} from "@/lib/itinerary/suggestions";
import { generateTripDays } from "@/lib/itinerary/date";
import { CreateItineraryItemSchema } from "@/lib/validation/itinerary";
import { ItineraryItem } from "@/types/trip";

describe("Itinerary Suggestions Engine", () => {
  const tripDays = generateTripDays("2026-11-19", "2026-11-21");

  it("matches Cao Bằng / Thác Bản Giốc guide accurately and returns null for unknown placeholders", () => {
    const caoBangGuide = findMatchingGuideForTrip(
      "Thác Bản Giốc & Non nước Cao Bằng",
      "Khám phá Thác Bản Giốc & Non nước Cao Bằng"
    );
    expect(caoBangGuide).not.toBeNull();
    expect(caoBangGuide?.id).toBe("guide-thac-ban-gioc");
    expect(caoBangGuide?.sections.sampleDays.length).toBe(3);

    const unknownGuide = findMatchingGuideForTrip("Chưa xác định", "dfs v324");
    expect(unknownGuide).toBeNull();
    expect(hasExplicitDestinationMatch("Chưa xác định", "dfs v324")).toBe(false);
    expect(hasExplicitDestinationMatch("Cao Bằng", "Thác Bản Giốc")).toBe(true);
  });

  it("allocates sequential non-overlapping time slots starting from 08:30", () => {
    expect(computeNextSuggestedTimeSlot([])).toEqual({
      startTime: "08:30",
      endTime: "10:30",
    });

    expect(
      computeNextSuggestedTimeSlot([
        { startTime: "08:30", endTime: "10:30" },
        { startTime: "11:00", endTime: "13:00" },
      ])
    ).toEqual({
      startTime: "13:30",
      endTime: "15:30",
    });

    // Handles late evening bounds without overflowing 23:59
    const lateSlot = computeNextSuggestedTimeSlot([
      { startTime: "21:30", endTime: "23:10" },
    ]);
    expect(lateSlot.startTime).toBe("22:30");
    expect(lateSlot.endTime >= lateSlot.startTime).toBe(true);
  });

  it("flags already-added destination spots in a day using diacritic-insensitive matching", () => {
    const existing: ItineraryItem[] = [
      {
        id: "it-1",
        tripId: "trip-1",
        dayDate: "2026-11-19",
        sortOrder: 1,
        placeName: "Thác Bản Giốc",
        address: "Đàm Thủy, Trùng Khánh, Cao Bằng",
        startTime: "08:30",
        endTime: "10:30",
        createdByMemberId: "mem-1",
      },
    ];

    expect(isDuplicatePlaceInDay("Thac Ban Gioc", existing)).toBe(true);
    expect(isDuplicatePlaceInDay("Động Ngườm Ngao", existing)).toBe(false);

    const options = getSuggestedSpotsForDay(
      "Thác Bản Giốc & Non nước Cao Bằng",
      "Khám phá Cao Bằng",
      existing
    );
    const thacBanGioc = options.find((o) => o.spot.name === "Thác Bản Giốc");
    const nguomNgao = options.find((o) => o.spot.name === "Động Ngườm Ngao");

    expect(thacBanGioc?.isAlreadyAdded).toBe(true);
    expect(nguomNgao?.isAlreadyAdded).toBe(false);
    expect(nguomNgao?.suggestedStartTime).toBe("11:00");
    expect(nguomNgao?.suggestedEndTime).toBe("13:00");
  });

  it("produces schema-valid single-spot payloads and multi-day template payloads with coordinates", () => {
    const guide = findMatchingGuideForTrip("Thác Bản Giốc", "Cao Bằng");
    expect(guide).not.toBeNull();

    const singleSpot = getSuggestedSpotsForDay("Cao Bằng", "", [])[0].spot;
    const singlePayload = buildSingleSpotPayload(singleSpot, "2026-11-19", []);
    expect(CreateItineraryItemSchema.safeParse(singlePayload).success).toBe(true);
    expect(singlePayload.latitude).toBeTypeOf("number");

    const singleDayPayloads = buildGuideTemplatePayloads(guide!, tripDays, [], {
      mode: "single-day",
      dayIndex: 1,
      targetDate: "2026-11-20",
    });
    expect(singleDayPayloads.length).toBe(guide!.sections.sampleDays[1].places.length);
    for (const p of singleDayPayloads) {
      expect(p.dayDate).toBe("2026-11-20");
      expect(CreateItineraryItemSchema.safeParse(p).success).toBe(true);
    }

    const allDaysPayloads = buildGuideTemplatePayloads(guide!, tripDays, [], {
      mode: "all-days",
    });
    const expectedTotal = guide!.sections.sampleDays.reduce((s, d) => s + d.places.length, 0);
    expect(allDaysPayloads.length).toBe(expectedTotal);
    expect(allDaysPayloads.some((p) => p.latitude != null && p.longitude != null)).toBe(true);
  });

  it("deduplicates existing spots when applying a guide template onto a partially planned day", () => {
    const guide = findMatchingGuideForTrip("Thác Bản Giốc", "Cao Bằng")!;
    const firstPlaceInDay1 = guide.sections.sampleDays[0].places[0];

    const existing: ItineraryItem[] = [
      {
        id: "it-existing",
        tripId: "trip-1",
        dayDate: "2026-11-19",
        sortOrder: 1,
        placeName: firstPlaceInDay1,
        startTime: "08:00",
        endTime: "09:30",
        createdByMemberId: "mem-1",
      },
    ];

    const payloads = buildGuideTemplatePayloads(guide, tripDays, existing, {
      mode: "single-day",
      dayIndex: 0,
      targetDate: "2026-11-19",
    });

    expect(payloads.length).toBe(guide.sections.sampleDays[0].places.length - 1);
    expect(payloads[0].startTime >= "10:00").toBe(true);
  });

  it("matches Thừa Thiên Huế and all 26 curated guides without falling back to Bảo tàng Quảng Ninh", () => {
    const hueGuide = findMatchingGuideForTrip("Thừa Thiên Huế", "Đi Huế cuối tuần");
    expect(hueGuide?.id).toBe("guide-co-do-hue");

    const thienMuGuide = findMatchingGuideForTrip("Chùa Thiên Mụ, TP. Huế", "");
    expect(thienMuGuide?.id).toBe("guide-chua-thien-mu");

    const coordHueSpots = getSuggestedSpotsForDay("16.4637, 107.5909", "Kế hoạch mới", []);
    expect(coordHueSpots.some((s) => s.spot.name === "Đại Nội Huế (Hoàng thành)")).toBe(true);
    expect(coordHueSpots.some((s) => s.spot.name === "Bảo tàng Quảng Ninh")).toBe(false);

    // Ensure mainland Vung Tau doesn't mistakenly pull the Con Dao island guide
    expect(findMatchingGuideForTrip("Vũng Tàu", "Nghỉ cuối tuần")).toBeNull();
    // Ensure unknown destinations never return Ha Long spots
    expect(getSuggestedSpotsForDay("Chưa xác định", "dfs v324", [])).toEqual([]);

    // Every single guide in TRAVEL_GUIDES should resolve to local spots and a matching guide
    for (const guide of TRAVEL_GUIDES) {
      expect(findMatchingGuideForTrip(guide.destination)).not.toBeNull();
      expect(getSuggestedSpotsForDay(guide.destination, "", []).length).toBeGreaterThan(0);
    }

    // Applying Thiên Mụ guide creates distinct coordinates per Day 1 stop and clean province address
    const thienMuDay1Payloads = buildGuideTemplatePayloads(
      thienMuGuide!,
      tripDays,
      [],
      { mode: "single-day", dayIndex: 0, targetDate: "2026-11-19" }
    );
    expect(thienMuDay1Payloads.length).toBe(6);
    expect(thienMuDay1Payloads[0].address).toBe("Thừa Thiên Huế");
    const uniqueDay1Coords = new Set(
      thienMuDay1Payloads
        .filter((p) => p.latitude != null && p.longitude != null)
        .map((p) => `${p.latitude!.toFixed(4)},${p.longitude!.toFixed(4)}`)
    );
    expect(uniqueDay1Coords.size).toBeGreaterThanOrEqual(5);
  });
});
