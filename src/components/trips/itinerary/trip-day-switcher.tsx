"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { TripDayInfo } from "@/lib/itinerary/date";
import { ItineraryItem } from "@/types/trip";

interface TripDaySwitcherProps {
  tripDays: TripDayInfo[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
  items: ItineraryItem[];
  variant?: "segmented" | "pills";
}

export function TripDaySwitcher({
  tripDays,
  selectedDate,
  onSelectDate,
  items,
  variant = "segmented",
}: TripDaySwitcherProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isMouseDownRef = React.useRef(false);
  const startXRef = React.useRef(0);
  const scrollLeftRef = React.useRef(0);
  const hasDraggedRef = React.useRef(false);

  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);

  // Kiểm tra khả năng cuộn của container để ẩn/hiện nút mũi tên
  const checkScrollability = React.useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  React.useEffect(() => {
    checkScrollability();
    window.addEventListener("resize", checkScrollability);
    return () => window.removeEventListener("resize", checkScrollability);
  }, [checkScrollability, tripDays]);

  // Tự động cuộn ngày đang chọn vào giữa vùng nhìn
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const activeTab = el.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (activeTab) {
      activeTab.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [selectedDate]);

  // Bắt đầu kéo/vuốt chuột
  const handleMouseDown = (e: React.MouseEvent) => {
    const el = containerRef.current;
    if (!el) return;
    isMouseDownRef.current = true;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftRef.current = el.scrollLeft;
    hasDraggedRef.current = false;
    setIsDragging(true);
  };

  // Di chuyển chuột khi đang nhấn (vuốt trái/phải)
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDownRef.current) return;
    const el = containerRef.current;
    if (!el) return;

    e.preventDefault();
    const currentX = e.pageX - el.offsetLeft;
    const distance = (currentX - startXRef.current) * 1.5;

    if (Math.abs(distance) > 4) {
      hasDraggedRef.current = true;
    }

    el.scrollLeft = scrollLeftRef.current - distance;
    checkScrollability();
  };

  // Thả chuột
  const handleMouseUp = () => {
    isMouseDownRef.current = false;
    setIsDragging(false);
  };

  // Cuộn bằng con lăn chuột ngang
  const handleWheel = (e: React.WheelEvent) => {
    const el = containerRef.current;
    if (!el) return;
    if (e.deltaY !== 0) {
      el.scrollLeft += e.deltaY;
      checkScrollability();
    }
  };

  // Cuộn sang trái hoặc phải bằng nút mũi tên
  const scrollByAmount = (amount: number) => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollBy({ left: amount, behavior: "smooth" });
    setTimeout(checkScrollability, 300);
  };

  const isSegmented = variant === "segmented";

  return (
    <div className="relative group/switcher min-w-0 max-w-full">
      {/* Nút cuộn sang trái */}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByAmount(-200)}
          className="absolute left-1 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-white/95 dark:bg-[#1E293B]/95 border border-border-hairline dark:border-[#334155] shadow-md flex items-center justify-center text-yale-blue dark:text-slate-200 hover:text-cerulean transition-all cursor-pointer"
          aria-label="Cuộn sang trái"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}

      {/* Dải danh sách ngày vuốt chuột trái - phải */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onScroll={checkScrollability}
        className={`flex items-center overflow-x-auto scrollbar-none select-none transition-colors ${
          isSegmented
            ? "gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-[#0B1220] border border-border-hairline dark:border-[#22304A]"
            : "gap-2 pb-1 -mx-1 px-1"
        } ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        role="tablist"
        aria-label="Chọn ngày trong lịch trình (có thể vuốt chuột trái - phải)"
      >
        {tripDays.map((day) => {
          const isActive = day.dateString === selectedDate;
          const dayStopCount = items.filter((it) => it.dayDate === day.dateString).length;

          return (
            <button
              key={day.dateString}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`day-panel-${day.dayIndex}`}
              id={`day-tab-${day.dayIndex}`}
              title={day.fullFormattedText}
              onClick={() => {
                // Nếu người dùng đang vuốt chuột kéo thanh thì không kích hoạt đổi ngày
                if (!hasDraggedRef.current) {
                  onSelectDate(day.dateString);
                }
              }}
              className={
                isSegmented
                  ? `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cerulean/30 ${
                      isActive
                        ? "bg-white dark:bg-[#1E2D4A] text-yale-blue dark:text-white shadow-xs"
                        : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-white/5"
                    }`
                  : `inline-flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold text-xs sm:text-sm shrink-0 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cerulean/30 ${
                      isActive
                        ? "bg-cerulean text-on-primary shadow-[0_2px_8px_rgba(26,117,159,0.25)] ring-1 ring-cerulean"
                        : "bg-surface-card hover:bg-hover-row dark:hover:bg-[#1E2D4A] text-yale-blue border border-divider-border shadow-[0_1px_4px_rgba(24,78,119,0.04)]"
                    }`
              }
            >
              <span>
                {isSegmented ? `${day.dayLabel} · ${day.shortDateText}` : day.fullFormattedText}
              </span>
              {dayStopCount > 0 && (
                <span
                  className={`text-[10.5px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${
                    isSegmented
                      ? isActive
                        ? "bg-cerulean/12 dark:bg-[#38BDF8]/20 text-cerulean dark:text-[#38BDF8]"
                        : "bg-slate-300/70 dark:bg-[#182338] text-slate-700 dark:text-slate-300"
                      : isActive
                      ? "bg-black/25 text-white"
                      : "bg-surface-container text-cerulean"
                  }`}
                >
                  {dayStopCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Nút cuộn sang phải */}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByAmount(200)}
          className="absolute right-1 top-1/2 -translate-y-1/2 z-10 w-6 h-6 rounded-full bg-white/95 dark:bg-[#1E293B]/95 border border-border-hairline dark:border-[#334155] shadow-md flex items-center justify-center text-yale-blue dark:text-slate-200 hover:text-cerulean transition-all cursor-pointer"
          aria-label="Cuộn sang phải"
        >
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
