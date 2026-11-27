import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { TripSessionProvider } from "@/components/trips/detail/trip-session-context";
import { TripItineraryTab } from "@/components/trips/itinerary/trip-itinerary-tab";
import { TripItinerarySuggestionsView } from "@/components/trips/itinerary/trip-itinerary-suggestions-panel";
import { generateTripDays } from "@/lib/itinerary/date";
import { findMatchingGuideForTrip, getSuggestedSpotsForDay } from "@/lib/itinerary/suggestions";
import { TripDetailData } from "@/types/trip";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/trips/mock-caobang/itinerary",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/components/map/InteractiveMap", () => ({
  default: ({ points }: { points: Array<{ title: string }> }) => (
    <div data-testid="mock-interactive-map">Map points: {points.length}</div>
  ),
}));

function makeCaoBangTrip(itineraryItems: TripDetailData["itineraryItems"]): TripDetailData {
  return {
    id: "trip-caobang-test",
    name: "Khám phá Thác Bản Giốc & Non nước Cao Bằng",
    destination: "Thác Bản Giốc & Non nước Cao Bằng",
    startDate: "2026-11-19",
    endDate: "2026-11-21",
    budgetAmount: 5000000,
    status: "ACTIVE",
    inviteCode: "CB2026",
    updatedAt: "2026-11-26T00:00:00.000Z",
    members: [
      {
        id: "mem-1",
        userId: "usr-1",
        name: "Trưởng nhóm",
        role: "HOST",
        isHost: true,
        status: "ACTIVE",
        joinOrder: 1,
        spentAmount: 0,
      },
    ],
    currentMemberId: "mem-1",
    currentRole: "HOST",
    plannedBudget: 5000000,
    totalSpent: 0,
    userSpent: 0,
    expenseCount: 0,
    paidActivitiesCount: 0,
    recentExpenses: [],
    expenses: [],
    categoryAllocations: [],
    itineraryItems,
  };
}

describe("Consolidated Kiểu B Itinerary Workspace", () => {
  it("hides duplicate empty-state suggestion controls, optimizes only when >=2 items, and surfaces Cao Bằng quick-adds", () => {
    const trip = makeCaoBangTrip([]);
    const html = renderToStaticMarkup(
      <ToastProvider>
        <TripSessionProvider initialTrip={trip} isRealApi={false}>
          <TripItineraryTab />
        </TripSessionProvider>
      </ToastProvider>
    );

    // Single Gợi ý & Mẫu entry across the entire empty-day workspace
    expect(html.match(/Gợi ý &amp; Mẫu/g)?.length).toBe(1);
    expect(html).not.toContain("Mở Gợi ý &amp; Mẫu");
    expect(html).not.toContain("Tự thêm thủ công");
    expect(html).not.toContain("Xem mẫu 3 ngày");
    expect(html.match(/Thêm điểm/g)?.length).toBe(1);
    expect(html).toContain("Thác Bản Giốc");
    // Progressive disclosure: hidden when fewer than 2 items
    expect(html).not.toContain("Tối ưu thứ tự");
    expect(html).not.toContain("Lưu ý hành trình");
    expect(html).not.toContain("Thêm từ 2 địa điểm trở lên");
  });

  it("renders local Thừa Thiên Huế quick-adds without Quảng Ninh, and hides Suggestions button for unknown destinations", () => {
    const hueTrip: TripDetailData = {
      ...makeCaoBangTrip([]),
      name: "Khám phá Cố đô",
      destination: "Thừa Thiên Huế",
    };
    const hueHtml = renderToStaticMarkup(
      <ToastProvider>
        <TripSessionProvider initialTrip={hueTrip} isRealApi={false}>
          <TripItineraryTab />
        </TripSessionProvider>
      </ToastProvider>
    );
    expect(hueHtml).toContain("Đại Nội Huế");
    expect(hueHtml).not.toContain("Bảo tàng Quảng Ninh");

    const unknownTrip: TripDetailData = {
      ...makeCaoBangTrip([]),
      name: "Chuyến đi tự do",
      destination: "Sao Hỏa",
    };
    const unknownHtml = renderToStaticMarkup(
      <ToastProvider>
        <TripSessionProvider initialTrip={unknownTrip} isRealApi={false}>
          <TripItineraryTab />
        </TripSessionProvider>
      </ToastProvider>
    );
    expect(unknownHtml).not.toContain("Gợi ý &amp; Mẫu");
    expect(unknownHtml).toContain("Thêm điểm đầu tiên");
    expect(unknownHtml).not.toContain("Bảo tàng Quảng Ninh");
  });

  it("reveals optimize action cleanly when a day has at least 2 stops", () => {
    const trip = makeCaoBangTrip([
      {
        id: "it-1",
        tripId: "trip-caobang-test",
        dayDate: "2026-11-19",
        sortOrder: 1,
        placeName: "Thác Bản Giốc",
        startTime: "08:30",
        endTime: "10:30",
        createdByMemberId: "mem-1",
      },
      {
        id: "it-2",
        tripId: "trip-caobang-test",
        dayDate: "2026-11-19",
        sortOrder: 2,
        placeName: "Động Ngườm Ngao",
        startTime: "11:00",
        endTime: "13:00",
        createdByMemberId: "mem-1",
      },
    ]);

    const html = renderToStaticMarkup(
      <ToastProvider>
        <TripSessionProvider initialTrip={trip} isRealApi={false}>
          <TripItineraryTab />
        </TripSessionProvider>
      </ToastProvider>
    );

    expect(html).toContain("Tối ưu thứ tự");
    expect(html).toContain("2 điểm");
    expect(html).toContain("Chọn phương tiện di chuyển");
    expect(html).toContain("Lái xe");
    expect(html).toContain("Xe đạp");
    expect(html).toContain("Đi bộ");
    // Sticky bounded right map container so long left lists never stretch map vertically
    expect(html).toContain("lg:sticky lg:top-6");
    expect(html).toContain("lg:h-[400px]");
    expect(html).toContain("overflow-x-clip");
  });

  it("renders guide template preview and apply actions in Suggestions view", () => {
    const tripDays = generateTripDays("2026-11-19", "2026-11-21");
    const guide = findMatchingGuideForTrip("Thác Bản Giốc", "Cao Bằng")!;
    const spots = getSuggestedSpotsForDay("Cao Bằng", "", []);

    const html = renderToStaticMarkup(
      <TripItinerarySuggestionsView
        destinationLabel="Cao Bằng"
        currentDayInfo={tripDays[0]}
        tripDays={tripDays}
        spotOptions={spots}
        matchedGuide={guide}
        initialTab="template"
        addingSpotName={null}
        applyingTemplateScope={null}
        onQuickAddSpot={vi.fn()}
        onApplyTemplate={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(html).toContain("Áp dụng vào Ngày 1");
    expect(html).toContain("Áp dụng cả 3 ngày");
    expect(html).toContain("Đèo Mã Phục");
  });
});
