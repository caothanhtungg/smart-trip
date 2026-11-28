"use client";

import * as React from "react";
import Image from "next/image";
import {
  X,
  Plus,
  Utensils,
  Bike,
  Hotel,
  Ticket,
  ShoppingBag,
  Sparkles,
  MapPin,
  Calendar,
  FileText,
  Users,
  Check,
  Info,
  Upload,
  Bolt,
  AlertCircle,
  Pencil,
  Trash2,
  Loader2,
  ChevronDown,
  Compass,
  Map,
  MousePointer2,
} from "lucide-react";
import {
  TripDetailData,
  ExpenseCategory,
  CreateExpenseFormData,
  ExpenseValidationErrors,
  ExpenseItemData,
  ExpenseSurchargeData,
  TripExpense,
  ItineraryItem,
} from "@/types/trip";
import { validateExpenseForm } from "@/lib/validation/expense";
import { parseMoneyInput, formatMoneyInputValue } from "@/lib/money/parse";
import { computeEqualShares, computeItemizedShares } from "@/lib/money/split";
import { LABELS } from "@/lib/labels";
import { formatMoney } from "@/lib/money/format";
import { TripItemizedSplitView } from "./trip-itemized-split-modal";
import { uploadReceiptImage } from "@/lib/services/receipts-api";
import { Modal } from "@/components/ui/modal";
import InteractiveMap, { MapPoint } from "@/components/map/InteractiveMap";
import { getDestinationCoordinates, resolveItemCoordinates } from "@/lib/geo/destination-coords";
import { getExpenseSpotsForDestination } from "@/lib/geo/destination-spots";
import { VIETNAM_ROADSIDE_POIS } from "@/lib/geo/roadside-data";
import type { RoadsidePoi } from "@/lib/types/roadside";

function getCategoryShortLabel(cat: string): string {
  switch (cat) {
    case "FOOD":
      return "Ăn uống";
    case "TRANSPORT":
      return "Di chuyển";
    case "LODGING":
      return "Lưu trú";
    case "TICKET":
      return "Vé tham quan";
    case "SHOPPING":
      return "Mua sắm";
    default:
      return "Chi tiêu";
  }
}

export interface TripExpenseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: TripDetailData;
  currentUserMemberId: string;
  isHost: boolean;
  onSaveExpense: (
    formData: CreateExpenseFormData
  ) =>
    | Promise<{ success: boolean; message?: string } | void>
    | { success: boolean; message?: string }
    | void;
  initialLocationName?: string;
  initialExpense?: TripExpense | null;
  onDeleteExpense?: (expenseId: string) => void;
  itineraryItems?: ItineraryItem[];
}

function formatItineraryDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}`;
    }
  } catch {
    // fallback
  }
  return dateStr || "";
}

export function TripExpenseFormModal(props: TripExpenseFormModalProps) {
  if (!props.isOpen) return null;
  const key = props.initialExpense
    ? `edit-${props.initialExpense.id}`
    : `new-${props.trip.id}-${props.initialLocationName || ""}`;
  return <TripExpenseFormModalInner {...props} key={key} />;
}

function TripExpenseFormModalInner({
  onClose,
  trip,
  currentUserMemberId,
  isHost,
  onSaveExpense,
  initialLocationName = "",
  initialExpense,
  onDeleteExpense,
  itineraryItems,
}: TripExpenseFormModalProps) {
  // Form State
  const [title, setTitle] = React.useState(initialExpense?.title || "");
  const [rawAmount, setRawAmount] = React.useState(
    initialExpense ? String(initialExpense.amount) : "150000"
  );
  const [category, setCategory] = React.useState<ExpenseCategory>(
    initialExpense?.category || "FOOD"
  );
  const [isCategoryOpen, setIsCategoryOpen] = React.useState(false);
  const categoryDropdownRef = React.useRef<HTMLDivElement>(null);

  // Danh sách thành viên đang hoạt động (chỉ active members mới xuất hiện trong form)
  const activeMembers = React.useMemo(
    () => trip.members.filter((m) => m.status === "ACTIVE"),
    [trip.members]
  );

  // Xác định người trả tiền mặc định: ưu tiên currentUser nếu active, fallback là activeMember đầu tiên
  const defaultPayerId = React.useMemo(() => {
    if (initialExpense?.paidByMemberId) return initialExpense.paidByMemberId;
    const isCurrentActive = activeMembers.some((m) => m.id === currentUserMemberId);
    if (isCurrentActive) return currentUserMemberId;
    return activeMembers[0]?.id || "";
  }, [initialExpense, activeMembers, currentUserMemberId]);

  const [paidByMemberId, setPaidByMemberId] = React.useState(
    initialExpense?.paidByMemberId || defaultPayerId
  );

  // Đảm bảo người trả tiền luôn là active member hợp lệ (fallback về defaultPayerId nếu ID không còn active)
  const safePaidByMemberId = activeMembers.some((m) => m.id === paidByMemberId)
    ? paidByMemberId
    : defaultPayerId;

  // Gắn với địa điểm & Lịch trình
  const [location, setLocation] = React.useState(
    initialExpense?.locationName || initialLocationName
  );
  const [selectedItineraryItemId, setSelectedItineraryItemId] = React.useState<string | undefined>(
    initialExpense?.itineraryItemId || undefined
  );
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = React.useState(false);
  const locationDropdownRef = React.useRef<HTMLDivElement>(null);

  // Map Picker Modal state
  const [isMapPickerOpen, setIsMapPickerOpen] = React.useState(false);
  const [tempCoords, setTempCoords] = React.useState<{ lat: number; lng: number } | null>(null);
  const [tempPlaceName, setTempPlaceName] = React.useState("");
  const [tempAddress, setTempAddress] = React.useState("");
  const [selectedPointItineraryId, setSelectedPointItineraryId] = React.useState<string | undefined>(undefined);

  const [splitMethod, setSplitMethod] = React.useState<"EQUAL" | "ITEMIZED">(
    initialExpense?.splitMethod || "EQUAL"
  );
  const [currentStep, setCurrentStep] = React.useState<1 | 2>(1);
  const [itemizedItems, setItemizedItems] = React.useState<ExpenseItemData[] | undefined>(
    initialExpense?.items
  );
  const [itemizedSurcharge, setItemizedSurcharge] = React.useState<ExpenseSurchargeData | null | undefined>(
    initialExpense?.surcharge
  );

  // Khởi tạo người tham gia chia tiền chỉ gồm các thành viên active
  const [participantMemberIds, setParticipantMemberIds] = React.useState<string[]>(() => {
    if (initialExpense && initialExpense.shares && initialExpense.shares.length > 0) {
      return initialExpense.shares.map((s) => s.memberId);
    }
    return activeMembers.map((m) => m.id);
  });

  // Lọc an toàn: loại bỏ bất kỳ ID nào không thuộc activeMembers (chặn thành viên LEFT)
  const activeMemberIdsSet = React.useMemo(
    () => new Set(activeMembers.map((m) => m.id)),
    [activeMembers]
  );
  const safeParticipantMemberIds = React.useMemo(() => {
    const valid = participantMemberIds.filter((id) => activeMemberIdsSet.has(id));
    return valid.length > 0 ? valid : activeMembers.map((m) => m.id);
  }, [participantMemberIds, activeMemberIdsSet, activeMembers]);

  const [spentAtDate, setSpentAtDate] = React.useState(() => {
    if (initialExpense?.spentAt) {
      return initialExpense.spentAt.slice(0, 10);
    }
    if (trip.startDate) {
      if (trip.startDate.includes("-")) return trip.startDate;
      if (trip.startDate.includes("/")) {
        const p = trip.startDate.split("/");
        if (p.length === 3) return `${p[2]}-${p[1]}-${p[0]}`;
      }
    }
    return "2026-10-15";
  });
  const [notes, setNotes] = React.useState(initialExpense?.note || "");
  const [receiptUrl, setReceiptUrl] = React.useState<string | null>(
    initialExpense?.receiptImageUrl || null
  );
  const [isUploadingReceipt, setIsUploadingReceipt] = React.useState(false);
  const [receiptUploadError, setReceiptUploadError] = React.useState<string | null>(null);

  // Validation errors
  const [errors, setErrors] = React.useState<ExpenseValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  // Xử lý đóng dropdown khi bấm ra ngoài
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(target)
      ) {
        setIsCategoryOpen(false);
      }
      if (
        locationDropdownRef.current &&
        !locationDropdownRef.current.contains(target)
      ) {
        setIsLocationDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Danh sách các điểm trong lịch trình
  const effectiveItineraryItems = React.useMemo<ItineraryItem[]>(() => {
    if (itineraryItems && itineraryItems.length > 0) return itineraryItems;
    if (trip.itineraryItems && trip.itineraryItems.length > 0) return trip.itineraryItems;
    return [];
  }, [itineraryItems, trip.itineraryItems]);

  // Bộ lọc lịch trình dựa trên từ khóa tìm kiếm ô địa điểm
  const filteredItinerary = React.useMemo(() => {
    const term = location.trim().toLowerCase();
    if (!term) return effectiveItineraryItems;
    return effectiveItineraryItems.filter(
      (item) =>
        item.placeName.toLowerCase().includes(term) ||
        (item.address && item.address.toLowerCase().includes(term))
    );
  }, [effectiveItineraryItems, location]);

  // Danh sách địa điểm chi tiêu cụ thể quanh điểm đến (quán ăn, quầy vé, khách sạn, chợ...)
  const destinationExpenseSpots = React.useMemo(() => {
    return getExpenseSpotsForDestination(trip.destination, trip.name);
  }, [trip.destination, trip.name]);

  // Bộ lọc địa điểm chi tiêu cụ thể theo từ khóa tìm kiếm
  const filteredExpenseSpots = React.useMemo(() => {
    const term = location.trim().toLowerCase();
    if (!term) return destinationExpenseSpots;
    return destinationExpenseSpots.filter(
      (s) =>
        s.name.toLowerCase().includes(term) ||
        s.address.toLowerCase().includes(term)
    );
  }, [destinationExpenseSpots, location]);

  // Tọa độ điểm đến của chuyến đi
  const destCoords = React.useMemo<[number, number]>(() => {
    return getDestinationCoordinates(trip.destination, trip.name);
  }, [trip.destination, trip.name]);

  // Danh sách gợi ý điểm ghim trên bản đồ: Các điểm lịch trình + Các điểm chi tiêu cụ thể + Các POI xung quanh điểm đến
  const modalSuggestedSpots = React.useMemo<MapPoint[]>(() => {
    const list: MapPoint[] = [];

    // 1. Thêm các điểm trong lịch trình chuyến đi
    effectiveItineraryItems.forEach((item, idx) => {
      const coords = resolveItemCoordinates(item, trip.destination || trip.name) || destCoords;
      list.push({
        id: `itin-${item.id}`,
        title: item.placeName,
        address: item.address || `Lịch trình ngày ${formatItineraryDate(item.dayDate)}`,
        latitude: coords[0],
        longitude: coords[1],
        sortOrder: idx + 1,
      });
    });

    // 2. Thêm các điểm chi tiêu cụ thể quanh điểm đến
    destinationExpenseSpots.forEach((spot, idx) => {
      if (!list.some((existing) => existing.title === spot.name)) {
        list.push({
          id: `exp-${idx}`,
          title: spot.name,
          address: spot.address,
          latitude: spot.lat,
          longitude: spot.lng,
        });
      }
    });

    // 3. Thêm các POI nhà nghỉ, cây xăng quanh điểm đến
    const nearby = VIETNAM_ROADSIDE_POIS.filter((p: RoadsidePoi) => {
      const dLat = Math.abs(p.latitude - destCoords[0]);
      const dLng = Math.abs(p.longitude - destCoords[1]);
      return dLat < 0.35 && dLng < 0.35;
    });

    nearby.slice(0, 8).forEach((poi: RoadsidePoi) => {
      if (!list.some((existing) => existing.title === poi.name)) {
        list.push({
          id: poi.id,
          title: poi.name,
          address: poi.address,
          latitude: poi.latitude,
          longitude: poi.longitude,
        });
      }
    });

    return list;
  }, [effectiveItineraryItems, destinationExpenseSpots, destCoords, trip.destination, trip.name]);

  // Tọa độ trung tâm mặc định trên modal bản đồ
  const defaultCenter = React.useMemo<[number, number]>(() => {
    if (tempCoords) {
      return [tempCoords.lat, tempCoords.lng];
    }
    if (modalSuggestedSpots.length > 0) {
      return [modalSuggestedSpots[0].latitude, modalSuggestedSpots[0].longitude];
    }
    return destCoords;
  }, [tempCoords, modalSuggestedSpots, destCoords]);

  // Các điểm ghim hiển thị trên InteractiveMap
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

  // Mở modal bản đồ và khởi tạo điểm chọn
  const handleOpenMapPicker = () => {
    setIsLocationDropdownOpen(false);
    if (location.trim()) {
      const matched = modalSuggestedSpots.find(
        (s) => s.title.toLowerCase() === location.trim().toLowerCase()
      );
      if (matched) {
        setTempCoords({ lat: matched.latitude, lng: matched.longitude });
        setTempPlaceName(matched.title);
        setTempAddress(matched.address || "");
        setSelectedPointItineraryId(matched.id);
      } else {
        setTempCoords(null);
        setTempPlaceName(location.trim());
        setTempAddress("");
        setSelectedPointItineraryId(undefined);
      }
    } else {
      setTempCoords(null);
      setTempPlaceName("");
      setTempAddress("");
      setSelectedPointItineraryId(undefined);
    }
    setIsMapPickerOpen(true);
  };

  // Người dùng bấm trực tiếp vào vị trí bất kỳ trên bản đồ
  const handleMapClickInModal = (lat: number, lng: number) => {
    setTempCoords({ lat, lng });
    if (!tempPlaceName || tempPlaceName.startsWith("Điểm ghim") || tempPlaceName === "Điểm dừng trên bản đồ") {
      setTempPlaceName("Điểm dừng trên bản đồ");
    }
    setTempAddress(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    setSelectedPointItineraryId(undefined);
  };

  // Người dùng bấm vào một điểm ghim có sẵn trên bản đồ
  const handleSelectSpotFromMap = (point: MapPoint) => {
    setTempCoords({ lat: point.latitude, lng: point.longitude });
    setTempPlaceName(point.title);
    setTempAddress(point.address || "");
    const matched = effectiveItineraryItems.find((it) => it.id === point.id || it.placeName === point.title);
    setSelectedPointItineraryId(matched?.id);
  };

  // Xác nhận điểm đã chọn trên bản đồ
  const handleConfirmMapSelection = () => {
    if (tempCoords) {
      setLocation(tempPlaceName || "Điểm dừng trên bản đồ");
      setSelectedItineraryItemId(selectedPointItineraryId);
    }
    setIsMapPickerOpen(false);
  };

  const handleReceiptFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsUploadingReceipt(true);
    setReceiptUploadError(null);

    try {
      const result = await uploadReceiptImage(trip.id, file);
      setReceiptUrl(result.url);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Không thể tải lên ảnh hóa đơn. Vui lòng thử lại.";
      setReceiptUploadError(msg);
    } finally {
      setIsUploadingReceipt(false);
    }
  };

  // Parse amount integer safely
  const numericAmount = parseMoneyInput(rawAmount) || 0;

  // Live shares computation using domain service (Rule R4)
  const computedShares = React.useMemo<
    Array<{
      memberId: string;
      amount: number;
      hasRemainderExtra?: boolean;
      itemCount?: number;
    }>
  >(() => {
    if (
      typeof numericAmount !== "number" ||
      !Number.isSafeInteger(numericAmount) ||
      numericAmount <= 0
    ) {
      return [];
    }

    if (splitMethod === "ITEMIZED") {
      if (!itemizedItems || itemizedItems.length === 0) {
        return [];
      }
      try {
        const itemizedResults = computeItemizedShares(
          numericAmount,
          itemizedItems,
          itemizedSurcharge ?? null,
          activeMembers
        );
        return itemizedResults.map((it) => ({
          memberId: it.memberId,
          amount: it.totalAmount,
          itemCount: it.assignedItemCount,
        }));
      } catch {
        return [];
      }
    }

    if (safeParticipantMemberIds.length === 0) {
      return [];
    }

    // Preserve activeMembers join order for participants
    const orderedParticipants = activeMembers
      .filter((m) => safeParticipantMemberIds.includes(m.id))
      .map((m) => m.id);

    if (orderedParticipants.length === 0) {
      return [];
    }

    const equalResults = computeEqualShares(numericAmount, orderedParticipants);
    return equalResults.map((eq) => ({
      memberId: eq.memberId,
      amount: eq.amount,
      hasRemainderExtra: eq.hasRemainderExtra,
    }));
  }, [numericAmount, splitMethod, itemizedItems, itemizedSurcharge, safeParticipantMemberIds, activeMembers]);

  // Quick amount suggestions
  const SUGGESTIONS = [
    { label: "50k", value: 50_000 },
    { label: "100k", value: 100_000 },
    { label: "200k", value: 200_000 },
    { label: "500k", value: 500_000 },
    { label: "1.000k", value: 1_000_000 },
    { label: "2.000k", value: 2_000_000 },
  ];

  // Category list
  const CATEGORIES: { id: ExpenseCategory; label: string; icon: React.ReactNode }[] = [
    { id: "FOOD", label: LABELS.EXPENSE_CATEGORY.FOOD, icon: <Utensils className="w-4 h-4" /> },
    { id: "TRANSPORT", label: LABELS.EXPENSE_CATEGORY.TRANSPORT, icon: <Bike className="w-4 h-4" /> },
    { id: "LODGING", label: LABELS.EXPENSE_CATEGORY.LODGING, icon: <Hotel className="w-4 h-4" /> },
    { id: "TICKET", label: LABELS.EXPENSE_CATEGORY.TICKET, icon: <Ticket className="w-4 h-4" /> },
    { id: "SHOPPING", label: LABELS.EXPENSE_CATEGORY.SHOPPING, icon: <ShoppingBag className="w-4 h-4" /> },
    { id: "OTHER", label: LABELS.EXPENSE_CATEGORY.OTHER, icon: <Sparkles className="w-4 h-4" /> },
  ];

  const currentCategoryObj = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];

  // Toggle single participant
  const toggleParticipant = (memberId: string) => {
    if (safeParticipantMemberIds.includes(memberId)) {
      if (safeParticipantMemberIds.length > 1) {
        setParticipantMemberIds(safeParticipantMemberIds.filter((id) => id !== memberId));
      }
    } else {
      setParticipantMemberIds([...safeParticipantMemberIds, memberId]);
    }
  };

  // Select all / deselect all (chỉ chọn các thành viên đang hoạt động)
  const selectAllParticipants = () => {
    setParticipantMemberIds(activeMembers.map((m) => m.id));
  };

  // Handle amount change
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const parsed = parseMoneyInput(raw);
    if (parsed === null) {
      setRawAmount("");
    } else {
      setRawAmount(parsed.toString());
    }
  };

  // Handle submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const loc = location.trim() ? location.trim() : undefined;
    const n = notes.trim() ? notes.trim() : undefined;
    const rc = receiptUrl || undefined;

    let effectiveParticipants = safeParticipantMemberIds;

    if (splitMethod === "ITEMIZED") {
      if (!itemizedItems || itemizedItems.length === 0) {
        setErrors((prev) => ({
          ...prev,
          participants: "Vui lòng mở bảng và hoàn tất thiết lập món trước khi lưu.",
        }));
        setIsSubmitting(false);
        return;
      }

      const sumItems = itemizedItems.reduce((acc, it) => acc + (it.amount || 0), 0);
      const surchargeAmt = itemizedSurcharge?.amount || 0;
      if (sumItems + surchargeAmt !== numericAmount) {
        setErrors((prev) => ({
          ...prev,
          amount: `Tổng các món (${formatMoney(sumItems + surchargeAmt)}) chưa khớp với tổng hóa đơn (${formatMoney(numericAmount)}). Vui lòng điều chỉnh lại món.`,
        }));
        setIsSubmitting(false);
        return;
      }

      // Thu thập tất cả thành viên có ít nhất 1 món
      const participantSet = new Set<string>();
      itemizedItems.forEach((it) => it.assignedMemberIds.forEach((id) => participantSet.add(id)));
      effectiveParticipants = Array.from(participantSet);

      if (effectiveParticipants.length === 0) {
        setErrors((prev) => ({
          ...prev,
          participants: "Cần ít nhất một thành viên tham gia món ăn.",
        }));
        setIsSubmitting(false);
        return;
      }
    }

    const formData: CreateExpenseFormData = {
      title,
      amount: numericAmount,
      category,
      paidByMemberId: safePaidByMemberId,
      locationName: loc,
      itineraryItemId: selectedItineraryItemId || undefined,
      splitMethod,
      items: splitMethod === "ITEMIZED" ? itemizedItems : undefined,
      surcharge: splitMethod === "ITEMIZED" ? itemizedSurcharge : undefined,
      participantMemberIds: effectiveParticipants,
      spentAtDate,
      note: n,
      receiptImageUrl: rc,
    };

    const validation = validateExpenseForm(
      formData,
      currentUserMemberId,
      isHost,
      trip.members,
      trip.totalSpent
    );

    if (!validation.isValid) {
      setErrors(validation.errors);
      setIsSubmitting(false);
      return;
    }

    setSubmitError(null);
    try {
      const res = await onSaveExpense(formData);
      if (res && typeof res === "object" && "success" in res && !res.success) {
        setSubmitError(res.message || "Không thể lưu khoản chi.");
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi lưu khoản chi."
      );
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[90] overflow-y-auto bg-black/60 backdrop-blur-sm flex items-start sm:items-center justify-center p-2 sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-labelledby={currentStep === 1 ? "modal-add-expense-title" : "itemized-split-title"}
      >
        <div
          className={`relative w-full ${currentStep === 2 ? "max-w-[1240px] my-3 sm:my-6" : "max-w-4xl my-auto"
            } bg-white dark:bg-[#141C2E] rounded-[24px] shadow-2xl border border-border-hairline dark:border-[#1E2A42] overflow-hidden flex flex-col max-h-[94vh] transition-all`}
        >
          {currentStep === 1 ? (
            <>
              {/* Modal Top Bar */}
              <div className="px-5 sm:px-6 py-4 border-b border-border-hairline dark:border-[#1E2A42] flex items-center justify-between bg-surface-card shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-cerulean/10 text-cerulean flex items-center justify-center">
                    {initialExpense ? (
                      <Pencil className="w-5 h-5 stroke-[2.2]" />
                    ) : (
                      <Plus className="w-5 h-5 stroke-[2.5]" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2
                        id="modal-add-expense-title"
                        className="text-base sm:text-lg font-bold text-yale-blue"
                      >
                        {initialExpense ? "Chỉnh sửa khoản chi" : "Thêm khoản chi mới"}
                      </h2>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-cerulean/15 text-cerulean font-bold">
                        Bước 1 / 2
                      </span>
                    </div>
                    <p className="text-xs text-text-muted">
                      {trip.name} ·{" "}
                      {initialExpense
                        ? "Cập nhật chi tiết và phân chia tiền nhóm"
                        : splitMethod === "ITEMIZED"
                          ? "Chia theo từng món"
                          : "Quy tắc chia đều an toàn số nguyên (R4)"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-text-muted hover:text-yale-blue transition-colors cursor-pointer"
                  aria-label="Đóng modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body: Scrollable 2-Column Workspace */}
              <form onSubmit={handleSubmit} className="overflow-y-auto p-5 sm:p-6 flex-1">
                {submitError && (
                  <div
                    role="alert"
                    className="mb-5 p-3.5 rounded-xl bg-functional-negative/10 border border-functional-negative/20 text-functional-negative text-xs font-semibold flex items-center gap-2.5 animate-fadeIn"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
                  {/* LEFT COLUMN: PRIMARY EXPENSE FORM (7 cols) */}
                  <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-4.5">
                    {/* Hero Amount Input */}
                    <div className="bg-bg-canvas/70 p-4 rounded-2xl border border-border-hairline">
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="expense-amount"
                          className="text-xs sm:text-sm font-bold text-yale-blue flex items-center gap-1"
                        >
                          <span>Số tiền chi</span>
                          <span className="text-functional-negative">*</span>
                        </label>
                        <span className="text-xs text-text-muted">Đơn vị: VND</span>
                      </div>

                      <div className="relative flex items-center">
                        <input
                          id="expense-amount"
                          type="text"
                          inputMode="numeric"
                          value={formatMoneyInputValue(numericAmount)}
                          onChange={handleAmountChange}
                          placeholder="0"
                          className="w-full h-15 sm:h-16 bg-white dark:bg-[#1E293B] border-2 border-cerulean dark:border-sky-500 rounded-xl pl-4 pr-12 text-2xl sm:text-3xl font-extrabold text-yale-blue dark:text-white tracking-tight focus:outline-none focus:ring-4 focus:ring-cerulean/20 transition-all shadow-inner tabular-nums"
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-2xl sm:text-3xl font-bold text-cerulean dark:text-sky-400">
                          ₫
                        </div>
                      </div>

                      {errors.amount && (
                        <p className="text-xs font-semibold text-functional-negative mt-1.5 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.amount}</span>
                        </p>
                      )}

                      {/* Quick suggestions pills */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-1.5 border-t border-border-hairline/60 dark:border-[#1E2A42]">
                        <span className="text-xs text-text-muted dark:text-slate-400 font-medium flex items-center gap-1">
                          <Bolt className="w-3.5 h-3.5 text-tropical-teal" />
                          <span>Gợi ý:</span>
                        </span>
                        {SUGGESTIONS.map((sug) => (
                          <button
                            key={sug.label}
                            type="button"
                            onClick={() => setRawAmount(sug.value.toString())}
                            className="px-2.5 py-0.5 rounded-full bg-white dark:bg-[#1E293B] hover:bg-hover-row dark:hover:bg-[#2A3B52] text-yale-blue dark:text-slate-200 text-xs font-semibold border border-border-hairline dark:border-[#2E3C54] transition-all shadow-xs cursor-pointer"
                          >
                            +{sug.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* ROW 1: TÊN KHOẢN CHI & DANH MỤC CHI TIÊU (COMBOBOX) */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-start">
                      {/* Tên khoản chi (7 cols) */}
                      <div className="sm:col-span-7 flex flex-col gap-1.5">
                        <label
                          htmlFor="expense-title"
                          className="text-xs sm:text-sm font-bold text-yale-blue dark:text-slate-200 flex items-center gap-1"
                        >
                          <span>Tên khoản chi</span>
                          <span className="text-functional-negative">*</span>
                        </label>
                        <input
                          id="expense-title"
                          type="text"
                          maxLength={200}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Ví dụ: Ăn trưa bánh ướt gà, Vé cáp treo..."
                          className="w-full h-11 bg-white dark:bg-[#1E293B] border border-border-hairline dark:border-[#2E3C54] rounded-xl px-3.5 text-xs sm:text-sm text-yale-blue dark:text-slate-100 placeholder:text-text-muted dark:placeholder:text-slate-500 focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 transition-all font-medium"
                        />
                        {errors.title && (
                          <p className="text-xs font-semibold text-functional-negative flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{errors.title}</span>
                          </p>
                        )}
                      </div>

                      {/* Danh mục chi tiêu - COMBOBOX (5 cols) */}
                      <div className="sm:col-span-5 flex flex-col gap-1.5 relative" ref={categoryDropdownRef}>
                        <label
                          id="expense-category-label"
                          className="text-xs sm:text-sm font-bold text-yale-blue dark:text-slate-200 flex items-center justify-between"
                        >
                          <span className="flex items-center gap-1">
                            <span>Danh mục</span>
                            <span className="text-functional-negative">*</span>
                          </span>
                        </label>
                        <button
                          type="button"
                          aria-labelledby="expense-category-label"
                          aria-haspopup="listbox"
                          aria-expanded={isCategoryOpen}
                          onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                          className={`w-full h-11 px-3 bg-white dark:bg-[#1E293B] border rounded-xl text-xs sm:text-sm text-yale-blue dark:text-slate-100 font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer shadow-xs ${isCategoryOpen
                            ? "border-cerulean dark:border-sky-400 ring-2 ring-cerulean/20"
                            : "border-border-hairline dark:border-[#2E3C54] hover:border-cerulean dark:hover:border-sky-400"
                            }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="w-6 h-6 rounded-lg bg-cerulean/10 dark:bg-sky-500/10 text-cerulean dark:text-sky-400 flex items-center justify-center shrink-0">
                              {currentCategoryObj.icon}
                            </span>
                            <span className="truncate">{currentCategoryObj.label}</span>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-text-muted dark:text-slate-400 transition-transform duration-200 shrink-0 ${isCategoryOpen ? "rotate-180 text-cerulean dark:text-sky-400" : ""
                              }`}
                          />
                        </button>

                        {/* Combobox Dropdown Popover */}
                        {isCategoryOpen && (
                          <div
                            role="listbox"
                            aria-labelledby="expense-category-label"
                            className="absolute top-[calc(100%+4px)] left-0 w-full z-50 bg-white dark:bg-[#141C2E] rounded-xl border border-border-hairline dark:border-[#1E2A42] shadow-lg p-1 flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-150"
                          >
                            {CATEGORIES.map((cat) => {
                              const isSelected = category === cat.id;
                              return (
                                <button
                                  key={cat.id}
                                  role="option"
                                  aria-selected={isSelected}
                                  type="button"
                                  onClick={() => {
                                    setCategory(cat.id);
                                    setIsCategoryOpen(false);
                                  }}
                                  className={`w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${isSelected
                                    ? "bg-cerulean/10 dark:bg-sky-500/20 text-cerulean dark:text-sky-400"
                                    : "text-yale-blue dark:text-slate-200 hover:bg-hover-row dark:hover:bg-[#1E293B]"
                                    }`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <span
                                      className={`w-5 h-5 flex items-center justify-center shrink-0 ${isSelected ? "text-cerulean" : "text-text-muted"
                                        }`}
                                    >
                                      {cat.icon}
                                    </span>
                                    <span>{cat.label}</span>
                                  </div>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-cerulean shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ROW 2: NGƯỜI TRẢ TRƯỚC & GẮN VỚI ĐỊA ĐIỂM */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
                      {/* Người trả trước (Quyết định R18) */}
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="expense-payer-select"
                          className="text-xs sm:text-sm font-bold text-yale-blue dark:text-slate-200 flex items-center gap-1"
                        >
                          <span>Người trả trước</span>
                          <span className="text-functional-negative">*</span>
                        </label>
                        <select
                          id="expense-payer-select"
                          value={safePaidByMemberId}
                          onChange={(e) => setPaidByMemberId(e.target.value)}
                          disabled={!isHost}
                          className="w-full h-11 bg-white dark:bg-[#1E293B] border border-border-hairline dark:border-[#2E3C54] rounded-xl px-3 text-xs sm:text-sm text-yale-blue dark:text-slate-100 font-medium focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 transition-all disabled:bg-surface-container dark:disabled:bg-[#141C2E] disabled:cursor-not-allowed"
                        >
                          {activeMembers.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} {m.id === currentUserMemberId ? "(Bạn)" : ""}{" "}
                              {m.role === "HOST" || m.isHost ? `— ${LABELS.ROLE.HOST}` : ""}{" "}
                              {m.isNoAccount ? `— ${LABELS.MEMBER.NO_ACCOUNT}` : ""}
                            </option>
                          ))}
                        </select>
                        {!isHost && (
                          <span className="text-[11px] text-text-muted dark:text-slate-400">
                            Thành viên chỉ được ghi nhận khoản chi do chính mình trả.
                          </span>
                        )}
                        {errors.paidByMemberId && (
                          <p className="text-xs font-semibold text-functional-negative">
                            {errors.paidByMemberId}
                          </p>
                        )}
                      </div>

                      {/* Gắn với địa điểm (chọn từ lịch trình hoặc mở bản đồ) */}
                      <div className="flex flex-col gap-1.5 relative" ref={locationDropdownRef}>
                        <label
                          htmlFor="expense-location-input"
                          className="text-xs sm:text-sm font-bold text-yale-blue dark:text-slate-200 flex items-center gap-1"
                        >
                          <span>Gắn với địa điểm</span>
                        </label>

                        <div className="relative flex items-center">
                          <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ocean-mist dark:text-sky-400 pointer-events-none" />
                          <input
                            id="expense-location-input"
                            type="text"
                            value={location}
                            onChange={(e) => {
                              setLocation(e.target.value);
                              setSelectedItineraryItemId(undefined);
                              setIsLocationDropdownOpen(true);
                            }}
                            onFocus={() => setIsLocationDropdownOpen(true)}
                            placeholder="Chọn từ lịch trình hoặc bản đồ..."
                            className="w-full h-11 pl-9 pr-22 bg-white dark:bg-[#1E293B] border border-border-hairline dark:border-[#2E3C54] rounded-xl text-xs sm:text-sm text-yale-blue dark:text-slate-100 placeholder:text-text-muted dark:placeholder:text-slate-500 focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 transition-all font-medium"
                          />

                          {/* Right action buttons inside input */}
                          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                            {location && (
                              <button
                                type="button"
                                onClick={() => {
                                  setLocation("");
                                  setSelectedItineraryItemId(undefined);
                                }}
                                className="w-6 h-6 rounded-full hover:bg-hover-row dark:hover:bg-[#2A3B52] flex items-center justify-center text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white transition-colors cursor-pointer"
                                title="Xóa địa điểm"
                                aria-label="Xóa địa điểm"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setIsLocationDropdownOpen(!isLocationDropdownOpen)}
                              className="w-6 h-6 rounded-md hover:bg-hover-row dark:hover:bg-[#2A3B52] flex items-center justify-center text-text-muted dark:text-slate-400 hover:text-cerulean dark:hover:text-sky-400 transition-colors cursor-pointer"
                              title="Danh sách địa điểm gợi ý"
                              aria-label="Danh sách địa điểm gợi ý"
                            >
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${isLocationDropdownOpen ? "rotate-180 text-cerulean dark:text-sky-400" : ""
                                  }`}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={handleOpenMapPicker}
                              className="h-7 px-2 rounded-lg bg-surface-container dark:bg-[#1E293B] hover:bg-cerulean/10 dark:hover:bg-sky-500/20 hover:text-cerulean dark:hover:text-sky-400 text-yale-blue dark:text-slate-200 text-xs font-semibold flex items-center gap-1 border border-border-hairline dark:border-[#2E3C54] transition-colors cursor-pointer shrink-0"
                              title="Mở bản đồ tương tác để chọn bất kỳ vị trí nào"
                            >
                              <Map className="w-3 h-3 text-cerulean dark:text-sky-400" />
                              <span className="hidden sm:inline text-[11px]">Bản đồ</span>
                            </button>
                          </div>
                        </div>

                        {/* Dropdown Menu */}
                        {isLocationDropdownOpen && (
                          <div className="absolute top-[calc(100%+4px)] left-0 w-full z-50 bg-white dark:bg-[#141C2E] rounded-xl border border-border-hairline dark:border-[#1E2A42] shadow-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                            <div className="px-3 py-1.5 bg-surface-container/60 dark:bg-[#1E293B] border-b border-border-hairline dark:border-[#1E2A42] flex items-center justify-between text-[11px] font-bold text-yale-blue dark:text-slate-200">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-cerulean dark:text-sky-400" />
                                <span>Gợi ý địa điểm ({filteredItinerary.length + filteredExpenseSpots.length})</span>
                              </span>
                              <button
                                type="button"
                                onClick={handleOpenMapPicker}
                                className="text-cerulean dark:text-sky-400 hover:underline font-semibold cursor-pointer"
                              >
                                Mở bản đồ →
                              </button>
                            </div>

                            <div className="max-h-56 overflow-y-auto divide-y divide-border-hairline/40 dark:divide-[#1E2A42]">
                              {/* 1. Địa điểm trong lịch trình (nếu có) */}
                              {filteredItinerary.length > 0 && (
                                <div>
                                  <div className="px-3 py-1 bg-slate-50 dark:bg-[#0E1527] text-[10px] font-bold text-text-muted dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                    <Calendar className="w-3 h-3 text-cerulean dark:text-sky-400" />
                                    <span>Địa điểm trong lịch trình</span>
                                  </div>
                                  {filteredItinerary.map((item) => {
                                    const isSelected = location === item.placeName;
                                    return (
                                      <button
                                        key={`itin-${item.id}`}
                                        type="button"
                                        onClick={() => {
                                          setLocation(item.placeName);
                                          setSelectedItineraryItemId(item.id);
                                          setIsLocationDropdownOpen(false);
                                        }}
                                        className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${isSelected
                                          ? "bg-cerulean/10 dark:bg-sky-500/20 text-cerulean dark:text-sky-400 font-semibold"
                                          : "hover:bg-hover-row dark:hover:bg-[#1E293B] text-yale-blue dark:text-slate-200"
                                          }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <div
                                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${isSelected
                                              ? "bg-cerulean text-white"
                                              : "bg-cerulean/10 dark:bg-sky-500/20 text-cerulean dark:text-sky-400"
                                              }`}
                                          >
                                            <Calendar className="w-3.5 h-3.5" />
                                          </div>
                                          <div className="truncate">
                                            <p className="text-xs font-bold truncate">{item.placeName}</p>
                                            <p className="text-[10px] text-text-muted truncate">
                                              {formatItineraryDate(item.dayDate)}
                                              {item.startTime ? ` · ${item.startTime}` : ""}
                                              {item.address ? ` · ${item.address}` : ""}
                                            </p>
                                          </div>
                                        </div>
                                        {isSelected && <Check className="w-3.5 h-3.5 text-cerulean shrink-0" />}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {/* 2. Địa điểm chi tiêu cụ thể theo điểm đến (quán ăn, quầy vé, khách sạn...) */}
                              {filteredExpenseSpots.length > 0 && (
                                <div>
                                  <div className="px-3 py-1 bg-slate-50 dark:bg-[#1E293B] text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-1">
                                    <Sparkles className="w-3 h-3 text-ocean-mist" />
                                    <span>Điểm chi tiêu quanh {trip.destination || "điểm đến"}</span>
                                  </div>
                                  {filteredExpenseSpots.map((spot) => {
                                    const isSelected = location === spot.name;
                                    return (
                                      <button
                                        key={`exp-spot-${spot.name}`}
                                        type="button"
                                        onClick={() => {
                                          setLocation(spot.name);
                                          setSelectedItineraryItemId(undefined);
                                          if (spot.category) {
                                            setCategory(spot.category);
                                          }
                                          setIsLocationDropdownOpen(false);
                                        }}
                                        className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${isSelected
                                          ? "bg-cerulean/10 text-cerulean font-semibold"
                                          : "hover:bg-hover-row text-yale-blue"
                                          }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <div
                                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${isSelected
                                              ? "bg-cerulean text-white"
                                              : "bg-surface-container text-yale-blue"
                                              }`}
                                          >
                                            <MapPin className="w-3.5 h-3.5 text-cerulean" />
                                          </div>
                                          <div className="truncate">
                                            <div className="flex items-center gap-1.5">
                                              <p className="text-xs font-bold truncate">{spot.name}</p>
                                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-text-muted font-medium shrink-0">
                                                {getCategoryShortLabel(spot.category)}
                                              </span>
                                            </div>
                                            <p className="text-[10px] text-text-muted truncate">
                                              {spot.address}
                                            </p>
                                          </div>
                                        </div>
                                        {isSelected && <Check className="w-3.5 h-3.5 text-cerulean shrink-0" />}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              {filteredItinerary.length === 0 && filteredExpenseSpots.length === 0 && (
                                <div className="p-3 text-center">
                                  <p className="text-xs text-text-muted mb-1">
                                    {location.trim()
                                      ? `Không tìm thấy địa điểm "${location}".`
                                      : "Chưa có địa điểm gợi ý phù hợp."}
                                  </p>
                                  <p className="text-[11px] text-text-muted">
                                    Bạn có thể dùng tên vừa nhập hoặc chọn bất kỳ vị trí nào trên bản đồ.
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Footer shortcut in dropdown */}
                            <button
                              type="button"
                              onClick={handleOpenMapPicker}
                              className="w-full px-3 py-2 text-left bg-lime-cream/30 hover:bg-lime-cream/60 text-yale-blue text-xs font-semibold flex items-center gap-2 border-t border-border-hairline transition-colors cursor-pointer"
                            >
                              <Compass className="w-3.5 h-3.5 text-cerulean shrink-0" />
                              <span>Bấm để ghim hoặc chọn vị trí bất kỳ trên bản đồ...</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ROW 3: NGÀY CHI & GHI CHÚ THÊM */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-start">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="expense-spent-date"
                          className="text-xs sm:text-sm font-bold text-yale-blue flex items-center gap-1"
                        >
                          <span>Ngày chi</span>
                          <span className="text-functional-negative">*</span>
                        </label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ocean-mist dark:text-sky-400 pointer-events-none" />
                          <input
                            id="expense-spent-date"
                            type="date"
                            value={spentAtDate}
                            onChange={(e) => setSpentAtDate(e.target.value)}
                            className="w-full h-11 pl-9 pr-3 bg-white dark:bg-[#1E293B] border border-border-hairline dark:border-[#2E3C54] rounded-xl text-xs sm:text-sm text-yale-blue dark:text-slate-100 focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 transition-all font-medium"
                          />
                        </div>
                        {errors.spentAtDate && (
                          <p className="text-xs font-semibold text-functional-negative">
                            {errors.spentAtDate}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="expense-notes"
                          className="text-xs sm:text-sm font-bold text-yale-blue dark:text-slate-200"
                        >
                          Ghi chú thêm
                        </label>
                        <div className="relative">
                          <FileText className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted dark:text-slate-400 pointer-events-none" />
                          <input
                            id="expense-notes"
                            type="text"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Chi tiết món, địa chỉ..."
                            className="w-full h-11 pl-9 pr-3 bg-white dark:bg-[#1E293B] border border-border-hairline dark:border-[#2E3C54] rounded-xl text-xs sm:text-sm text-yale-blue dark:text-slate-100 placeholder:text-text-muted dark:placeholder:text-slate-500 focus:border-cerulean dark:focus:border-sky-400 focus:ring-2 focus:ring-cerulean/20 transition-all font-medium"
                          />
                        </div>
                      </div>
                    </div>

                    {/* ROW 4: CHIA CHO AI (SPLIT PARTICIPANTS) */}
                    <div className="pt-2 border-t border-border-hairline dark:border-[#1E2A42] flex flex-col gap-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-cerulean dark:text-sky-400" />
                          <span className="text-xs sm:text-sm font-bold text-yale-blue dark:text-white">Chia cho ai</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-cerulean/10 dark:bg-sky-500/20 text-cerulean dark:text-sky-400 font-semibold">
                            {safeParticipantMemberIds.length}/{activeMembers.length} người chọn
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          {splitMethod === "EQUAL" && (
                            <button
                              type="button"
                              onClick={selectAllParticipants}
                              className="text-cerulean dark:text-sky-400 hover:underline font-semibold cursor-pointer"
                            >
                              Chọn tất cả
                            </button>
                          )}
                          {/* Method toggle: Chia đều vs Theo món */}
                          <div className="inline-flex p-0.5 bg-surface-container dark:bg-[#0E1527] rounded-lg border border-border-hairline dark:border-[#1E2A42] ml-2">
                            <button
                              type="button"
                              onClick={() => setSplitMethod("EQUAL")}
                              className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${splitMethod === "EQUAL"
                                ? "bg-white dark:bg-[#1E293B] text-cerulean dark:text-sky-400 shadow-xs"
                                : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-slate-200"
                                }`}
                            >
                              Chia đều
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (numericAmount <= 0) {
                                  setErrors((prev) => ({
                                    ...prev,
                                    amount: "Vui lòng nhập số tiền chi tiêu trước khi chia theo món.",
                                  }));
                                  return;
                                }
                                setSplitMethod("ITEMIZED");
                                setCurrentStep(2);
                              }}
                              className={`px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer ${splitMethod === "ITEMIZED"
                                ? "bg-white dark:bg-[#1E293B] text-cerulean dark:text-sky-400 shadow-xs"
                                : "text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-slate-200"
                                }`}
                            >
                              Theo món
                            </button>
                          </div>
                        </div>
                      </div>

                      {splitMethod === "ITEMIZED" ? (
                        /* Giao diện trạng thái Chia theo từng món */
                        <div className="flex flex-col gap-2">
                          {itemizedItems && itemizedItems.length > 0 ? (
                            <div className="p-3.5 rounded-xl bg-hover-row border border-cerulean/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-yale-blue">
                                    Đã cấu hình {itemizedItems.length} món
                                  </span>
                                  {itemizedSurcharge && itemizedSurcharge.amount > 0 && (
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-cerulean/15 text-cerulean font-semibold">
                                      + {itemizedSurcharge.name} ({formatMoney(itemizedSurcharge.amount)})
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-functional-positive font-medium mt-0.5">
                                  ✓ Đã phân bổ khớp 100% hóa đơn ({formatMoney(numericAmount)})
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setCurrentStep(2)}
                                className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#1E293B] text-cerulean border border-cerulean hover:bg-hover-row text-xs font-semibold shadow-xs cursor-pointer transition-colors"
                              >
                                Chỉnh sửa món
                              </button>
                            </div>
                          ) : (
                            <div className="p-3.5 rounded-xl bg-functional-warning-bg border border-functional-warning/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div>
                                <span className="text-xs font-bold text-functional-warning">
                                  Chưa cấu hình danh sách món ăn
                                </span>
                                <p className="text-xs text-text-muted mt-0.5">
                                  Bấm nút bên cạnh để mở bảng ma trận chia từng món.
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (numericAmount <= 0) {
                                    setErrors((prev) => ({
                                      ...prev,
                                      amount: "Vui lòng nhập số tiền chi tiêu trước khi chia theo món.",
                                    }));
                                    return;
                                  }
                                  setCurrentStep(2);
                                }}
                                className="h-9 px-4 rounded-xl bg-cerulean text-white hover:bg-baltic-blue text-xs font-semibold shadow-xs cursor-pointer transition-colors"
                              >
                                Thiết lập món
                              </button>
                            </div>
                          )}
                          {errors.participants && (
                            <p className="text-xs font-semibold text-functional-negative">
                              {errors.participants}
                            </p>
                          )}
                        </div>
                      ) : (
                        /* Avatar Toggle Grid cho Chia đều */
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {activeMembers.map((member) => {
                            const isSelected = safeParticipantMemberIds.includes(member.id);
                            const sharePercent =
                              safeParticipantMemberIds.length > 0 && isSelected
                                ? (100 / safeParticipantMemberIds.length).toFixed(1)
                                : "0";

                            return (
                              <button
                                key={member.id}
                                type="button"
                                onClick={() => toggleParticipant(member.id)}
                                className={`flex flex-col items-center p-2.5 rounded-xl border transition-all text-center cursor-pointer relative ${isSelected
                                  ? "bg-hover-row dark:bg-[#1E293B] border-cerulean dark:border-sky-400 shadow-xs"
                                  : "bg-white dark:bg-[#1E293B]/60 border-border-hairline dark:border-[#2E3C54] opacity-65 hover:opacity-100"
                                  }`}
                              >
                                <div className="relative">
                                  <div className="w-9 h-9 rounded-full bg-surface-container dark:bg-[#141C2E] text-yale-blue dark:text-slate-200 font-bold text-xs flex items-center justify-center border border-border-hairline dark:border-[#2E3C54]">
                                    {member.avatarUrl ? (
                                      <Image
                                        src={member.avatarUrl}
                                        alt={member.name}
                                        width={36}
                                        height={36}
                                        className="rounded-full object-cover"
                                      />
                                    ) : (
                                      member.name.slice(0, 1)
                                    )}
                                  </div>
                                  {isSelected && (
                                    <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-functional-positive text-white flex items-center justify-center shadow-xs">
                                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                                    </span>
                                  )}
                                </div>

                                <span className="mt-1 text-xs font-bold text-yale-blue truncate w-full">
                                  {member.name}
                                </span>
                                {member.isNoAccount && (
                                  <span className="text-[10px] text-functional-warning font-semibold">
                                    {LABELS.MEMBER.NO_ACCOUNT_SHORT}
                                  </span>
                                )}
                                <span className="text-[10px] text-text-muted font-medium mt-0.5">
                                  {sharePercent}%
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {splitMethod === "EQUAL" && errors.participants && (
                        <p className="text-xs font-semibold text-functional-negative">
                          {errors.participants}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* RIGHT COLUMN: STICKY LIVE BREAKDOWN & DROPZONE (5 cols) */}
                  <div className="lg:col-span-5 flex flex-col gap-4 sticky top-0">
                    {/* Card 1: LIVE BREAKDOWN "Mỗi người trả" */}
                    <div className="bg-surface-card dark:bg-[#141C2E] rounded-2xl p-4 border border-border-hairline dark:border-[#1E2A42] shadow-sm flex flex-col gap-3">
                      <div className="flex items-center justify-between pb-2.5 border-b border-border-hairline dark:border-[#1E2A42]">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs sm:text-sm font-bold text-yale-blue dark:text-white">
                            Mỗi người trả
                          </span>
                        </div>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-lime-cream dark:bg-sky-950/60 font-bold text-yale-blue dark:text-sky-300">
                          {splitMethod === "ITEMIZED"
                            ? `Theo món ${computedShares.length} người`
                            : `Chia đều ${safeParticipantMemberIds.length} người`}
                        </span>
                      </div>

                      {/* Per Member Breakdown List */}
                      <div className="flex flex-col divide-y divide-border-hairline/60 dark:divide-[#1E2A42] max-h-[190px] overflow-y-auto">
                        {computedShares.length > 0 ? (
                          computedShares.map((share) => {
                            const member = activeMembers.find((m) => m.id === share.memberId);
                            if (!member) return null;

                            return (
                              <div
                                key={share.memberId}
                                className="py-2 flex items-center justify-between px-1"
                              >
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-full bg-surface-container dark:bg-[#1E293B] text-yale-blue dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0">
                                    {member.name.slice(0, 1)}
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold text-yale-blue dark:text-slate-100 truncate max-w-[120px]">
                                      {member.name}
                                    </span>
                                    <span className="text-[10px] text-text-muted dark:text-slate-400">
                                      {member.id === safePaidByMemberId ? "Người trả" : "Thành viên"}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs sm:text-sm font-bold text-yale-blue dark:text-white tabular-nums">
                                    {formatMoney(share.amount)}
                                  </span>
                                  {share.hasRemainderExtra && (
                                    <span
                                      className="w-4 h-4 rounded-full bg-cerulean/15 dark:bg-sky-500/20 text-cerulean dark:text-sky-400 flex items-center justify-center text-[10px] font-bold cursor-help"
                                      title="Nhận +1 ₫ lẻ do phép chia nguyên có phần dư"
                                    >
                                      i
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="py-5 px-3 text-center flex flex-col items-center justify-center gap-1">
                            <p className="text-xs text-text-muted dark:text-slate-400">
                              {splitMethod === "ITEMIZED"
                                ? "Chưa hoàn tất thiết lập món. Bấm 'Thiết lập món' để phân bổ."
                                : safeParticipantMemberIds.length === 0
                                  ? "Chưa chọn người tham gia chia tiền."
                                  : "Nhập số tiền để xem tạm tính phần chia mỗi người."}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Invariant check verification box */}
                      <div className="p-2.5 rounded-xl bg-hover-row dark:bg-[#1E293B] border border-border-hairline dark:border-[#1E2A42] flex flex-col gap-1 text-xs">
                        <div className="flex items-center justify-between font-bold text-yale-blue dark:text-white">
                          <span>Tổng phân bổ:</span>
                          <span className="text-cerulean dark:text-sky-400 tabular-nums">
                            {numericAmount > 0 && Number.isSafeInteger(numericAmount)
                              ? formatMoney(numericAmount)
                              : "0 ₫"}
                          </span>
                        </div>
                        <p className="text-[11px] text-text-muted leading-relaxed flex items-start gap-1 mt-0.5">
                          <Info className="w-3.5 h-3.5 text-tropical-teal shrink-0 mt-0.5" />
                          <span>
                            Chia nguyên an toàn VND. Bất biến tổng chia luôn khớp 100% hóa đơn.
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Card 2: HÓA ĐƠN DROPZONE */}
                    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-3.5 border-2 border-dashed border-slate-300 dark:border-slate-600 flex flex-col items-center justify-center text-center relative hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors group">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={isUploadingReceipt || isSubmitting}
                        onChange={handleReceiptFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed z-10"
                      />

                      {isUploadingReceipt ? (
                        <div className="flex flex-col items-center gap-2 py-2">
                          <Loader2 className="w-5 h-5 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
                          <span className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                            Đang tải ảnh hóa đơn lên máy chủ...
                          </span>
                        </div>
                      ) : receiptUrl ? (
                        <div className="flex flex-col items-center gap-1.5 w-full">
                          <div className="relative w-full h-20 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-black/5">
                            <Image
                              src={receiptUrl}
                              alt="Ảnh hóa đơn đã chọn"
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          </div>
                          <span className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                            Đã lưu ảnh hóa đơn
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReceiptUrl(null);
                              setReceiptUploadError(null);
                            }}
                            className="text-[11px] text-rose-500 hover:underline cursor-pointer z-20"
                          >
                            Xóa ảnh
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-700 text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center shadow-xs mb-1 group-hover:scale-105 transition-transform">
                            <Upload className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            Đính kèm hóa đơn (Tùy chọn)
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Hỗ trợ JPG, PNG, WebP tối đa 5MB
                          </span>
                        </>
                      )}

                      {receiptUploadError && (
                        <div className="mt-2 p-2 rounded-lg bg-functional-negative/10 border border-functional-negative/20 text-functional-negative text-xs flex items-start gap-1.5 text-left w-full z-20">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span className="leading-tight">{receiptUploadError}</span>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={isSubmitting || isUploadingReceipt}
                        className="w-full h-11 bg-cerulean hover:bg-baltic-blue disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                      >
                        {isUploadingReceipt ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Đang tải ảnh...</span>
                          </>
                        ) : isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Đang lưu...</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-4 h-4 stroke-[2.5]" />
                            <span>{initialExpense ? "Lưu thay đổi khoản chi" : "Lưu khoản chi"}</span>
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-2">
                        {initialExpense && onDeleteExpense && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => onDeleteExpense(initialExpense.id)}
                            className="flex-1 h-9 bg-functional-negative/10 hover:bg-functional-negative/20 disabled:opacity-50 text-functional-negative font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa khoản chi</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={onClose}
                          className="flex-1 h-9 bg-transparent hover:bg-hover-row disabled:opacity-50 text-text-muted hover:text-yale-blue font-semibold text-xs rounded-xl transition-all flex items-center justify-center cursor-pointer"
                        >
                          Hủy bỏ
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            </>
          ) : (
            <div className="overflow-y-auto flex-1">
              <TripItemizedSplitView
                onBackToStep1={() => setCurrentStep(1)}
                onSaveItemizedSplit={(data) => {
                  setItemizedItems(data.items);
                  setItemizedSurcharge(data.surcharge);
                  const pSet = new Set<string>();
                  data.items.forEach((it) => it.assignedMemberIds.forEach((id) => pSet.add(id)));
                  setParticipantMemberIds(Array.from(pSet));
                  setCurrentStep(1);
                }}
                expenseTitle={title || "Khoản chi mới"}
                totalAmount={numericAmount}
                locationName={location}
                receiptImageUrl={receiptUrl || undefined}
                tripMembers={activeMembers}
                initialItems={itemizedItems}
                initialSurcharge={itemizedSurcharge}
              />
            </div>
          )}
        </div>
      </div>

      {/* MODAL BẢN ĐỒ CHỌN ĐỊA ĐIỂM (TƯƠNG TỰ NHƯ TRONG LỊCH TRÌNH) */}
      <Modal
        isOpen={isMapPickerOpen}
        onClose={() => setIsMapPickerOpen(false)}
        title="Chọn địa điểm gắn với khoản chi"
        description="Bấm chọn địa điểm từ lịch trình, điểm gợi ý phổ biến, hoặc bấm trực tiếp vị trí bất kỳ trên bản đồ để ghim."
        maxWidth="xl"
        className="max-h-[calc(100vh-2rem)] overflow-y-auto p-4 sm:p-6 z-[120]"
      >
        <div className="space-y-4">
          {/* Lựa chọn nhanh từ Lịch trình hoặc Gợi ý */}
          {modalSuggestedSpots.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold text-yale-blue flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cerulean" />
                <span>Điểm trong lịch trình & Gợi ý phổ biến ({modalSuggestedSpots.length})</span>
              </p>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
                {modalSuggestedSpots.map((spot) => {
                  const isCurrent =
                    tempCoords &&
                    Math.abs(tempCoords.lat - spot.latitude) < 0.0001 &&
                    Math.abs(tempCoords.lng - spot.longitude) < 0.0001;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => handleSelectSpotFromMap(spot)}
                      className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${isCurrent
                        ? "bg-cerulean text-white border-cerulean shadow-xs"
                        : "bg-surface-card hover:bg-hover-row border-border-hairline text-yale-blue"
                        }`}
                    >
                      <MapPin className={`w-3.5 h-3.5 ${isCurrent ? "text-white" : "text-cerulean"}`} />
                      <span className="truncate max-w-[140px]">{spot.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bản đồ tương tác */}
          <div className="relative isolate z-0 overflow-hidden rounded-xl border border-divider-border bg-surface-card shadow-xs">
            <div className="absolute left-2.5 top-2.5 z-10 flex items-center gap-1.5 rounded-lg border border-divider-border bg-white/95 dark:bg-[#141C2E]/95 px-2.5 py-1.5 text-xs font-semibold text-yale-blue shadow-2xs backdrop-blur-xs">
              <MousePointer2 className="h-3.5 w-3.5 text-cerulean" />
              <span>Bấm vị trí bất kỳ trên bản đồ để ghim địa điểm</span>
            </div>
            <InteractiveMap
              points={modalMapPoints}
              center={tempCoords ? [tempCoords.lat, tempCoords.lng] : defaultCenter}
              zoom={13}
              showRoute={false}
              className="h-64 sm:h-80 w-full"
              onMapClick={handleMapClickInModal}
              onSelectPoint={(pt) => {
                setTempCoords({ lat: pt.latitude, lng: pt.longitude });
                setTempPlaceName(pt.title);
                setTempAddress(pt.address || "");
                const matched = effectiveItineraryItems.find((it) => it.id === pt.id || it.placeName === pt.title);
                setSelectedPointItineraryId(matched?.id);
              }}
            />
          </div>

          {/* Hộp xác nhận điểm đã chọn */}
          {tempCoords && (
            <div className="p-3.5 rounded-xl bg-lime-cream/40 border border-emerald/40 flex items-center justify-between gap-3 flex-wrap animate-fadeIn">
              <div className="flex items-center gap-2 text-xs font-semibold text-yale-blue min-w-0">
                <Check className="w-4 h-4 text-emerald shrink-0" />
                <div className="truncate">
                  <span>Đã chọn: </span>
                  <strong className="text-cerulean">{tempPlaceName || "Vị trí đã ghim"}</strong>
                  <span className="text-text-muted text-[11px] ml-1">
                    ({tempCoords.lat.toFixed(4)}, {tempCoords.lng.toFixed(4)})
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMapPickerOpen(false)}
                  className="px-3 py-1.5 rounded-lg hover:bg-hover-row text-text-muted text-xs font-semibold transition-colors cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleConfirmMapSelection}
                  className="px-4 py-2 rounded-xl bg-cerulean hover:bg-baltic-blue text-white text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Xác nhận điểm này</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
