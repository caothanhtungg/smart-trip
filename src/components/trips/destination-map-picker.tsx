'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MapPin,
  MousePointer2,
  X,
  Loader2,
  Check,
} from 'lucide-react';
import InteractiveMap, { MapPoint } from '@/components/map/InteractiveMap';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { searchPlaces, reverseGeocodePlace, PlaceSearchResult } from '@/lib/geo/nominatim';
import {
  normalizeText,
  resolveHumanReadableDestinationFromCoords,
  resolveStrictDestinationKey,
} from '@/lib/geo/destination-spots';
import {
  getDestinationPhoto,
  POPULAR_DISCOVERY_DESTINATIONS,
} from '@/lib/geo/destination-photos';
import { cn } from '@/lib/utils';

export interface PopularChip {
  id: string;
  name: string;
  icon: string;
  province?: string;
  lat: number;
  lng: number;
}

export const POPULAR_DESTINATION_CHIPS: PopularChip[] = [
  { id: 'da-lat', name: 'Đà Lạt', icon: '🌸', province: 'Lâm Đồng', lat: 11.9404, lng: 108.4583 },
  { id: 'phu-quoc', name: 'Phú Quốc', icon: '🏖️', province: 'Kiên Giang', lat: 10.2899, lng: 103.984 },
  { id: 'da-nang', name: 'Đà Nẵng', icon: '🌉', province: 'Đà Nẵng', lat: 16.0544, lng: 108.2022 },
  { id: 'hue', name: 'TP. Huế', icon: '🏯', province: 'Thừa Thiên Huế', lat: 16.4637, lng: 107.5909 },
  { id: 'hoi-an', name: 'Hội An', icon: '🏮', province: 'Quảng Nam', lat: 15.8801, lng: 108.338 },
  { id: 'sa-pa', name: 'Sa Pa', icon: '⛰️', province: 'Lào Cai', lat: 22.3364, lng: 103.8438 },
  { id: 'ha-long', name: 'Vịnh Hạ Long', icon: '⛵', province: 'Quảng Ninh', lat: 20.9101, lng: 107.1839 },
  { id: 'ha-giang', name: 'Hà Giang', icon: '🌾', province: 'Hà Giang', lat: 23.2764, lng: 105.3639 },
  { id: 'ninh-binh', name: 'Ninh Bình', icon: '🏰', province: 'Ninh Bình', lat: 20.2506, lng: 105.9745 },
  { id: 'nha-trang', name: 'Nha Trang', icon: '🌊', province: 'Khánh Hòa', lat: 12.2388, lng: 109.1967 },
];

const POPULAR_DESTINATION_POINTS: MapPoint[] = [
  { id: 'da-lat', title: 'Đà Lạt', address: 'Lâm Đồng', latitude: 11.9404, longitude: 108.4583 },
  { id: 'hue', title: 'TP. Huế', address: 'Thừa Thiên Huế', latitude: 16.4637, longitude: 107.5909 },
  { id: 'ha-long', title: 'Vịnh Hạ Long', address: 'Quảng Ninh', latitude: 20.9101, longitude: 107.1839 },
  { id: 'hoi-an', title: 'Phố cổ Hội An', address: 'Quảng Nam', latitude: 15.8801, longitude: 108.338 },
  { id: 'phu-quoc', title: 'Phú Quốc', address: 'Kiên Giang', latitude: 10.2899, longitude: 103.984 },
  { id: 'sa-pa', title: 'Sa Pa', address: 'Lào Cai', latitude: 22.3364, longitude: 103.8438 },
  { id: 'ha-giang', title: 'Hà Giang', address: 'Hà Giang', latitude: 23.2764, longitude: 105.3639 },
  { id: 'nha-trang', title: 'Nha Trang', address: 'Khánh Hòa', latitude: 12.2388, longitude: 109.1967 },
];

export function formatCustomDestinationCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

export function resolveDestinationMetadata(destination: string) {
  if (!destination || !destination.trim()) return null;

  const trimmed = destination.trim();
  const normalized = trimmed.toLowerCase();

  // 1. Tọa độ bản đồ: vd "11.9404, 108.4583"
  const isCoords = /^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(trimmed);
  if (isCoords) {
    const photo = getDestinationPhoto('Việt Nam');
    return {
      displayName: `Tọa độ: ${trimmed}`,
      province: 'Điểm ghim bản đồ',
      badge: 'Vị trí tùy chọn',
      photoUrl: photo.url,
      caption: 'Tọa độ vị trí được chọn trực tiếp trên bản đồ',
      isCoords: true,
    };
  }

  // 2. Tìm trong danh sách danh lam thắng cảnh nổi bật
  const matchedDiscovery = POPULAR_DISCOVERY_DESTINATIONS.find((d) => {
    const dNorm = d.name.toLowerCase();
    const pNorm = d.province.toLowerCase();
    return (
      dNorm.includes(normalized) ||
      normalized.includes(dNorm) ||
      normalized.includes(d.id) ||
      (d.province && normalized.includes(pNorm))
    );
  });

  if (matchedDiscovery) {
    return {
      displayName: matchedDiscovery.name,
      province: matchedDiscovery.province,
      badge: matchedDiscovery.badge,
      photoUrl: matchedDiscovery.photo.url,
      caption: matchedDiscovery.photo.caption,
      isCoords: false,
    };
  }

  // 3. Tìm trong chips phổ biến
  const matchedChip = POPULAR_DESTINATION_CHIPS.find(
    (c) => c.name.toLowerCase() === normalized || normalized.includes(c.name.toLowerCase())
  );
  if (matchedChip) {
    const photo = getDestinationPhoto(matchedChip.name);
    return {
      displayName: matchedChip.name,
      province: matchedChip.province,
      badge: 'Điểm đến nổi bật',
      photoUrl: photo.url,
      caption: photo.caption,
      isCoords: false,
    };
  }

  // 4. Fallback tra cứu kho ảnh theo từ khóa
  const photo = getDestinationPhoto(trimmed);
  return {
    displayName: trimmed,
    province: undefined,
    badge: photo.tags[0] || 'Điểm đến du lịch',
    photoUrl: photo.url,
    caption: photo.caption,
    isCoords: false,
  };
}

interface DestinationMapPickerProps {
  value: string;
  onChange: (value: string) => void;
  onSelectPlace?: (place: PlaceSearchResult) => void;
  error?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  inputId?: string;
}

export function DestinationMapPicker({
  value,
  onChange,
  onSelectPlace,
  error,
  inputRef,
  inputId = 'trip-destination',
}: DestinationMapPickerProps) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isReversingMapClick, setIsReversingMapClick] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [selectedCoord, setSelectedCoord] = useState<{ lat: number; lng: number } | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const localInputRef = useRef<HTMLInputElement>(null);
  const reverseReqIdRef = useRef(0);
  const effectiveInputRef = inputRef || localInputRef;

  // Đồng bộ query khi prop value thay đổi từ ngoài
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setQuery(value);
  }

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Gợi ý địa phương (không phân biệt dấu) hoặc danh sách nổi bật khi ô trống
  const localSuggestions = useMemo(() => {
    const qNorm = normalizeText(query);
    if (!qNorm) {
      return POPULAR_DESTINATION_CHIPS.slice(0, 6).map((c) => ({
        id: `chip-${c.id}`,
        name: c.name,
        province: c.province,
        badge: 'Phổ biến',
        lat: c.lat,
        lng: c.lng,
      }));
    }

    const matches: Array<{
      id: string;
      name: string;
      province?: string;
      badge: string;
      lat: number;
      lng: number;
    }> = [];

    // Tìm trong danh lam thắng cảnh (không phân biệt dấu)
    for (const d of POPULAR_DISCOVERY_DESTINATIONS) {
      const nameNorm = normalizeText(d.name);
      const provNorm = normalizeText(d.province);
      const badgeNorm = normalizeText(d.badge);
      if (nameNorm.includes(qNorm) || provNorm.includes(qNorm) || badgeNorm.includes(qNorm)) {
        matches.push({
          id: `discovery-${d.id}`,
          name: d.name,
          province: d.province,
          badge: d.badge,
          lat: d.coordinates[0],
          lng: d.coordinates[1],
        });
      }
    }

    // Tìm trong danh sách phổ biến
    for (const c of POPULAR_DESTINATION_CHIPS) {
      const nameNorm = normalizeText(c.name);
      const provNorm = c.province ? normalizeText(c.province) : '';
      if (
        (nameNorm.includes(qNorm) || (provNorm && provNorm.includes(qNorm))) &&
        !matches.some((m) => normalizeText(m.name).includes(nameNorm))
      ) {
        matches.push({
          id: `chip-${c.id}`,
          name: c.name,
          province: c.province,
          badge: 'Nổi bật',
          lat: c.lat,
          lng: c.lng,
        });
      }
    }

    return matches.slice(0, 6);
  }, [query]);

  // Tìm kiếm địa điểm trực tuyến qua Nominatim (debounce 400ms)
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      const timer = setTimeout(() => {
        setResults([]);
        setIsLoading(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const places = await searchPlaces(query);
        setResults(places);
      } finally {
        setIsLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query]);

  // Kết hợp gợi ý địa phương và kết quả tìm kiếm
  const combinedSuggestions = useMemo(() => {
    const list: Array<{
      id: string;
      name: string;
      subtitle: string;
      badge?: string;
      lat: number;
      lng: number;
    }> = [];

    for (const item of localSuggestions) {
      list.push({
        id: item.id,
        name: item.name,
        subtitle: item.province ? `Tỉnh ${item.province}` : 'Điểm du lịch Việt Nam',
        badge: item.badge,
        lat: item.lat,
        lng: item.lng,
      });
    }

    for (const place of results) {
      if (!list.some((existing) => existing.name.toLowerCase() === place.name.toLowerCase())) {
        list.push({
          id: place.id,
          name: place.name,
          subtitle: place.address,
          badge: 'Địa chỉ',
          lat: place.lat,
          lng: place.lng,
        });
      }
    }

    return list.slice(0, 6);
  }, [localSuggestions, results]);

  const handleSelect = (place: { id: string; name: string; subtitle?: string; lat: number; lng: number }) => {
    onChange(place.name);
    setQuery(place.name);
    setSelectedCoord({ lat: place.lat, lng: place.lng });
    setIsOpen(false);
    setIsMapOpen(false);
    setHighlightedIndex(-1);
    onSelectPlace?.({
      id: place.id,
      name: place.name,
      address: place.subtitle || '',
      lat: place.lat,
      lng: place.lng,
    });
  };

  const handleMapClick = async (lat: number, lng: number) => {
    const requestId = ++reverseReqIdRef.current;
    const offlineReadable = resolveHumanReadableDestinationFromCoords(lat, lng);
    const immediateValue = offlineReadable || formatCustomDestinationCoordinates(lat, lng);

    setSelectedCoord({ lat, lng });
    onChange(immediateValue);
    setQuery(immediateValue);
    setIsReversingMapClick(true);

    try {
      const reversed = await reverseGeocodePlace(lat, lng);
      if (requestId !== reverseReqIdRef.current) return;

      if (reversed?.displayLabel) {
        onChange(reversed.displayLabel);
        setQuery(reversed.displayLabel);
      }
    } finally {
      if (requestId === reverseReqIdRef.current) {
        setIsReversingMapClick(false);
      }
    }
  };

  const handleSelectMapPoint = (point: MapPoint) => {
    reverseReqIdRef.current++;
    setIsReversingMapClick(false);
    handleSelect({
      id: point.id,
      name: point.title,
      subtitle: point.address || '',
      lat: point.latitude,
      lng: point.longitude,
    });
  };

  // Xóa sạch ô nhập và mở gợi ý phổ biến để người dùng chọn ngay
  const handleClear = () => {
    reverseReqIdRef.current++;
    setIsReversingMapClick(false);
    onChange('');
    setQuery('');
    setSelectedCoord(null);
    setResults([]);
    setIsOpen(true);
    setHighlightedIndex(-1);
    effectiveInputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const activeList =
      combinedSuggestions.length > 0
        ? combinedSuggestions
        : POPULAR_DESTINATION_CHIPS.slice(0, 6).map((c) => ({
            id: c.id,
            name: c.name,
            subtitle: c.province ? `Tỉnh ${c.province}` : 'Điểm du lịch Việt Nam',
            badge: 'Phổ biến',
            lat: c.lat,
            lng: c.lng,
          }));

    if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    if (!isOpen || activeList.length === 0) {
      if (e.key === 'ArrowDown' && activeList.length > 0) {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % activeList.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? activeList.length - 1 : prev - 1));
    } else if (e.key === 'Enter') {
      if (highlightedIndex >= 0 && highlightedIndex < activeList.length) {
        e.preventDefault();
        handleSelect(activeList[highlightedIndex]);
      }
    }
  };

  // Thông tin bổ sung cho điểm đến đã nhập/chọn
  const selectedMeta = useMemo(() => {
    return resolveDestinationMetadata(value);
  }, [value]);

  const isMatchedSupportedRegion = useMemo(() => {
    return resolveStrictDestinationKey(value, null) !== null;
  }, [value]);

  const displayedSuggestions = useMemo(() => {
    if (combinedSuggestions.length > 0) {
      return { items: combinedSuggestions, isFallbackPopular: false };
    }
    return {
      items: POPULAR_DESTINATION_CHIPS.slice(0, 6).map((c) => ({
        id: c.id,
        name: c.name,
        subtitle: c.province ? `Tỉnh ${c.province}` : 'Điểm du lịch Việt Nam',
        badge: 'Phổ biến',
        lat: c.lat,
        lng: c.lng,
      })),
      isFallbackPopular: query.trim().length > 0,
    };
  }, [combinedSuggestions, query]);

  const mapPoints: MapPoint[] = selectedCoord
    ? [
      {
        id: 'selected-dest',
        title: value || 'Điểm đến đã chọn',
        latitude: selectedCoord.lat,
        longitude: selectedCoord.lng,
        sortOrder: 0,
      },
    ]
    : POPULAR_DESTINATION_POINTS;

  return (
    <div ref={containerRef} className="flex flex-col gap-2">
      {/* Hàng điều khiển chính: Ô nhập điểm đến & Nút Chọn trên bản đồ */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ocean-mist pointer-events-none" />
          <input
            ref={effectiveInputRef}
            id={inputId}
            type="text"
            role="combobox"
            maxLength={150}
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              onChange(val);
              setIsOpen(true);
              setHighlightedIndex(-1);
            }}
            onFocus={() => {
              setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Nhập thành phố, địa danh (vd: Đà Lạt, Huế, Sa Pa...)"
            className={cn(
              'w-full h-12 pl-10 pr-10 rounded-xl bg-white dark:bg-[#1E293B] text-yale-blue dark:text-slate-100 font-medium text-sm sm:text-base border shadow-2xs transition-all duration-150 outline-none placeholder:text-text-muted/60 dark:placeholder:text-slate-500',
              error
                ? 'border-functional-negative ring-2 ring-functional-negative/20'
                : 'border-border-hairline dark:border-[#2E3C54] focus:border-cerulean dark:focus:border-sky-400 focus:ring-3 focus:ring-ocean-mist/30 dark:focus:ring-sky-500/20'
            )}
            aria-autocomplete="list"
            aria-expanded={isOpen && displayedSuggestions.items.length > 0}
            aria-controls={`${inputId}-suggestions-list`}
          />

          {isLoading ? (
            <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-cerulean dark:text-sky-400 animate-spin" />
          ) : query ? (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-text-muted dark:text-slate-400 hover:text-functional-negative hover:bg-functional-negative/10 transition-colors cursor-pointer"
              title="Xóa điểm đến"
              aria-label="Xóa điểm đến"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}

          {/* Dropdown gợi ý địa danh khi người dùng gõ hoặc mở danh sách */}
          {isOpen && displayedSuggestions.items.length > 0 && (
            <div
              id={`${inputId}-suggestions-list`}
              role="listbox"
              className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-[#1E293B] rounded-xl shadow-lg border border-border-hairline dark:border-[#2E3C54] z-[80] overflow-hidden divide-y divide-border-hairline/60 dark:divide-[#2E3C54] max-h-64 overflow-y-auto"
            >
              <div className="px-3.5 py-2 bg-hover-row/60 dark:bg-[#141C2E] flex items-center justify-between gap-2 text-[11px] font-semibold text-text-muted dark:text-slate-400">
                <span className="flex items-center gap-1.5 truncate">
                  <MapPin className="w-3 h-3 text-ocean-mist dark:text-sky-400 shrink-0" />
                  <span className="truncate">
                    {displayedSuggestions.isFallbackPopular
                      ? `Không thấy "${query.trim()}" — chọn gợi ý phổ biến:`
                      : query.trim()
                        ? 'Gợi ý địa điểm phù hợp'
                        : 'Điểm đến phổ biến tại Việt Nam'}
                  </span>
                </span>
                <span className="hidden sm:inline shrink-0">↑ ↓ Enter</span>
              </div>

              {displayedSuggestions.items.map((place, idx) => {
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={`${place.id}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isHighlighted}
                    onClick={() => handleSelect(place)}
                    className={cn(
                      'w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer',
                      isHighlighted ? 'bg-lime-cream/40 dark:bg-[#2A3B52]' : 'hover:bg-hover-row dark:hover:bg-[#243048]'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-hover-row dark:bg-[#141C2E] flex items-center justify-center shrink-0 text-cerulean dark:text-sky-400">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold text-yale-blue dark:text-slate-100 truncate">
                          {place.name}
                        </span>
                        <span className="text-xs text-text-muted dark:text-slate-400 truncate">
                          {place.subtitle}
                        </span>
                      </div>
                    </div>

                    {place.badge && (
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-hover-row dark:bg-[#141C2E] text-cerulean dark:text-sky-300 border border-transparent dark:border-[#2E3C54] shrink-0">
                        {place.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Nút Chọn trên bản đồ */}
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setIsOpen(false);
            setIsMapOpen(true);
          }}
          className="h-12 px-3.5 sm:px-4 rounded-xl border-border-hairline dark:border-[#2E3C54] hover:border-cerulean dark:hover:border-sky-400 text-yale-blue dark:text-slate-200 hover:text-cerulean dark:hover:text-sky-300 flex items-center gap-2 shrink-0 font-semibold text-sm bg-white dark:bg-[#1E293B] shadow-2xs"
          aria-haspopup="dialog"
          aria-expanded={isMapOpen}
        >
          <MapPin className="h-4 w-4 text-cerulean dark:text-sky-400" aria-hidden="true" />
          <span className="hidden sm:inline">Chọn trên bản đồ</span>
          <span className="sm:hidden">Bản đồ</span>
        </Button>
      </div>

      {/* Thông tin xác nhận hoặc gợi ý nhẹ khi chưa khớp địa danh hỗ trợ */}
      {value && value.trim().length > 0 && selectedMeta ? (
        isMatchedSupportedRegion ? (
          <div className="flex items-center gap-1.5 text-xs text-text-muted dark:text-slate-400 px-1 flex-wrap">
            <span className="inline-flex items-center gap-1 font-semibold text-emerald dark:text-emerald-400">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{selectedMeta.displayName}</span>
            </span>
            {selectedMeta.province && !selectedMeta.displayName.includes(selectedMeta.province) && (
              <span>• {selectedMeta.province}</span>
            )}
            <span className="text-text-muted/80 dark:text-slate-500">
              · Đồng bộ gợi ý lịch trình &amp; bản đồ
            </span>
          </div>
        ) : !isLoading && value.trim().length >= 2 ? (
          <p className="text-xs text-text-muted dark:text-slate-400 px-1">
            Chưa nhận diện địa danh trong bộ gợi ý lịch trình — bạn có thể chọn từ danh sách hoặc bấm <strong className="font-semibold text-yale-blue dark:text-slate-200">Chọn trên bản đồ</strong>.
          </p>
        ) : null
      ) : null}

      {/* Modal bản đồ chọn vị trí */}
      <Modal
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        title="Chọn điểm đến trên bản đồ"
        description="Bấm chọn địa danh phổ biến hoặc chấm bất kỳ vị trí nào trên bản đồ để tự động nhận tên địa điểm."
        maxWidth="xl"
        zIndexClassName="z-[120]"
        className="max-h-[calc(100vh-2rem)] overflow-y-auto p-4 sm:p-6"
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold text-yale-blue dark:text-slate-200 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-ocean-mist dark:text-sky-400" />
              Địa danh du lịch nổi bật
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {POPULAR_DESTINATION_POINTS.map((point) => (
                <button
                  key={point.id}
                  type="button"
                  onClick={() => handleSelectMapPoint(point)}
                  className="flex min-h-11 items-center gap-2 rounded-xl border border-divider-border dark:border-[#2E3C54] bg-surface-card dark:bg-[#1E293B] px-3 text-left text-sm font-semibold text-yale-blue dark:text-slate-100 transition-colors hover:border-ocean-mist dark:hover:border-sky-400 hover:bg-lime-cream/40 dark:hover:bg-[#283952] focus:outline-none focus:ring-3 focus:ring-ocean-mist/30 cursor-pointer"
                >
                  <MapPin className="h-4 w-4 shrink-0 text-cerulean dark:text-sky-400" aria-hidden="true" />
                  <span className="truncate">{point.title}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="relative isolate z-0 overflow-hidden rounded-xl border border-divider-border dark:border-[#24344F] bg-surface-card shadow-xs">
            <div className="absolute left-2.5 top-2.5 z-10 flex items-center gap-1.5 rounded-lg border border-divider-border dark:border-[#2E3C54] bg-white/95 dark:bg-[#141C2E]/95 px-2.5 py-1.5 text-xs font-semibold text-yale-blue dark:text-white shadow-2xs backdrop-blur-xs">
              <MousePointer2 className="h-3.5 w-3.5 text-cerulean dark:text-sky-400" aria-hidden="true" />
              <span>{selectedCoord ? 'Bấm để đổi vị trí khác' : 'Bấm một vị trí bất kỳ trên bản đồ'}</span>
            </div>
            <InteractiveMap
              points={mapPoints}
              center={selectedCoord ? [selectedCoord.lat, selectedCoord.lng] : [16.0471, 108.2068]}
              zoom={selectedCoord ? 13 : 6}
              showRoute={false}
              className="h-64 w-full sm:h-80"
              onMapClick={handleMapClick}
              onSelectPoint={handleSelectMapPoint}
            />
          </div>

          {selectedCoord && (
            <div className="p-3 rounded-xl bg-lime-cream/30 dark:bg-emerald-950/40 border border-emerald/30 dark:border-emerald-500/30 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-semibold text-yale-blue dark:text-emerald-200 min-w-0">
                {isReversingMapClick ? (
                  <Loader2 className="w-4 h-4 text-cerulean dark:text-sky-400 animate-spin shrink-0" />
                ) : (
                  <Check className="w-4 h-4 text-emerald dark:text-emerald-400 shrink-0" />
                )}
                <span className="truncate">
                  {isReversingMapClick
                    ? `Đang xác định tên địa điểm (${value})...`
                    : `Đã chọn: ${value || formatCustomDestinationCoordinates(selectedCoord.lat, selectedCoord.lng)}`}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => setIsMapOpen(false)}
                className="bg-cerulean text-white hover:bg-baltic-blue text-xs h-8 px-3 shrink-0"
              >
                Xác nhận vị trí
              </Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
