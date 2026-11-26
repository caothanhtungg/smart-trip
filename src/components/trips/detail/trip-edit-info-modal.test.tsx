import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/toast";
import { TripEditInfoModal } from "@/components/trips/detail/trip-edit-info-modal";
import { TripDetailData } from "@/types/trip";

vi.mock("@/components/map/InteractiveMap", () => ({
  default: () => <div data-testid="mock-interactive-map" />,
}));

function makeTrip(overrides: Partial<TripDetailData> = {}): TripDetailData {
  return {
    id: "trip-hue-test",
    name: "hu h",
    destination: "dfsdfsd",
    startDate: "2026-11-14",
    endDate: "2026-11-18",
    budgetAmount: 5000000,
    status: "ACTIVE",
    inviteCode: "HUE2026",
    updatedAt: "2026-11-26T00:00:00.000Z",
    members: [],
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
    itineraryItems: [],
    ...overrides,
  };
}

describe("TripEditInfoModal", () => {
  it("renders DestinationMapPicker, Vietnamese DD/MM/YYYY date pickers, duration pill, and unmatched hint", () => {
    const html = renderToStaticMarkup(
      <ToastProvider>
        <TripEditInfoModal
          isOpen
          onClose={vi.fn()}
          trip={makeTrip()}
          onSave={vi.fn()}
          onArchive={vi.fn()}
        />
      </ToastProvider>
    );

    expect(html).toContain('role="combobox"');
    expect(html).toContain("Chọn trên bản đồ");
    expect(html).toContain("Chưa nhận diện địa danh trong bộ gợi ý lịch trình");
    expect(html).toContain("14/11/2026");
    expect(html).toContain("18/11/2026");
    expect(html).toContain("5 ngày 4 đêm");
    expect(html).toContain("5 triệu");
    expect(html).toContain("Lưu thay đổi");
    // Mobile viewport safety: bounded height with pinned bottom action bar
    expect(html).toContain("max-h-[90dvh]");
    expect(html).toContain("shrink-0");
  });

  it("shows destination sync confirmation for known region and warns when itinerary items sit outside dates", () => {
    const html = renderToStaticMarkup(
      <ToastProvider>
        <TripEditInfoModal
          isOpen
          onClose={vi.fn()}
          trip={makeTrip({
            destination: "Thừa Thiên Huế",
            itineraryItems: [
              {
                id: "it-out",
                tripId: "trip-hue-test",
                dayDate: "2026-11-20",
                sortOrder: 1,
                placeName: "Lăng Tự Đức",
                createdByMemberId: "mem-1",
              },
            ],
          })}
          onSave={vi.fn()}
        />
      </ToastProvider>
    );

    expect(html).toContain("Đồng bộ gợi ý lịch trình &amp; bản đồ");
    expect(html).toContain("1</strong> điểm lịch trình nằm ngoài khoảng ngày mới");
  });
});
