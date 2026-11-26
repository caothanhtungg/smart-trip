"use client";

import * as React from "react";
import {
  Sparkles,
  Plus,
  Check,
  MapPin,
  BookOpen,
  Clock,
  ChevronRight,
  Loader2,
  X,
} from "lucide-react";
import { TravelGuide } from "@/lib/guides/guide-data";
import { ItinerarySpot } from "@/lib/geo/destination-spots";
import { TripDayInfo } from "@/lib/itinerary/date";
import { SuggestedSpotOption } from "@/lib/itinerary/suggestions";

export type SuggestionsSubTab = "spots" | "template";

interface TripItinerarySuggestionsViewProps {
  destinationLabel: string;
  currentDayInfo: TripDayInfo;
  tripDays: readonly TripDayInfo[];
  spotOptions: readonly SuggestedSpotOption[];
  matchedGuide: TravelGuide | null;
  activeTab?: SuggestionsSubTab;
  initialTab?: SuggestionsSubTab;
  addingSpotName: string | null;
  applyingTemplateScope: "single-day" | "all-days" | null;
  onTabChange?: (tab: SuggestionsSubTab) => void;
  onQuickAddSpot: (spot: ItinerarySpot) => Promise<void>;
  onApplyTemplate: (scope: "single-day" | "all-days") => Promise<void>;
  onClose: () => void;
}

export function TripItinerarySuggestionsView({
  destinationLabel,
  currentDayInfo,
  tripDays,
  spotOptions,
  matchedGuide,
  activeTab,
  initialTab = "spots",
  addingSpotName,
  applyingTemplateScope,
  onTabChange,
  onQuickAddSpot,
  onApplyTemplate,
  onClose,
}: TripItinerarySuggestionsViewProps) {
  const [internalTab, setInternalTab] = React.useState<SuggestionsSubTab>(
    initialTab === "template" && matchedGuide ? "template" : "spots"
  );

  const requestedTab = activeTab ?? internalTab;
  const subTab: SuggestionsSubTab =
    requestedTab === "template" && !matchedGuide ? "spots" : requestedTab;

  const handleSelectSubTab = (tab: SuggestionsSubTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  const applicableDaysCount = matchedGuide
    ? Math.min(tripDays.length, matchedGuide.sections.sampleDays.length)
    : 0;
  const activeGuideDayIndex = matchedGuide
    ? Math.max(0, currentDayInfo.dayIndex - 1) % matchedGuide.sections.sampleDays.length
    : 0;
  const activeGuideDay = matchedGuide?.sections.sampleDays[activeGuideDayIndex] ?? null;

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-navigation & Close row */}
      <div className="flex items-center justify-between gap-2 border-b border-border-hairline dark:border-[#1E2A42] pb-2.5">
        <div
          className="flex items-center gap-4"
          role="tablist"
          aria-label="Chế độ gợi ý lịch trình"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "spots"}
            onClick={() => handleSelectSubTab("spots")}
            className={`relative pb-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              subTab === "spots"
                ? "text-cerulean dark:text-[#38BDF8] after:absolute after:inset-x-0 after:-bottom-[11px] after:h-[2px] after:bg-cerulean dark:after:bg-[#38BDF8] after:rounded-full"
                : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-slate-200"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Nhặt điểm {destinationLabel}</span>
            <span className="text-[11px] opacity-75">({spotOptions.length})</span>
          </button>

          {matchedGuide && (
            <button
              type="button"
              role="tab"
              aria-selected={subTab === "template"}
              onClick={() => handleSelectSubTab("template")}
              className={`relative pb-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                subTab === "template"
                  ? "text-cerulean dark:text-[#38BDF8] after:absolute after:inset-x-0 after:-bottom-[11px] after:h-[2px] after:bg-cerulean dark:after:bg-[#38BDF8] after:rounded-full"
                  : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-slate-200"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mẫu {matchedGuide.sections.sampleDays.length} ngày</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white hover:bg-hover-row dark:hover:bg-[#1A243B] transition-colors cursor-pointer"
          aria-label="Đóng bảng gợi ý"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Xong</span>
        </button>
      </div>

      {/* TAB 1: PICK INDIVIDUAL SPOTS */}
      {subTab === "spots" && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {spotOptions.map(({ spot, isAlreadyAdded, suggestedStartTime, suggestedEndTime }) => {
              const isAddingThis = addingSpotName === spot.name;
              const isBusy = addingSpotName !== null || applyingTemplateScope !== null;

              return (
                <div
                  key={spot.name}
                  className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border transition-all ${
                    isAlreadyAdded
                      ? "bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-500/30"
                      : "bg-white dark:bg-[#151F33] border-border-hairline dark:border-[#22304A] hover:border-cerulean/50 dark:hover:border-[#38BDF8]/50"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-yale-blue dark:text-slate-100 truncate">
                      {spot.name}
                    </p>
                    <p className="text-[11px] text-text-muted dark:text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                      <span>{spot.category || "Tham quan"}</span>
                      {!isAlreadyAdded && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {suggestedStartTime}–{suggestedEndTime}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  {isAlreadyAdded ? (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-900/40 shrink-0">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      Đã có
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onQuickAddSpot(spot)}
                      aria-label={`Thêm ${spot.name} vào ${currentDayInfo.dayLabel}`}
                      className="w-8 h-8 rounded-lg bg-cerulean/10 dark:bg-[#38BDF8]/15 hover:bg-cerulean hover:text-white dark:hover:bg-[#38BDF8] dark:hover:text-[#082F49] text-cerulean dark:text-[#38BDF8] flex items-center justify-center transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                    >
                      {isAddingThis ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {matchedGuide && (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0E1627] border border-border-hairline dark:border-[#1F2D47] flex-wrap">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-yale-blue dark:text-slate-100">
                  Hoặc áp dụng trọn lịch trình mẫu Cẩm nang {matchedGuide.province}
                </p>
                <p className="text-[11px] text-text-muted dark:text-slate-400">
                  Tự điền khung giờ hợp lý và tọa độ bản đồ cho{" "}
                  {applicableDaysCount > 1 ? `cả ${applicableDaysCount} ngày` : currentDayInfo.dayLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSelectSubTab("template")}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-cerulean dark:text-[#38BDF8] bg-white dark:bg-[#182338] border border-border-hairline dark:border-[#283858] hover:border-cerulean dark:hover:border-[#38BDF8]/50 transition-colors cursor-pointer shrink-0"
              >
                <span>Xem &amp; Áp dụng mẫu</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: APPLY CURATED GUIDE TEMPLATE */}
      {subTab === "template" && matchedGuide && (
        <div className="space-y-3.5">
          {/* Quick Apply Action Header */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1627] border border-border-hairline dark:border-[#1F2D47] flex-wrap">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-yale-blue dark:text-white">
                {matchedGuide.destination} · {matchedGuide.durationText}
              </p>
              <p className="text-[11px] text-text-muted dark:text-slate-400 mt-0.5">
                Chỉ bổ sung điểm chưa có, giữ nguyên các địa điểm bạn đã thêm trước đó.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={applyingTemplateScope !== null || !activeGuideDay}
                onClick={() => onApplyTemplate("single-day")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#182338] text-yale-blue dark:text-slate-100 border border-border-hairline dark:border-[#283858] hover:border-cerulean dark:hover:border-[#38BDF8] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {applyingTemplateScope === "single-day" && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                <span>Áp dụng vào {currentDayInfo.dayLabel}</span>
              </button>

              {applicableDaysCount > 1 && (
                <button
                  type="button"
                  disabled={applyingTemplateScope !== null}
                  onClick={() => onApplyTemplate("all-days")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-cerulean hover:bg-baltic-blue dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] text-white dark:text-[#082F49] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {applyingTemplateScope === "all-days" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Áp dụng cả {applicableDaysCount} ngày</span>
                </button>
              )}
            </div>
          </div>

          {/* Concise Sample Days Preview */}
          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {matchedGuide.sections.sampleDays.map((dayPlan, idx) => {
              const isSelectedSlot = idx === activeGuideDayIndex;
              return (
                <div
                  key={dayPlan.day}
                  className={`p-3 rounded-xl border transition-colors ${
                    isSelectedSlot
                      ? "bg-sky-50/50 dark:bg-[#152238] border-cerulean/40 dark:border-[#38BDF8]/40"
                      : "bg-white dark:bg-[#141C2E] border-border-hairline dark:border-[#22304A]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-yale-blue dark:text-white">
                      Ngày {dayPlan.day}: {dayPlan.title}
                    </span>
                    <span className="text-[11px] font-medium text-cerulean dark:text-[#38BDF8] shrink-0">
                      {dayPlan.places.length} điểm
                    </span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-text-muted dark:text-slate-300">
                    {dayPlan.places.map((place, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-1.5 leading-snug">
                        <span className="text-cerulean dark:text-[#38BDF8] font-semibold shrink-0">
                          {pIdx + 1}.
                        </span>
                        <span className="line-clamp-1">{place}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface TripItineraryQuickStripProps {
  currentDayLabel: string;
  availableSpots: readonly SuggestedSpotOption[];
  addingSpotName: string | null;
  onQuickAddSpot: (spot: ItinerarySpot) => Promise<void>;
}

export function TripItineraryQuickStrip({
  currentDayLabel,
  availableSpots,
  addingSpotName,
  onQuickAddSpot,
}: TripItineraryQuickStripProps) {
  const quickPickList = availableSpots.filter((s) => !s.isAlreadyAdded).slice(0, 3);

  if (quickPickList.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50/90 dark:bg-[#0E1627] border border-border-hairline dark:border-[#1F2D47] flex-wrap">
      <span className="text-[11px] font-medium text-text-muted dark:text-slate-400 mr-0.5">
        Thêm nhanh vào {currentDayLabel}:
      </span>
      {quickPickList.map(({ spot }) => {
        const isAdding = addingSpotName === spot.name;
        return (
          <button
            key={spot.name}
            type="button"
            disabled={addingSpotName !== null}
            onClick={() => onQuickAddSpot(spot)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-[#151F33] text-yale-blue dark:text-slate-200 border border-border-hairline dark:border-[#24314A] hover:border-cerulean dark:hover:border-[#38BDF8] hover:text-cerulean dark:hover:text-[#38BDF8] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isAdding ? (
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="w-3 h-3 text-cerulean dark:text-[#38BDF8]" aria-hidden="true" />
            )}
            <span className="truncate max-w-[160px]">{spot.name}</span>
          </button>
        );
      })}
    </div>
  );
}
