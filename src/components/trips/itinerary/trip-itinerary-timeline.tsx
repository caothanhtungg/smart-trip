"use client";

import * as React from "react";
import { Plus, Calendar } from "lucide-react";
import {
  ItineraryItem,
  TripDetailData,
  TripExpense,
  TripMember,
  TimeConflictInfo,
} from "@/types/trip";
import { TripDayInfo } from "@/lib/itinerary/date";
import { detectTimeConflict, canAddItineraryItem } from "@/lib/itinerary/validation";
import { TripItineraryCard } from "./trip-itinerary-card";

interface TripItineraryTimelineProps {
  trip: TripDetailData;
  tripDays: TripDayInfo[];
  selectedDate: string;
  items: ItineraryItem[];
  expenses: TripExpense[];
  currentMember?: TripMember;
  isHost: boolean;
  hasSuggestions?: boolean;
  onOpenAddModal: (dayDate: string) => void;
  onEditItem: (item: ItineraryItem) => void;
  onDeleteItem: (item: ItineraryItem) => void;
  onAddExpenseForItem: (item: ItineraryItem) => void;
}

export function TripItineraryTimeline({
  trip,
  tripDays,
  selectedDate,
  items,
  expenses,
  currentMember,
  isHost,
  hasSuggestions = false,
  onOpenAddModal,
  onEditItem,
  onDeleteItem,
  onAddExpenseForItem,
}: TripItineraryTimelineProps) {
  const canAdd = canAddItineraryItem(trip.status, currentMember?.status || "ACTIVE");
  const currentDayInfo = tripDays.find((d) => d.dateString === selectedDate) || tripDays[0];

  const dayItems = React.useMemo(() => {
    return items.filter((item) => item.dayDate === selectedDate);
  }, [items, selectedDate]);

  const conflictMap = React.useMemo(() => {
    const map = new Map<string, TimeConflictInfo>();
    for (const item of dayItems) {
      const conf = detectTimeConflict(item, dayItems);
      if (conf.hasConflict) {
        map.set(item.id, conf);
      }
    }
    return map;
  }, [dayItems]);

  if (dayItems.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 rounded-2xl border border-dashed border-border-hairline dark:border-[#24314A] bg-slate-50/40 dark:bg-[#0E1526]/60">
        <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-[#162238] border border-sky-100 dark:border-[#24314A] flex items-center justify-center text-cerulean dark:text-[#38BDF8] mb-3.5">
          <Calendar className="w-6 h-6" aria-hidden="true" />
        </div>
        <h3 className="font-bold text-sm sm:text-base text-yale-blue dark:text-white mb-1">
          Chưa có địa điểm nào trong {currentDayInfo?.dayLabel || "ngày này"}
        </h3>
        <p className="text-xs sm:text-sm text-text-muted dark:text-slate-400 max-w-md">
          {canAdd
            ? hasSuggestions
              ? "Chọn nhanh các điểm gợi ý bên dưới hoặc bắt đầu từ thanh công cụ phía trên."
              : "Chưa có dữ liệu gợi ý tự động cho điểm đến này — bạn có thể thêm điểm dừng mới."
            : "Ngày này hiện chưa có lịch trình được thêm vào."}
        </p>

        {canAdd && !hasSuggestions && (
          <div className="mt-5">
            <button
              type="button"
              onClick={() => onOpenAddModal(selectedDate)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cerulean hover:bg-baltic-blue dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] text-white dark:text-[#082F49] font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Thêm điểm đầu tiên</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ol
        className="relative pl-7 sm:pl-9 pt-1 list-none m-0 p-0"
        role="list"
        aria-label={`Danh sách ${dayItems.length} địa điểm trong ngày`}
      >
        {dayItems.map((item, idx) => (
          <TripItineraryCard
            key={item.id}
            item={item}
            index={idx}
            totalItems={dayItems.length}
            isLast={idx === dayItems.length - 1}
            conflict={conflictMap.get(item.id)}
            tripStatus={trip.status}
            currentMember={currentMember}
            isHost={isHost}
            expenses={expenses}
            onEdit={onEditItem}
            onDelete={onDeleteItem}
            onAddExpense={onAddExpenseForItem}
          />
        ))}
      </ol>

      {canAdd && (
        <div className="relative pl-7 sm:pl-9 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenAddModal(selectedDate)}
            className="w-full py-2.5 px-4 rounded-xl border border-dashed border-divider-border dark:border-[#24314A] hover:border-cerulean dark:hover:border-[#38BDF8] hover:bg-hover-row dark:hover:bg-[#151F33] text-cerulean dark:text-[#38BDF8] font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Thêm điểm dừng tiếp theo vào {currentDayInfo?.dayLabel || "ngày này"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
