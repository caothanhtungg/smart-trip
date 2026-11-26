"use client";

import * as React from "react";
import {
  X,
  Wallet,
  Save,
  Archive,
  Info,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { TripDetailData } from "@/types/trip";
import { calculateDurationText } from "@/lib/trip-form-validation";
import { formatMoneyInputValue, parseMoneyInput } from "@/lib/money/parse";
import { useToast } from "@/components/ui/toast";
import { DestinationMapPicker } from "@/components/trips/destination-map-picker";
import { TripDatePicker } from "@/components/trips/trip-date-picker";
import { BudgetPresetChips } from "@/components/trips/budget-preset-chips";

interface TripEditInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: TripDetailData;
  onSave: (updates: {
    name: string;
    destination: string;
    startDate: string;
    endDate: string;
    budgetAmount: number;
  }) =>
    | Promise<{ success: boolean; message?: string } | void>
    | { success: boolean; message?: string }
    | void;
  onArchive?: () => void | Promise<void>;
}

export function TripEditInfoModal({
  isOpen,
  onClose,
  trip,
  onSave,
  onArchive,
}: TripEditInfoModalProps) {
  const { toast } = useToast();

  const [name, setName] = React.useState(trip.name);
  const [destination, setDestination] = React.useState(trip.destination || "");
  const [startDate, setStartDate] = React.useState(trip.startDate || "");
  const [endDate, setEndDate] = React.useState(trip.endDate || "");
  const [rawBudget, setRawBudget] = React.useState(() =>
    trip.budgetAmount ? formatMoneyInputValue(trip.budgetAmount) : ""
  );

  const [errors, setErrors] = React.useState<{
    name?: string;
    date?: string;
    budget?: string;
  }>({});

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [confirmArchiveOpen, setConfirmArchiveOpen] = React.useState(false);
  const [isArchiving, setIsArchiving] = React.useState(false);
  const budgetInputRef = React.useRef<HTMLInputElement>(null);

  // Sync latest trip values whenever modal transitions to open so canceled edits never linger
  const [prevIsOpen, setPrevIsOpen] = React.useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setName(trip.name);
      setDestination(trip.destination || "");
      setStartDate(trip.startDate || "");
      setEndDate(trip.endDate || "");
      setRawBudget(trip.budgetAmount ? formatMoneyInputValue(trip.budgetAmount) : "");
      setErrors({});
      setConfirmArchiveOpen(false);
    }
  }

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmitting) onClose();
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, isSubmitting]);

  const durationText = React.useMemo(
    () => calculateDurationText(startDate, endDate),
    [startDate, endDate]
  );

  const parsedBudgetAmount = React.useMemo(
    () => parseMoneyInput(rawBudget),
    [rawBudget]
  );

  // Warn host if narrowing trip dates leaves existing itinerary items outside the range
  const outOfRangeItineraryCount = React.useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) return 0;
    return (trip.itineraryItems ?? []).filter(
      (item) => item.dayDate < startDate || item.dayDate > endDate
    ).length;
  }, [trip.itineraryItems, startDate, endDate]);

  if (!isOpen) return null;

  const isCompletedArchiveOnly = trip.status === "COMPLETED";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const newErrors: { name?: string; date?: string; budget?: string } = {};

    const trimmedName = name.trim();
    if (!trimmedName) {
      newErrors.name = "Vui lòng nhập tên chuyến đi";
    } else if (trimmedName.length < 2) {
      newErrors.name = "Tên chuyến đi phải có ít nhất 2 ký tự";
    }

    if (!startDate || !endDate) {
      newErrors.date = "Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc";
    } else if (endDate < startDate) {
      newErrors.date = "Ngày kết thúc không được trước ngày bắt đầu";
    }

    const budget = parsedBudgetAmount || 0;
    if (budget < 0 || budget > 2000000000) {
      newErrors.budget = "Ngân sách không hợp lệ (tối đa 2.000.000.000 ₫)";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onSave({
        name: trimmedName,
        destination: destination.trim(),
        startDate,
        endDate,
        budgetAmount: budget,
      });

      if (result && !result.success) {
        toast(
          result.message || "Không thể cập nhật thông tin chuyến đi. Vui lòng thử lại.",
          "error"
        );
        setIsSubmitting(false);
        return;
      }

      toast("Đã cập nhật thông tin chuyến đi thành công!", "success");
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Đã có lỗi xảy ra khi cập nhật chuyến đi.";
      toast(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-yale-blue/45 dark:bg-black/70 backdrop-blur-[4px] animate-in fade-in duration-200 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-trip-title"
    >
      <div className="relative w-full max-w-[560px] max-h-[90dvh] bg-white dark:bg-[#141C2E] rounded-[20px] sm:rounded-[24px] border border-border-hairline dark:border-[#1E2A42] shadow-[0_20px_48px_rgba(24,78,119,0.25)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Sticky Top Header */}
        <div className="shrink-0 flex items-start justify-between px-5 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-border-hairline dark:border-[#1E2A42]">
          <div>
            <h3 id="edit-trip-title" className="text-lg sm:text-xl font-bold text-yale-blue dark:text-white">
              {isCompletedArchiveOnly
                ? "Lưu trữ chuyến đi"
                : "Chỉnh sửa thông tin chuyến đi"}
            </h3>
            <p className="text-xs text-text-muted dark:text-slate-400 mt-0.5">
              {isCompletedArchiveOnly
                ? "Chuyến đi đã hoàn tất và chốt sổ. Bạn có thể lưu trữ để khóa chỉnh sửa vĩnh viễn."
                : "Cập nhật tên, điểm đến, thời gian hoặc ngân sách dự kiến"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white hover:bg-hover-row dark:hover:bg-[#1E293B] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form or Archive-only Panel */}
        {isCompletedArchiveOnly ? (
          <div className="flex flex-col gap-4 p-5 sm:p-6 overflow-y-auto">
            <div className="p-4 bg-functional-warning-bg/70 dark:bg-amber-950/30 rounded-xl border border-functional-warning/30 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-functional-warning shrink-0 mt-0.5" />
              <p className="text-xs text-yale-blue dark:text-amber-200 leading-relaxed">
                Lưu trữ chuyến đi sẽ chuyển trạng thái sang <strong>Lưu trữ</strong>. Sau khi lưu trữ, mọi dữ liệu lịch trình và chi tiêu sẽ ở chế độ chỉ đọc.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border-hairline dark:border-[#1E2A42]">
              <button
                type="button"
                onClick={onClose}
                disabled={isArchiving}
                className="h-11 px-5 rounded-xl text-text-muted dark:text-slate-300 font-semibold text-sm hover:bg-hover-row dark:hover:bg-[#1E293B] transition-colors cursor-pointer disabled:opacity-50"
              >
                Đóng
              </button>
              {onArchive && (
                <button
                  type="button"
                  disabled={isArchiving}
                  onClick={async () => {
                    if (!onArchive || isArchiving) return;
                    setIsArchiving(true);
                    try {
                      await onArchive();
                      onClose();
                    } finally {
                      setIsArchiving(false);
                    }
                  }}
                  className="h-11 px-6 rounded-xl bg-functional-warning text-white font-semibold text-sm hover:bg-functional-warning/90 shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isArchiving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang lưu trữ...</span>
                    </>
                  ) : (
                    <>
                      <Archive className="w-4 h-4" />
                      <span>Xác nhận lưu trữ</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 flex flex-col gap-4">
            {/* Trip Name */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-trip-name" className="text-xs font-semibold text-yale-blue dark:text-slate-200">
                Tên chuyến đi <span className="text-functional-negative">*</span>
              </label>
              <input
                id="edit-trip-name"
                type="text"
                maxLength={150}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                }}
                placeholder="VD: Khám phá Thừa Thiên Huế 4N3Đ"
                className={`w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1E293B] text-yale-blue dark:text-slate-100 font-medium text-sm border shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-ocean-mist ${
                  errors.name
                    ? "border-functional-negative"
                    : "border-border-hairline dark:border-[#2E3C54]"
                }`}
              />
              {errors.name && (
                <span className="text-xs text-functional-negative font-medium" role="alert">
                  {errors.name}
                </span>
              )}
            </div>

            {/* Destination with Suggestions & Interactive Map */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-trip-destination" className="text-xs font-semibold text-yale-blue dark:text-slate-200">
                Điểm đến{" "}
                <span className="font-normal text-text-muted dark:text-slate-400">
                  (tùy chọn · gợi ý &amp; chọn bản đồ)
                </span>
              </label>
              <DestinationMapPicker
                inputId="edit-trip-destination"
                value={destination}
                onChange={setDestination}
              />
            </div>

            {/* Dates using Vietnamese TripDatePicker + Live Duration + Shrink Guard */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-semibold text-yale-blue dark:text-slate-200">
                  Ngày đi – Ngày về <span className="text-functional-negative">*</span>
                </span>
                {durationText ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-lime-cream/80 dark:bg-emerald-950/60 border border-emerald/40 dark:border-emerald-500/30 text-yale-blue dark:text-emerald-300 font-bold text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald shrink-0" />
                    <span>{durationText}</span>
                  </span>
                ) : startDate && endDate && endDate < startDate ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-functional-warning-bg dark:bg-amber-950/50 border border-functional-warning/30 text-functional-warning dark:text-amber-300 font-semibold text-[11px]">
                    Khoảng ngày chưa hợp lệ
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TripDatePicker
                  id="edit-trip-start-date"
                  value={startDate}
                  onChange={(iso) => {
                    setStartDate(iso);
                    if (errors.date) setErrors((p) => ({ ...p, date: undefined }));
                  }}
                  placeholder="Ngày bắt đầu"
                  align="left"
                />
                <TripDatePicker
                  id="edit-trip-end-date"
                  value={endDate}
                  minDate={startDate || undefined}
                  onChange={(iso) => {
                    setEndDate(iso);
                    if (errors.date) setErrors((p) => ({ ...p, date: undefined }));
                  }}
                  placeholder="Ngày kết thúc"
                  align="right"
                />
              </div>

              {errors.date && (
                <span className="text-xs text-functional-negative font-medium" role="alert">
                  {errors.date}
                </span>
              )}

              {outOfRangeItineraryCount > 0 && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Lưu ý: Hiện có <strong>{outOfRangeItineraryCount}</strong> điểm lịch trình nằm ngoài khoảng ngày mới.
                  </span>
                </div>
              )}
            </div>

            {/* Budget + Quick Preset Chips */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-trip-budget" className="text-xs font-semibold text-yale-blue dark:text-slate-200">
                Ngân sách dự kiến (₫)
              </label>
              <div className="relative">
                <Wallet className="w-4 h-4 text-text-muted dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={budgetInputRef}
                  id="edit-trip-budget"
                  type="text"
                  value={rawBudget}
                  onChange={(e) => {
                    const parsed = parseMoneyInput(e.target.value);
                    setRawBudget(parsed !== null ? formatMoneyInputValue(parsed) : "");
                    if (errors.budget) setErrors((p) => ({ ...p, budget: undefined }));
                  }}
                  placeholder="Nhập số tiền ngân sách (VD: 10.000.000)"
                  className={`w-full h-11 pl-10 pr-10 rounded-xl bg-white dark:bg-[#1E293B] text-yale-blue dark:text-slate-100 font-semibold text-sm tabular-nums border shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-ocean-mist ${
                    errors.budget
                      ? "border-functional-negative"
                      : "border-border-hairline dark:border-[#2E3C54]"
                  }`}
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-text-muted dark:text-slate-400 pointer-events-none select-none">
                  ₫
                </span>
              </div>
              {errors.budget && (
                <span className="text-xs text-functional-negative font-medium" role="alert">
                  {errors.budget}
                </span>
              )}
              <BudgetPresetChips
                currentAmount={parsedBudgetAmount}
                onSelectAmount={(amount) => {
                  setRawBudget(formatMoneyInputValue(amount));
                  if (errors.budget) setErrors((p) => ({ ...p, budget: undefined }));
                }}
                onSelectCustom={() => budgetInputRef.current?.focus()}
              />
            </div>

            {/* Archive option (UC24, R15) */}
            {onArchive && trip.status !== "ARCHIVED" && (
              <div className="mt-1 pt-3 border-t border-border-hairline dark:border-[#1E2A42]">
                {!confirmArchiveOpen ? (
                  <button
                    type="button"
                    onClick={() => setConfirmArchiveOpen(true)}
                    className="text-xs text-text-muted dark:text-slate-400 hover:text-functional-warning flex items-center gap-1.5 cursor-pointer font-medium"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Lưu trữ chuyến đi này</span>
                  </button>
                ) : (
                  <div className="p-3 bg-functional-warning-bg/70 dark:bg-amber-950/30 rounded-xl border border-functional-warning/30 flex flex-col gap-2">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-functional-warning shrink-0 mt-0.5" />
                      <p className="text-xs text-yale-blue dark:text-amber-200 leading-relaxed">
                        Lưu trữ chuyến đi sẽ chuyển trạng thái sang <strong>Lưu trữ</strong>. Mọi thao tác thêm/sửa chi tiêu sẽ bị đóng băng. Bạn có chắc chắn?
                      </p>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isArchiving}
                        onClick={() => setConfirmArchiveOpen(false)}
                        className="px-3 py-1 rounded-lg text-xs font-semibold text-text-muted dark:text-slate-300 hover:bg-hover-row dark:hover:bg-[#1E293B] cursor-pointer disabled:opacity-50"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        disabled={isArchiving}
                        onClick={async () => {
                          if (!onArchive || isArchiving) return;
                          setIsArchiving(true);
                          try {
                            await onArchive();
                            onClose();
                          } finally {
                            setIsArchiving(false);
                          }
                        }}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-functional-warning text-white hover:bg-functional-warning/90 cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1"
                      >
                        {isArchiving ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Đang lưu trữ...</span>
                          </>
                        ) : (
                          <span>Xác nhận lưu trữ</span>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            </div>

            {/* Pinned Bottom Action Footer (never clips off short mobile viewports) */}
            <div className="shrink-0 flex items-center justify-end gap-3 px-5 sm:px-6 py-3.5 border-t border-border-hairline dark:border-[#1E2A42] bg-white dark:bg-[#141C2E]">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="h-11 px-5 rounded-xl text-text-muted dark:text-slate-300 font-semibold text-sm hover:bg-hover-row dark:hover:bg-[#1E293B] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-11 px-6 rounded-xl bg-cerulean text-white font-semibold text-sm hover:bg-baltic-blue shadow-sm transition-all flex items-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-ocean-mist disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu thay đổi</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
