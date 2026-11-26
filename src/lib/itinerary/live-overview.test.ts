import { describe, expect, it } from "vitest";
import { formatShortDayMonth, selectLiveOverviewStops } from "@/lib/itinerary/live-overview";
import { ItineraryItem } from "@/types/trip";

function makeItem(overrides: Partial<ItineraryItem>): ItineraryItem {
  return {
    id: overrides.id ?? "it-1",
    tripId: "trip-1",
    dayDate: "2026-11-26",
    sortOrder: 0,
    placeName: "Điểm tham quan",
    createdByMemberId: "mem-1",
    ...overrides,
  };
}

describe("selectLiveOverviewStops", () => {
  const trip = {
    startDate: "2026-11-26",
    endDate: "2026-11-28",
  };

  it("includes only today's unvisited or in-progress stops and skips past stops and other days", () => {
    const items: ItineraryItem[] = [
      makeItem({
        id: "yesterday",
        dayDate: "2026-11-25",
        startTime: "10:00",
        endTime: "12:00",
        placeName: "Điểm hôm qua",
      }),
      makeItem({
        id: "today-morning",
        dayDate: "2026-11-26",
        startTime: "08:00",
        endTime: "09:30",
        placeName: "Bến thuyền sáng",
        sortOrder: 0,
      }),
      makeItem({
        id: "today-noon",
        dayDate: "2026-11-26",
        startTime: "11:30",
        endTime: "13:00",
        placeName: "Ăn trưa",
        sortOrder: 1,
      }),
      makeItem({
        id: "today-evening",
        dayDate: "2026-11-26",
        startTime: "17:00",
        endTime: "19:00",
        placeName: "Đón hoàng hôn",
        sortOrder: 3,
      }),
      makeItem({
        id: "today-now",
        dayDate: "2026-11-26",
        startTime: "13:30",
        endTime: "15:30",
        placeName: "Nhà vườn An Hiên",
        sortOrder: 2,
      }),
      makeItem({
        id: "today-unscheduled",
        dayDate: "2026-11-26",
        placeName: "Chợ đêm tự do",
        sortOrder: 4,
      }),
      makeItem({
        id: "tomorrow",
        dayDate: "2026-11-27",
        startTime: "08:00",
        endTime: "10:00",
        placeName: "Điểm ngày 2",
      }),
    ];

    const now = new Date(2026, 10, 26, 14, 15, 0); // 2026-11-26 14:15 local
    const res = selectLiveOverviewStops(trip, items, now);

    expect(res.mode).toBe("today");
    expect(res.targetDate).toBe("2026-11-26");
    expect(res.totalStopsInTargetDay).toBe(5);
    expect(res.completedStopsCount).toBe(2);
    expect(res.remainingStops.map((s) => s.item.id)).toEqual([
      "today-now",
      "today-evening",
      "today-unscheduled",
    ]);
    expect(res.remainingStops[0].timeStatus.isInProgress).toBe(true);
    expect(res.remainingStops[1].timeStatus.isUpcoming).toBe(true);
  });

  it("returns empty remainingStops without spilling into tomorrow when all stops today are past", () => {
    const items: ItineraryItem[] = [
      makeItem({ id: "t1", dayDate: "2026-11-26", startTime: "08:00", endTime: "09:30" }),
      makeItem({ id: "t2", dayDate: "2026-11-26", startTime: "14:00", endTime: "16:00" }),
      makeItem({ id: "d2", dayDate: "2026-11-27", startTime: "08:00", endTime: "10:00" }),
    ];

    const lateNight = new Date(2026, 10, 26, 22, 0, 0);
    const res = selectLiveOverviewStops(trip, items, lateNight);

    expect(res.mode).toBe("today");
    expect(res.totalStopsInTargetDay).toBe(2);
    expect(res.completedStopsCount).toBe(2);
    expect(res.remainingStops).toEqual([]);
  });

  it("shows only Day 1 stops for an upcoming future trip", () => {
    const items: ItineraryItem[] = [
      makeItem({ id: "d1", dayDate: "2026-12-01", startTime: "08:00", endTime: "10:00" }),
      makeItem({ id: "d2", dayDate: "2026-12-02", startTime: "08:00", endTime: "10:00" }),
    ];

    const today = new Date(2026, 10, 26, 14, 15, 0);
    const res = selectLiveOverviewStops(
      { startDate: "2026-12-01", endDate: "2026-12-03" },
      items,
      today
    );

    expect(res.mode).toBe("upcoming-trip");
    expect(res.targetDate).toBe("2026-12-01");
    expect(res.remainingStops.map((s) => s.item.id)).toEqual(["d1"]);
  });

  it("returns ended-trip with no stops after trip endDate", () => {
    const items: ItineraryItem[] = [
      makeItem({ id: "old", dayDate: "2026-11-20", startTime: "08:00", endTime: "10:00" }),
    ];

    const today = new Date(2026, 10, 26, 14, 15, 0);
    const res = selectLiveOverviewStops(
      { startDate: "2026-11-18", endDate: "2026-11-20" },
      items,
      today
    );

    expect(res.mode).toBe("ended-trip");
    expect(res.remainingStops).toEqual([]);
    expect(formatShortDayMonth("2026-11-26")).toBe("26/11");
  });
});
