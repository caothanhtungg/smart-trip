"use client";

import * as React from "react";
import {
  X,
  MapPin,
  Clock,
  FileText,
  AlertTriangle,
  Sparkles,
  Info,
  Loader2,
  Calendar,
  ChevronDown,
  Map,
  MousePointer2,
  Check,
} from "lucide-react";
import {
  ItineraryItem,
  CreateItineraryItemFormData,
  TripDetailData,
  ItineraryValidationErrors,
} from "@/types/trip";
import {
  TripDayInfo,
  calculateDurationMinutes,
  formatDurationHuman,
} from "@/lib/itinerary/date";
import {
  validateItineraryItemForm,
  detectTimeConflict,
} from "@/lib/itinerary/validation";
import { searchPlaces } from "@/lib/geo/nominatim";
import { AdaptiveTimePicker } from "@/components/ui/adaptive-time-picker";
import { Modal } from "@/components/ui/modal";
import InteractiveMap, { MapPoint } from "@/components/map/InteractiveMap";
import { getDestinationCoordinates } from "@/lib/geo/destination-coords";
import { getItinerarySpotsForDestination } from "@/lib/geo/destination-spots";

interface TripItineraryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: TripDetailData;
  tripDays: TripDayInfo[];
  initialItem?: ItineraryItem | null;
  defaultDate?: string;
  existingItems: ItineraryItem[];
  onSave: (
    formData: CreateItineraryItemFormData
  ) =>
    | Promise<{ success: boolean; message?: string }>
    | { success: boolean; message?: string };
}

function TripItineraryFormDialog({
  onClose,
  trip,
  tripDays,
  initialItem,
  defaultDate,
  existingItems,
  onSave,
}: Omit<TripItineraryFormModalProps, "isOpen">) {
  const isEditing = !!initialItem;

  // Form State
  const [dayDate, setDayDate] = React.useState<string>(
    initialItem ? initialItem.dayDate : defaultDate || trip.startDate
  );
  const [placeName, setPlaceName] = React.useState<string>(
    initialItem ? initialItem.placeName : ""
  );
  const [address, setAddress] = React.useState<string>(
    initialItem ? initialItem.address || "" : ""
  );
  const [startTime, setStartTime] = React.useState<string>(
    initialItem ? initialItem.startTime || "09:00" : "09:00"
  );
  const [endTime, setEndTime] = React.useState<string>(
    initialItem ? initialItem.endTime || "" : "11:00"
  );
  const [note, setNote] = React.useState<string>(initialItem ? initialItem.note || "" : "");
  const [customCoords, setCustomCoords] = React.useState<{ lat: number; lng: number } | null>(() => {
    if (initialItem && typeof initialItem.latitude === "number" && typeof initialItem.longitude === "number") {
      return { lat: initialItem.latitude, lng: initialItem.longitude };
    }
    return null;
  });

  const isLocked = initialItem ? !!initialItem.isLocked : false;
  const [errors, setErrors] = React.useState<ItineraryValidationErrors>({});
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Trạng thái modal bản đồ chọn điểm tự do
  const [isMapPickerOpen, setIsMapPickerOpen] = React.useState(false);
  const [tempCoords, setTempCoords] = React.useState<{ lat: number; lng: number } | null>(customCoords);
  const [tempPlaceName, setTempPlaceName] = React.useState<string>(placeName);
  const [tempAddress, setTempAddress] = React.useState<string>(address);

  // Danh sách địa điểm gợi ý theo đúng khu vực điểm đến của chuyến đi
  const quickSpots = React.useMemo(() => {
    return getItinerarySpotsForDestination(trip.destination, trip.name);
  }, [trip.destination, trip.name]);

  // Các điểm ghim trên Modal bản đồ: Danh lam thắng cảnh du lịch chuẩn theo điểm đến
  const modalSuggestedSpots = React.useMemo<MapPoint[]>(() => {
    const list: MapPoint[] = [];

    // Gợi ý từ quickSpots
    quickSpots.forEach((spot, idx) => {
      if (spot.lat && spot.lng) {
        list.push({
          id: `spot-${idx}`,
          title: spot.name,
          address: spot.address,
          latitude: spot.lat,
          longitude: spot.lng,
          sortOrder: idx,
        });
      }
    });

    return list;
  }, [quickSpots]);

  // Tọa độ trung tâm mặc định trên modal bản đồ
  const defaultCenter = React.useMemo(() => {
    if (customCoords) {
      return [customCoords.lat, customCoords.lng] as [number, number];
    }
    if (modalSuggestedSpots.length > 0) {
      return [modalSuggestedSpots[0].latitude, modalSuggestedSpots[0].longitude] as [number, number];
    }
    return getDestinationCoordinates(trip.destination, trip.name);
  }, [customCoords, modalSuggestedSpots, trip.destination, trip.name]);

  // Các điểm ghim hiển thị trên modal bản đồ (bao gồm điểm tạm người dùng vừa click)
  const modalMapPoints = React.useMemo<MapPoint[]>(() => {
    if (tempCoords) {
      return [
        {
          id: "temp-picked-point",
          title: tempPlaceName || "Vị trí đã ghim",
          address: tempAddress || `${tempCoords.lat.toFixed(4)}, ${tempCoords.lng.toFixed(4)}`,
          latitude: tempCoords.lat,
          longitude: tempCoords.lng,
          isLocked: true,
        },
        ...modalSuggestedSpots,
      ];
    }
    return modalSuggestedSpots;
  }, [tempCoords, tempPlaceName, tempAddress, modalSuggestedSpots]);

  // Khi người dùng bấm trực tiếp vào bất kỳ vị trí nào trên bản đồ
  const handleMapClickInModal = (lat: number, lng: number) => {
    setTempCoords({ lat, lng });
    if (!tempPlaceName || tempPlaceName.startsWith("Điểm ghim")) {
      setTempPlaceName("Điểm dừng trên bản đồ");
    }
    setTempAddress(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
  };

  // Khi người dùng bấm chọn 1 địa danh gợi ý trên modal bản đồ
  const handleSelectSpotFromMap = (point: MapPoint) => {
    setTempCoords({ lat: point.latitude, lng: point.longitude });
    setTempPlaceName(point.title);
    setTempAddress(point.address || "");
  };

  // Xác nhận điểm đã chọn trên modal bản đồ và điền vào form
  const handleConfirmMapSelection = () => {
    if (tempCoords) {
      setCustomCoords(tempCoords);
      if (tempPlaceName) {
        setPlaceName(tempPlaceName);
      }
      if (tempAddress) {
        setAddress(tempAddress);
      }
      if (errors.placeName) {
        setErrors((prev) => ({ ...prev, placeName: undefined }));
      }
    }
    setIsMapPickerOpen(false);
  };

  // Tính toán thời lượng và trùng lịch
  const durationMin = calculateDurationMinutes(startTime, endTime);
  const liveConflict = React.useMemo(() => {
    if (!startTime || !dayDate) return { hasConflict: false };
    return detectTimeConflict(
      {
        id: initialItem?.id,
        dayDate,
        startTime,
        endTime: endTime || null,
      },
      existingItems
    );
  }, [dayDate, startTime, endTime, existingItems, initialItem?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    let finalLat = customCoords?.lat ?? null;
    let finalLng = customCoords?.lng ?? null;

    if (finalLat === null || finalLng === null) {
      try {
        const query = [placeName.trim(), address.trim(), trip.destination].filter(Boolean).join(", ");
        const results = await searchPlaces(query);
        if (results && results.length > 0) {
          finalLat = results[0].lat;
          finalLng = results[0].lng;
        }
      } catch {
        // Fallback geocoding silently
      }
    }

    const formData: CreateItineraryItemFormData = {
      dayDate,
      placeName: placeName.trim(),
      address: address.trim() || undefined,
      latitude: finalLat,
      longitude: finalLng,
      isLocked,
      startTime,
      endTime: endTime.trim() || undefined,
      note: note.trim() || undefined,
    };

    const valResult = validateItineraryItemForm(formData, trip.startDate, trip.endDate);

    if (!valResult.isValid) {
      setErrors(valResult.errors);
      setIsSubmitting(false);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const res = await onSave(formData);
      if (!res.success) {
        setSubmitError(res.message || "Không thể lưu địa điểm.");
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Đã có lỗi xảy ra khi lưu địa điểm."
      );
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-yale-blue/45 backdrop-blur-sm transition-opacity"
        role="dialog"
        aria-modal="true"
        aria-labelledby="itinerary-modal-title"
      >
        <div className="relative w-full max-w-[680px] bg-white dark:bg-[#141C2E] rounded-3xl shadow-[0_24px_50px_rgba(24,78,119,0.18)] dark:shadow-[0_24px_50px_rgba(0,0,0,0.6)] border border-divider-border dark:border-[#1E2A42] overflow-visible flex flex-col my-auto animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="px-6 py-4 sm:py-5 flex items-start justify-between border-b border-divider-border dark:border-[#1E2A42] bg-white dark:bg-[#141C2E] rounded-t-3xl shrink-0">
            <div>
              <h2
                id="itinerary-modal-title"
                className="text-lg sm:text-xl font-bold text-yale-blue dark:text-white"
              >
                {isEditing ? "Chỉnh sửa địa điểm" : "Thêm địa điểm vào lịch trình"}
              </h2>
              <p className="text-xs text-text-muted dark:text-slate-400 mt-1 flex items-center gap-1.5 flex-wrap">
                <span>Chuyến đi:</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#1E293B] font-semibold text-yale-blue dark:text-slate-200">
                  {trip.name}
                </span>
                {trip.destination && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600">•</span>
                    <span className="text-cerulean dark:text-sky-400 font-medium">{trip.destination}</span>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-8 h-8 rounded-full flex items-center justify-center text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white hover:bg-hover-row dark:hover:bg-[#1E293B] transition-colors focus:outline-none focus:ring-2 focus:ring-cerulean/30 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              aria-label="Đóng cửa sổ"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Form */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1">
            <div className="p-6 space-y-4 bg-white dark:bg-[#141C2E]">
              {submitError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 text-functional-negative text-xs sm:text-sm font-medium">
                  {submitError}
                </div>
              )}

              {/* LƯỚI FORM 2 CỘT CÂN ĐỐI */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 items-start">
                {/* HÀNG 1 - TRÁI: Tên địa điểm & Nút Chọn trên bản đồ */}
                <div className="space-y-1.5">
                  <div className="h-5 flex items-center justify-between">
                    <label
                      htmlFor="itinerary-place-name-input"
                      className="flex items-center text-xs sm:text-sm font-bold text-yale-blue dark:text-slate-200"
                    >
                      Tên địa điểm <span className="text-functional-negative ml-0.5">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setTempCoords(customCoords);
                        setTempPlaceName(placeName);
                        setTempAddress(address);
                        setIsMapPickerOpen(true);
                      }}
                      className="text-[11px] font-semibold text-cerulean dark:text-sky-400 hover:text-baltic-blue dark:hover:text-sky-300 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Mở bản đồ để chọn bất kỳ vị trí nào"
                    >
                      <Map className="w-3.5 h-3.5" />
                      <span>Chọn trên bản đồ</span>
                    </button>
                  </div>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-cerulean dark:text-sky-400 absolute left-3 top-3 pointer-events-none" />
                    <input
                      id="itinerary-place-name-input"
                      type="text"
                      value={placeName}
                      onChange={(e) => {
                        setPlaceName(e.target.value);
                        if (errors.placeName)
                          setErrors((prev) => ({ ...prev, placeName: undefined }));
                      }}
                      placeholder="Gõ tên hoặc chọn gợi ý bên dưới..."
                      className={`w-full h-10 pl-9 pr-3 rounded-xl border text-xs sm:text-sm text-on-surface dark:text-slate-100 bg-bg-canvas/30 dark:bg-[#1E293B] focus:outline-none focus:bg-white dark:focus:bg-[#1E293B] focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 dark:focus:ring-sky-500/20 transition-all ${
                        errors.placeName
                          ? "border-functional-negative bg-red-50/50 dark:bg-red-950/30"
                          : "border-divider-border dark:border-[#2E3C54]"
                      }`}
                    />
                  </div>
                  {errors.placeName && (
                    <p className="text-[11px] text-functional-negative font-medium">
                      {errors.placeName}
                    </p>
                  )}
                  {customCoords && (
                    <p className="text-[10px] text-emerald dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald dark:text-emerald-400" />
                      Đã ghim vị trí: {customCoords.lat.toFixed(4)}, {customCoords.lng.toFixed(4)}
                    </p>
                  )}
                </div>

                {/* HÀNG 1 - PHẢI: Chọn ngày */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="itinerary-day-select"
                    className="h-5 flex items-center text-xs sm:text-sm font-bold text-yale-blue dark:text-slate-200"
                  >
                    Chọn ngày <span className="text-functional-negative ml-0.5">*</span>
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-cerulean dark:text-sky-400 absolute left-3 top-3 pointer-events-none" />
                    <select
                      id="itinerary-day-select"
                      value={dayDate}
                      onChange={(e) => {
                        setDayDate(e.target.value);
                        if (errors.dayDate)
                          setErrors((prev) => ({ ...prev, dayDate: undefined }));
                      }}
                      className="w-full h-10 pl-9 pr-8 rounded-xl border border-divider-border dark:border-[#2E3C54] text-xs sm:text-sm font-semibold text-yale-blue dark:text-slate-100 bg-bg-canvas/30 dark:bg-[#1E293B] focus:outline-none focus:bg-white dark:focus:bg-[#1E293B] focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 dark:focus:ring-sky-500/20 transition-all cursor-pointer appearance-none"
                    >
                      {tripDays.map((d) => (
                        <option key={d.dateString} value={d.dateString} className="dark:bg-[#1E293B] dark:text-slate-100">
                          {d.dayLabel} • {d.dayOfWeekFull || d.dayOfWeekShort}, {d.dateString}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-text-muted dark:text-slate-400 absolute right-3 top-3 pointer-events-none" />
                  </div>
                  {errors.dayDate && (
                    <p className="text-[11px] text-functional-negative font-medium">
                      {errors.dayDate}
                    </p>
                  )}
                </div>

                {/* HÀNG 2 - TRÁI: Dải địa điểm gợi ý một chạm */}
                <div className="h-7 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  <span className="text-[11px] text-text-muted dark:text-slate-400 flex items-center gap-1 font-medium shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-ocean-mist dark:text-sky-400" />
                    Gợi ý:
                  </span>
                  <div className="flex items-center gap-1.5 flex-nowrap">
                    {quickSpots.slice(0, 6).map((spot) => (
                      <button
                        key={spot.name}
                        type="button"
                        onClick={() => {
                          setPlaceName(spot.name);
                          if (spot.address) setAddress(spot.address);
                          if (spot.lat && spot.lng) {
                            setCustomCoords({ lat: spot.lat, lng: spot.lng });
                          }
                          if (errors.placeName)
                            setErrors((prev) => ({ ...prev, placeName: undefined }));
                        }}
                        className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-[#1E293B] hover:bg-lime-cream/60 dark:hover:bg-sky-950/60 text-yale-blue dark:text-slate-200 border border-slate-200/70 dark:border-[#2E3C54] transition-colors whitespace-nowrap cursor-pointer"
                        title={spot.address ? `Gợi ý: ${spot.name} (${spot.address})` : spot.name}
                      >
                        + {spot.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* HÀNG 2 - PHẢI: Thời lượng dự kiến / Trùng lịch */}
                <div className="h-7 flex items-center justify-between text-[11px]">
                  <span className="text-text-muted dark:text-slate-400 font-medium flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-cerulean dark:text-sky-400" />
                    Thời lượng dự kiến:
                  </span>
                  {liveConflict.hasConflict ? (
                    <span className="font-bold text-functional-warning flex items-center gap-1 bg-amber-50 dark:bg-amber-950/50 px-2 py-0.5 rounded-md border border-amber-200 dark:border-amber-500/30">
                      <AlertTriangle className="w-3 h-3 text-functional-warning" />
                      Trùng {liveConflict.overlapMinutes}p
                    </span>
                  ) : durationMin !== null && durationMin > 0 ? (
                    <span className="font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-500/30">
                      {formatDurationHuman(durationMin)}
                    </span>
                  ) : (
                    <span className="text-slate-400 font-medium">Chưa xác định</span>
                  )}
                </div>

                {/* HÀNG 3 - TRÁI: Địa chỉ */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="itinerary-address-input"
                    className="h-5 flex items-center text-xs sm:text-sm font-semibold text-yale-blue dark:text-slate-200"
                  >
                    Địa chỉ (tùy chọn)
                  </label>
                  <input
                    id="itinerary-address-input"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Số đường, phường, quận/huyện..."
                    className="w-full h-10 px-3 rounded-xl border border-divider-border dark:border-[#2E3C54] text-xs sm:text-sm text-on-surface dark:text-slate-100 bg-bg-canvas/30 dark:bg-[#1E293B] focus:outline-none focus:bg-white dark:focus:bg-[#1E293B] focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 dark:focus:ring-sky-500/20 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>

                {/* HÀNG 3 - PHẢI: Khung giờ (Bắt đầu & Kết thúc) */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Bắt đầu */}
                    <div>
                      <label
                        htmlFor="itinerary-start-time"
                        className="h-5 flex items-center text-xs font-semibold text-yale-blue dark:text-slate-200"
                      >
                        Bắt đầu <span className="text-functional-negative ml-0.5">*</span>
                      </label>
                      <AdaptiveTimePicker
                        id="itinerary-start-time"
                        value={startTime}
                        onChange={(newTime) => {
                          setStartTime(newTime);
                          if (errors.startTime)
                            setErrors((prev) => ({ ...prev, startTime: undefined }));
                        }}
                        hasError={!!errors.startTime}
                        align="left"
                      />
                      {errors.startTime && (
                        <p className="text-[10px] text-functional-negative font-medium mt-0.5">
                          {errors.startTime}
                        </p>
                      )}
                    </div>

                    {/* Kết thúc */}
                    <div>
                      <label
                        htmlFor="itinerary-end-time"
                        className="h-5 flex items-center text-xs font-semibold text-yale-blue dark:text-slate-200"
                      >
                        Kết thúc
                      </label>
                      <AdaptiveTimePicker
                        id="itinerary-end-time"
                        value={endTime || "11:00"}
                        onChange={(newTime) => {
                          setEndTime(newTime);
                          if (errors.endTime)
                            setErrors((prev) => ({ ...prev, endTime: undefined }));
                        }}
                        hasError={!!errors.endTime}
                        align="right"
                      />
                      {errors.endTime && (
                        <p className="text-[10px] text-functional-negative font-medium mt-0.5">
                          {errors.endTime}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* HÀNG 4 - RỘNG CẢ 2 CỘT: Ghi chú */}
                <div className="col-span-1 md:col-span-2 space-y-1.5 pt-1">
                  <label
                    htmlFor="itinerary-note-input"
                    className="h-5 flex items-center text-xs sm:text-sm font-semibold text-yale-blue dark:text-slate-200 gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-cerulean dark:text-sky-400" />
                    <span>Ghi chú cho nhóm (tùy chọn)</span>
                  </label>
                  <textarea
                    id="itinerary-note-input"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Trang phục, vé vào cổng, điểm hẹn, gửi xe, đặt bàn trước..."
                    className="w-full h-18 p-2.5 rounded-xl border border-divider-border dark:border-[#2E3C54] bg-bg-canvas/30 dark:bg-[#1E293B] text-xs sm:text-sm text-on-surface dark:text-slate-100 focus:outline-none focus:bg-white dark:focus:bg-[#1E293B] focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 dark:focus:ring-sky-500/20 resize-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-white dark:bg-[#141C2E] border-t border-divider-border dark:border-[#1E2A42] rounded-b-3xl flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-1.5 text-xs text-text-muted dark:text-slate-400">
                <Info className="w-4 h-4 text-cerulean dark:text-sky-400 shrink-0" />
                <span>Tất cả thành viên trong nhóm đều có thể theo dõi điểm dừng này</span>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white hover:bg-hover-row dark:hover:bg-[#1E293B] text-xs sm:text-sm font-semibold transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-6 rounded-xl bg-cerulean hover:bg-baltic-blue text-white text-xs sm:text-sm font-semibold shadow-sm flex items-center justify-center gap-2 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-cerulean/40 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <MapPin className="w-4 h-4" />
                      <span>{isEditing ? "Lưu thay đổi" : "Lưu địa điểm"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* MODAL BẢN ĐỒ CHỌN ĐỊA ĐIỂM BẤT KỲ HOẶC CHỌN ĐỊA DANH GỢI Ý */}
      <Modal
        isOpen={isMapPickerOpen}
        onClose={() => setIsMapPickerOpen(false)}
        title="Chọn địa điểm trên bản đồ"
        description="Bấm chọn địa danh gợi ý hoặc bấm trực tiếp vào bất kỳ vị trí nào trên bản đồ để ghim điểm dừng."
        maxWidth="xl"
        className="max-h-[calc(100vh-2rem)] overflow-y-auto p-4 sm:p-6 z-[120]"
      >
        <div className="space-y-4">
          {/* Lưới các địa danh gợi ý nổi bật */}
          <div>
            <p className="mb-2 text-xs font-semibold text-yale-blue flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-ocean-mist" />
              Địa danh gợi ý phổ biến
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 max-h-36 overflow-y-auto pr-1">
              {modalSuggestedSpots.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => handleSelectSpotFromMap(spot)}
                  className="flex min-h-10 items-center gap-2 rounded-xl border border-divider-border bg-surface-card px-2.5 py-1.5 text-left text-xs font-semibold text-yale-blue transition-colors hover:border-ocean-mist hover:bg-lime-cream/40 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-cerulean" />
                  <span className="truncate">{spot.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Bản đồ tương tác: Bấm điểm bất kỳ để ghim */}
          <div className="relative isolate z-0 overflow-hidden rounded-xl border border-divider-border bg-surface-card shadow-xs">
            <div className="absolute left-2.5 top-2.5 z-10 flex items-center gap-1.5 rounded-lg border border-divider-border bg-white/95 dark:bg-[#141C2E]/95 px-2.5 py-1.5 text-xs font-semibold text-yale-blue shadow-2xs backdrop-blur-xs">
              <MousePointer2 className="h-3.5 w-3.5 text-cerulean" />
              <span>Bấm vị trí bất kỳ trên bản đồ để chọn tọa độ</span>
            </div>
            <InteractiveMap
              points={modalMapPoints}
              center={tempCoords ? [tempCoords.lat, tempCoords.lng] : defaultCenter}
              zoom={13}
              showRoute={false}
              className="h-64 w-full sm:h-80"
              onMapClick={handleMapClickInModal}
              onSelectPoint={(pt) => {
                setTempCoords({ lat: pt.latitude, lng: pt.longitude });
                setTempPlaceName(pt.title);
                setTempAddress(pt.address || "");
              }}
            />
          </div>

          {/* Hộp xác nhận điểm đã chọn */}
          {tempCoords && (
            <div className="p-3.5 rounded-xl bg-lime-cream/40 border border-emerald/40 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-semibold text-yale-blue">
                <Check className="w-4 h-4 text-emerald shrink-0" />
                <span className="truncate">
                  Đã chọn: <strong className="text-cerulean">{tempPlaceName || "Vị trí đã ghim"}</strong> ({tempCoords.lat.toFixed(4)}, {tempCoords.lng.toFixed(4)})
                </span>
              </div>
              <button
                type="button"
                onClick={handleConfirmMapSelection}
                className="px-4 py-2 rounded-xl bg-cerulean hover:bg-baltic-blue text-white text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
              >
                Xác nhận điểm này
              </button>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}

export function TripItineraryFormModal(props: TripItineraryFormModalProps) {
  if (!props.isOpen) return null;
  return (
    <TripItineraryFormDialog
      key={`${props.initialItem?.id || "new"}-${props.defaultDate || props.trip.startDate}`}
      {...props}
    />
  );
}
