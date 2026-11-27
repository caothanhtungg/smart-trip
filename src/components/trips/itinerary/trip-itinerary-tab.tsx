"use client";

import * as React from "react";
import {
  AlertCircle,
  Loader2,
  Lock,
  Plus,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { useTripSession } from "@/components/trips/detail/trip-session-context";
import { ItineraryItem, CreateItineraryItemFormData } from "@/types/trip";
import { generateTripDays } from "@/lib/itinerary/date";
import { canAddItineraryItem } from "@/lib/itinerary/validation";
import {
  ItinerarySpot,
  resolveStrictDestinationKey,
} from "@/lib/geo/destination-spots";
import {
  buildGuideTemplatePayloads,
  buildSingleSpotPayload,
  findMatchingGuideForTrip,
  getSuggestedSpotsForDay,
  hasExplicitDestinationMatch,
} from "@/lib/itinerary/suggestions";

const STRICT_KEY_LABELS: Record<string, string> = {
  "ha-noi": "Hà Nội",
  "ho-chi-minh": "TP. Hồ Chí Minh",
  "vung-tau": "Vũng Tàu",
  "can-tho": "Cần Thơ",
};
import { useToast } from "@/components/ui/toast";
import { extractOptimizeErrorMessage } from "@/components/itinerary/RouteOptimizationBar";
import { useTravelMode } from "@/lib/geo/use-travel-mode";
import { formatTravelTime } from "@/lib/geo/roadside-format";
import { TripDaySwitcher } from "./trip-day-switcher";
import { TripItineraryTimeline } from "./trip-itinerary-timeline";
import { TripItinerarySummaryCard } from "./trip-itinerary-summary-card";
import { TripItineraryFormModal } from "./trip-itinerary-form-modal";
import { TripDeleteItineraryModal } from "./trip-delete-itinerary-modal";
import {
  SuggestionsSubTab,
  TripItineraryQuickStrip,
  TripItinerarySuggestionsView,
} from "./trip-itinerary-suggestions-panel";

export function TripItineraryTab() {
  const {
    sessionTrip,
    sessionItinerary,
    sessionExpenses,
    currentMemberId,
    isItineraryLoading,
    itineraryError,
    refetchItinerary,
    handleAddItineraryItem,
    handleBatchAddItineraryItems,
    handleUpdateItineraryItem,
    handleDeleteItineraryItem,
    handleOpenAddExpenseForItinerary,
  } = useTripSession();
  const { toast } = useToast();
  const [travelMode] = useTravelMode();

  // Generate list of days based on trip start and end date
  const tripDays = React.useMemo(() => {
    const days = generateTripDays(sessionTrip.startDate, sessionTrip.endDate);
    if (days.length > 0) return days;
    return [
      {
        dayIndex: 1,
        dateString: sessionTrip.startDate,
        dayLabel: "Ngày 1",
        shortDateText: sessionTrip.startDate,
        dayOfWeekShort: "T6",
        dayOfWeekFull: "Thứ Sáu",
        fullFormattedText: `Ngày 1 · ${sessionTrip.startDate}`,
      },
    ];
  }, [sessionTrip.startDate, sessionTrip.endDate]);

  // Selected Date State
  const [selectedDate, setSelectedDate] = React.useState<string>(() => {
    return tripDays[0]?.dateString || sessionTrip.startDate;
  });

  // Left Pane Mode ("timeline" | "suggestions")
  const [leftPaneMode, setLeftPaneMode] = React.useState<"timeline" | "suggestions">("timeline");
  const [suggestionsInitialTab, setSuggestionsInitialTab] = React.useState<SuggestionsSubTab>("spots");
  const [addingSpotName, setAddingSpotName] = React.useState<string | null>(null);
  const [applyingTemplateScope, setApplyingTemplateScope] = React.useState<
    "single-day" | "all-days" | null
  >(null);
  const [isOptimizing, setIsOptimizing] = React.useState(false);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = React.useState<boolean>(false);
  const [addModalDate, setAddModalDate] = React.useState<string>(selectedDate);
  const [editingItem, setEditingItem] = React.useState<ItineraryItem | null>(null);
  const [deletingItem, setDeletingItem] = React.useState<ItineraryItem | null>(null);

  // Auto-open modal if URL has ?add=1 or ?add=true
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("add") === "1" || params.get("add") === "true") {
        queueMicrotask(() => {
          setIsAddModalOpen(true);
        });
      }
    }
  }, []);

  const currentMember = sessionTrip.members.find((m) => m.id === currentMemberId);
  const isHost = currentMember?.role === "HOST" || !!currentMember?.isHost;
  const isTripActive = sessionTrip.status === "ACTIVE";
  const canAdd = canAddItineraryItem(sessionTrip.status, currentMember?.status || "ACTIVE");

  const currentDayInfo = React.useMemo(
    () => tripDays.find((d) => d.dateString === selectedDate) || tripDays[0],
    [tripDays, selectedDate]
  );

  const dayItems = React.useMemo(
    () => sessionItinerary.filter((item) => item.dayDate === selectedDate),
    [sessionItinerary, selectedDate]
  );

  const timeSpanLabel = React.useMemo(() => {
    if (dayItems.length === 0) return "Chưa có lịch trình";
    const startTimes = dayItems
      .map((it) => it.startTime)
      .filter((t): t is string => Boolean(t))
      .sort();
    const endTimes = dayItems
      .map((it) => it.endTime || it.startTime)
      .filter((t): t is string => Boolean(t))
      .sort();
    const spanText =
      startTimes.length > 0 ? ` · ${startTimes[0]}–${endTimes[endTimes.length - 1]}` : "";
    return `${dayItems.length} điểm${spanText}`;
  }, [dayItems]);

  const matchedGuide = React.useMemo(
    () => findMatchingGuideForTrip(sessionTrip.destination, sessionTrip.name),
    [sessionTrip.destination, sessionTrip.name]
  );

  const spotOptions = React.useMemo(
    () => getSuggestedSpotsForDay(sessionTrip.destination, sessionTrip.name, dayItems),
    [sessionTrip.destination, sessionTrip.name, dayItems]
  );

  const hasSuggestions = spotOptions.length > 0 || matchedGuide !== null;

  const destinationLabel = React.useMemo(() => {
    if (matchedGuide?.province) return matchedGuide.province;
    if (hasExplicitDestinationMatch(sessionTrip.destination, sessionTrip.name)) {
      const trimmedDest = sessionTrip.destination?.trim();
      if (trimmedDest && !/^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(trimmedDest)) {
        return trimmedDest;
      }
      const strictKey = resolveStrictDestinationKey(sessionTrip.destination, sessionTrip.name);
      if (strictKey && STRICT_KEY_LABELS[strictKey]) {
        return STRICT_KEY_LABELS[strictKey];
      }
      return sessionTrip.destination || sessionTrip.name;
    }
    return "nổi bật";
  }, [matchedGuide, sessionTrip.destination, sessionTrip.name]);

  // Handlers
  const handleOpenAdd = (dayDate: string) => {
    setAddModalDate(dayDate);
    setEditingItem(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (item: ItineraryItem) => {
    setEditingItem(item);
    setAddModalDate(item.dayDate);
    setIsAddModalOpen(true);
  };

  const handleOpenDelete = (item: ItineraryItem) => {
    setDeletingItem(item);
  };

  const handleSaveModal = async (formData: CreateItineraryItemFormData) => {
    if (editingItem) {
      return await handleUpdateItineraryItem(editingItem.id, formData);
    }
    return await handleAddItineraryItem(formData);
  };

  const handleOpenSuggestions = (tab: SuggestionsSubTab = "spots") => {
    setSuggestionsInitialTab(tab);
    setLeftPaneMode("suggestions");
  };

  const handleQuickAddSpot = async (spot: ItinerarySpot) => {
    if (!canAdd || addingSpotName !== null || applyingTemplateScope !== null) return;
    setAddingSpotName(spot.name);
    try {
      const payload = buildSingleSpotPayload(spot, selectedDate, dayItems);
      const res = await handleAddItineraryItem(payload);
      if (!res.success && res.message) {
        toast(res.message, "error");
      }
    } finally {
      setAddingSpotName(null);
    }
  };

  const handleApplyTemplate = async (scope: "single-day" | "all-days") => {
    if (!matchedGuide || !canAdd || applyingTemplateScope !== null) return;
    setApplyingTemplateScope(scope);
    try {
      const payloads = buildGuideTemplatePayloads(
        matchedGuide,
        tripDays,
        sessionItinerary,
        scope === "single-day"
          ? {
              mode: "single-day",
              dayIndex: Math.max(0, currentDayInfo.dayIndex - 1),
              targetDate: selectedDate,
            }
          : { mode: "all-days" }
      );

      if (payloads.length === 0) {
        toast("Các điểm trong mẫu gợi ý đã có sẵn trong ngày này rồi.", "info");
        setLeftPaneMode("timeline");
        return;
      }

      const appliedCountText =
        scope === "single-day"
          ? `Đã bổ sung ${payloads.length} điểm gợi ý vào ${currentDayInfo.dayLabel}!`
          : `Đã áp dụng ${payloads.length} điểm từ lịch trình mẫu ${matchedGuide.province}!`;

      const res = await handleBatchAddItineraryItems(payloads, appliedCountText);
      if (!res.success) {
        toast(res.message || "Không thể áp dụng mẫu lịch trình.", "error");
        return;
      }
      setLeftPaneMode("timeline");
    } finally {
      setApplyingTemplateScope(null);
    }
  };

  const optimizeAbortRef = React.useRef<AbortController | null>(null);
  const currentTripIdRef = React.useRef(sessionTrip.id);
  React.useEffect(() => {
    currentTripIdRef.current = sessionTrip.id;
  }, [sessionTrip.id]);

  React.useEffect(() => {
    return () => {
      optimizeAbortRef.current?.abort();
    };
  }, []);

  const handleOptimizeRoute = async () => {
    if (dayItems.length <= 1 || !isTripActive || isOptimizing) return;
    const requestTripId = sessionTrip.id;
    optimizeAbortRef.current?.abort();
    const controller = new AbortController();
    optimizeAbortRef.current = controller;
    setIsOptimizing(true);
    try {
      const res = await fetch(`/api/trips/${requestTripId}/itinerary/optimize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ dayDate: selectedDate, mode: travelMode }),
      });

      const rawText = await res.text();
      let json: unknown = null;
      if (rawText) {
        try {
          json = JSON.parse(rawText);
        } catch {
          json = null;
        }
      }

      if (!res.ok) {
        throw new Error(
          json
            ? extractOptimizeErrorMessage(json)
            : `Lỗi máy chủ (${res.status}) khi tối ưu lộ trình`
        );
      }

      const rawDist = res.headers.get("X-Route-Distance-Km");
      const rawMinutes = res.headers.get("X-Route-Duration-Minutes");
      const routeSource = res.headers.get("X-Route-Source");
      const distKm = rawDist !== null ? Number(rawDist) : NaN;
      const minutes = rawMinutes !== null ? Number(rawMinutes) : NaN;

      if (controller.signal.aborted || currentTripIdRef.current !== requestTripId) {
        return;
      }
      await refetchItinerary();
      if (controller.signal.aborted || currentTripIdRef.current !== requestTripId) {
        return;
      }

      if (Number.isFinite(distKm) && distKm > 0) {
        const durationPart =
          Number.isFinite(minutes) && minutes > 0
            ? ` • ${formatTravelTime(Math.round(minutes))}`
            : "";
        const sourcePart =
          routeSource === "osrm" ? " · đường bộ" : " · ước tính";
        toast(
          `Đã tối ưu thứ tự ${dayItems.length} điểm dừng (${distKm.toFixed(1)} km${durationPart}${sourcePart})!`,
          "success"
        );
      } else {
        toast(
          `Đã tối ưu thứ tự ${dayItems.length} điểm dừng theo tuyến đường ngắn nhất!`,
          "success"
        );
      }
    } catch (err: unknown) {
      if (controller.signal.aborted || (err instanceof Error && err.name === "AbortError")) {
        return;
      }
      const msg =
        err instanceof Error ? err.message : "Lỗi khi tối ưu lộ trình, vui lòng thử lại sau";
      toast(msg, "error");
    } finally {
      if (!controller.signal.aborted) {
        setIsOptimizing(false);
      }
    }
  };

  return (
    <div className="w-full min-w-0">
      {isItineraryLoading ? (
        <div
          role="status"
          aria-label="Đang tải lịch trình..."
          className="w-full animate-pulse rounded-2xl sm:rounded-3xl border border-border-hairline dark:border-[#1E2A42] bg-white dark:bg-[#111827] overflow-hidden"
        >
          <div className="h-14 bg-slate-100 dark:bg-[#141C2E] border-b border-border-hairline dark:border-[#1E2A42]" />
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 space-y-4">
              <div className="h-6 bg-hover-row rounded-lg w-48" />
              <div className="h-24 bg-hover-row rounded-xl" />
              <div className="h-24 bg-hover-row rounded-xl" />
            </div>
            <div className="lg:col-span-5 h-80 bg-hover-row" />
          </div>
        </div>
      ) : itineraryError ? (
        <div
          role="alert"
          className="w-full max-w-2xl mx-auto my-8 p-6 sm:p-8 bg-white dark:bg-[#141C2E] rounded-3xl border border-functional-negative/20 shadow-sm text-center space-y-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-functional-negative/10 text-functional-negative flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-yale-blue dark:text-white">
              Không thể tải lịch trình
            </h3>
            <p className="text-xs sm:text-sm text-text-muted dark:text-slate-400 max-w-md mx-auto">
              {itineraryError}
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => refetchItinerary()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cerulean hover:bg-baltic-blue text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>Thử lại</span>
            </button>
          </div>
        </div>
      ) : (
        /* Unified Single Workspace Container (Kiểu B) */
        <section
          aria-label="Không gian lập lịch trình chuyến đi"
          className="w-full rounded-2xl sm:rounded-3xl border border-border-hairline dark:border-[#1E2A42] bg-white dark:bg-[#111827] shadow-[0_8px_30px_rgba(24,78,119,0.06)] dark:shadow-none overflow-x-clip"
        >
          {/* Shared Workspace Toolbar */}
          <div className="px-4 sm:px-5 py-3 border-b border-border-hairline dark:border-[#1E2A42] bg-slate-50/80 dark:bg-[#141C2E] flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
            <div className="min-w-0 w-full flex-1">
              <TripDaySwitcher
                tripDays={tripDays}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                items={sessionItinerary}
                variant="segmented"
              />
            </div>

            {canAdd && (
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {hasSuggestions && (
                  <button
                    type="button"
                    onClick={() =>
                      leftPaneMode === "suggestions"
                        ? setLeftPaneMode("timeline")
                        : handleOpenSuggestions(spotOptions.length > 0 ? "spots" : "template")
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      leftPaneMode === "suggestions"
                        ? "bg-cerulean/12 dark:bg-[#38BDF8]/15 border-cerulean/40 dark:border-[#38BDF8]/45 text-cerulean dark:text-[#38BDF8]"
                        : "bg-white dark:bg-[#182338] border-border-hairline dark:border-[#283858] text-yale-blue dark:text-slate-200 hover:border-cerulean/50 dark:hover:border-[#38BDF8]/50"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Gợi ý &amp; Mẫu</span>
                  </button>
                )}

                {dayItems.length >= 2 && (
                  <button
                    type="button"
                    disabled={isOptimizing}
                    onClick={handleOptimizeRoute}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-[#182338] border border-border-hairline dark:border-[#283858] text-yale-blue dark:text-slate-200 hover:border-cerulean/50 dark:hover:border-[#38BDF8]/50 transition-colors disabled:opacity-50 cursor-pointer"
                    title="Sắp xếp lại thứ tự điểm dừng theo khoảng cách ngắn nhất"
                  >
                    {isOptimizing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-cerulean dark:text-[#38BDF8]" aria-hidden="true" />
                    )}
                    <span>{isOptimizing ? "Đang tối ưu..." : "Tối ưu thứ tự"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenAdd(selectedDate)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cerulean hover:bg-baltic-blue dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] text-white dark:text-[#082F49] text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Thêm điểm</span>
                </button>
              </div>
            )}
          </div>

          {/* Seamless Two-Pane Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Pane: Day Timeline / Inline Suggestions */}
            <div
              id={`day-panel-${currentDayInfo.dayIndex}`}
              role="tabpanel"
              aria-labelledby={`day-tab-${currentDayInfo.dayIndex}`}
              className="lg:col-span-7 p-4 sm:p-6 flex flex-col justify-between gap-4 min-w-0"
            >
              <div className="space-y-4 flex-1 flex flex-col">
                {!isTripActive && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-medium">
                    <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {sessionTrip.status === "SETTLING"
                        ? "Chuyến đi đang trong giai đoạn Quyết toán công nợ. Lịch trình chỉ ở chế độ xem."
                        : "Chuyến đi đã hoàn thành. Lịch trình chỉ ở chế độ xem."}
                    </span>
                  </div>
                )}

                {/* Concise Day Heading inside Left Pane */}
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <h2 className="font-bold text-base sm:text-lg text-yale-blue dark:text-white tracking-tight">
                    {currentDayInfo.dayLabel} · {currentDayInfo.dayOfWeekFull},{" "}
                    {currentDayInfo.shortDateText}
                  </h2>
                  <span className="text-xs font-medium text-text-muted dark:text-slate-400 tabular-nums">
                    {timeSpanLabel}
                  </span>
                </div>

                {leftPaneMode === "suggestions" && canAdd ? (
                  <TripItinerarySuggestionsView
                    destinationLabel={destinationLabel}
                    currentDayInfo={currentDayInfo}
                    tripDays={tripDays}
                    spotOptions={spotOptions}
                    matchedGuide={matchedGuide}
                    activeTab={suggestionsInitialTab}
                    onTabChange={setSuggestionsInitialTab}
                    addingSpotName={addingSpotName}
                    applyingTemplateScope={applyingTemplateScope}
                    onQuickAddSpot={handleQuickAddSpot}
                    onApplyTemplate={handleApplyTemplate}
                    onClose={() => setLeftPaneMode("timeline")}
                  />
                ) : (
                  <TripItineraryTimeline
                    trip={sessionTrip}
                    tripDays={tripDays}
                    selectedDate={selectedDate}
                    items={sessionItinerary}
                    expenses={sessionExpenses}
                    currentMember={currentMember}
                    isHost={isHost}
                    hasSuggestions={hasSuggestions}
                    onOpenAddModal={handleOpenAdd}
                    onEditItem={handleOpenEdit}
                    onDeleteItem={handleOpenDelete}
                    onAddExpenseForItem={handleOpenAddExpenseForItinerary}
                  />
                )}
              </div>

              {/* Subtle Bottom Quick-Suggestion Footer inside Left Pane */}
              {canAdd && leftPaneMode === "timeline" && hasSuggestions && (
                <TripItineraryQuickStrip
                  currentDayLabel={currentDayInfo.dayLabel}
                  availableSpots={spotOptions}
                  addingSpotName={addingSpotName}
                  onQuickAddSpot={handleQuickAddSpot}
                />
              )}
            </div>

            {/* Right Pane: Sticky Interactive Route Map & 3-Stat Footer (capped height so long lists don't stretch the map) */}
            <div className="lg:col-span-5 min-w-0 border-t lg:border-t-0 lg:border-l border-border-hairline dark:border-[#1E2A42] bg-slate-50/50 dark:bg-[#0E1526]">
              <div className="lg:sticky lg:top-6">
                <TripItinerarySummaryCard
                  trip={sessionTrip}
                  tripDays={tripDays}
                  selectedDate={selectedDate}
                  items={sessionItinerary}
                  expenses={sessionExpenses}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Add / Edit Stop Modal */}
      <TripItineraryFormModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
        }}
        trip={sessionTrip}
        tripDays={tripDays}
        initialItem={editingItem}
        defaultDate={addModalDate}
        existingItems={sessionItinerary}
        onSave={handleSaveModal}
      />

      {/* Delete Confirmation Modal */}
      <TripDeleteItineraryModal
        isOpen={!!deletingItem}
        onClose={() => setDeletingItem(null)}
        item={deletingItem}
        onConfirmDelete={handleDeleteItineraryItem}
      />
    </div>
  );
}
