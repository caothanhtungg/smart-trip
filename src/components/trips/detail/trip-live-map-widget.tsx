'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Navigation,
  MapPin,
  Loader2,
  Fuel,
  Wrench,
  Clock,
  ChevronDown,
  ChevronUp,
  Hotel,
  UtensilsCrossed,
  Layers,
  ArrowRight,
  Route,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import InteractiveMap, { MapPoint } from '@/components/map/InteractiveMap';
import { TravelModeToggle } from '@/components/map/TravelModeToggle';
import { TripDetailData, ItineraryItem } from '@/types/trip';
import { calculateNavigationStatus, findNearbyRoadsidePois } from '@/lib/geo/roadside-service';
import {
  estimateTravelTimeMinutes,
  formatDistance,
  formatTravelTime,
} from '@/lib/geo/roadside-format';
import { getDestinationCoordinates, resolveItemCoordinates } from '@/lib/geo/destination-coords';
import { fetchRoadRoute, hydratePoisWithRoadDistances } from '@/lib/geo/routing-client';
import type { RoadRouteResult } from '@/lib/geo/routing-types';
import { useTravelMode } from '@/lib/geo/use-travel-mode';
import { RoadsidePoi, RoadsidePoiType } from '@/lib/types/roadside';
import { formatShortDayMonth, selectLiveOverviewStops } from '@/lib/itinerary/live-overview';
import { ItemTimeStatus } from '@/lib/itinerary/date';
import RoadsidePoiList from './RoadsidePoiList';
import Link from 'next/link';

interface TripLiveMapWidgetProps {
  trip: TripDetailData;
  itineraryItems?: ItineraryItem[];
}

interface SynchronizedStop {
  item: ItineraryItem;
  timeStatus: ItemTimeStatus;
  point: MapPoint | null;
  markerOrder: number | null;
}

export function TripLiveMapWidget({ trip, itineraryItems = [] }: TripLiveMapWidgetProps) {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [showRoadsideList, setShowRoadsideList] = useState(false);
  const [poiCategoryFilter, setPoiCategoryFilter] = useState<'all' | RoadsidePoiType>('all');
  const [travelMode, setTravelMode] = useTravelMode();
  const [roadRouteState, setRoadRouteState] = useState<{
    key: string;
    result: RoadRouteResult;
  } | null>(null);
  const [loadingRouteKey, setLoadingRouteKey] = useState<string | null>(null);
  const [hydratedPoisState, setHydratedPoisState] = useState<{
    key: string;
    pois: RoadsidePoi[];
  } | null>(null);
  // Resolve local browser time on mount (and refresh every 60s) without SSR hydration drift
  const [referenceDate, setReferenceDate] = useState<Date | null>(null);

  useEffect(() => {
    const syncClock = () => setReferenceDate(new Date());
    const initTimer = setTimeout(syncClock, 0);
    const interval = setInterval(syncClock, 60_000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const liveSelection = useMemo(() => {
    const ref = referenceDate ?? (trip.startDate ? new Date(`${trip.startDate}T00:00:00`) : new Date(0));
    return selectLiveOverviewStops(trip, itineraryItems, ref);
  }, [trip, itineraryItems, referenceDate]);

  // Synchronize remaining active stops of TODAY 1-to-1 between map pins, HUD, and route sidebar
  const { synchronizedStops, mapPoints, coordinateStopsForNav } = useMemo(() => {
    const destHint = trip.destination || trip.name;

    // Detect legacy identical fallback coords within the selected day to re-resolve per stop
    const coordCounts = new Map<string, number>();
    for (const entry of liveSelection.remainingStops) {
      if (entry.item.latitude != null && entry.item.longitude != null) {
        const key = `${entry.item.latitude.toFixed(4)},${entry.item.longitude.toFixed(4)}`;
        coordCounts.set(key, (coordCounts.get(key) || 0) + 1);
      }
    }

    const synced: SynchronizedStop[] = [];
    const points: MapPoint[] = [];
    const navInputs: Array<ItineraryItem & { latitude: number; longitude: number; sortOrder: number }> = [];

    for (const entry of liveSelection.remainingStops) {
      const it = entry.item;
      let coords = resolveItemCoordinates(it, destHint);

      if (it.latitude != null && it.longitude != null) {
        const key = `${it.latitude.toFixed(4)},${it.longitude.toFixed(4)}`;
        if ((coordCounts.get(key) || 0) > 1) {
          const refined = resolveItemCoordinates({ placeName: it.placeName }, destHint);
          if (refined) coords = refined;
        }
      }

      if (coords) {
        const markerIndex = points.length;
        const point: MapPoint = {
          id: it.id,
          title: it.placeName,
          address: it.address ?? undefined,
          latitude: coords[0],
          longitude: coords[1],
          sortOrder: markerIndex,
          isLocked: it.isLocked,
        };
        points.push(point);
        navInputs.push({
          ...it,
          latitude: coords[0],
          longitude: coords[1],
          sortOrder: markerIndex,
        });
        synced.push({
          item: it,
          timeStatus: entry.timeStatus,
          point,
          markerOrder: markerIndex + 1,
        });
      } else {
        synced.push({
          item: it,
          timeStatus: entry.timeStatus,
          point: null,
          markerOrder: null,
        });
      }
    }

    return {
      synchronizedStops: synced,
      mapPoints: points,
      coordinateStopsForNav: navInputs,
    };
  }, [liveSelection.remainingStops, trip.destination, trip.name]);

  const defaultCenter = useMemo(() => {
    if (mapPoints.length > 0) {
      return [mapPoints[0].latitude, mapPoints[0].longitude] as [number, number];
    }
    return getDestinationCoordinates(trip.destination, trip.name);
  }, [mapPoints, trip.destination, trip.name]);

  const handleGetLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setLocationStatus('Trình duyệt không hỗ trợ GPS');
      return;
    }

    setIsLocating(true);
    setLocationStatus('Đang xác định tọa độ...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setIsLocating(false);
        setLocationStatus('Đã cập nhật vị trí GPS');
      },
      () => {
        setIsLocating(false);
        setLocationStatus('Chưa được cấp quyền GPS');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const navStatus = useMemo(() => {
    return calculateNavigationStatus(userLocation, coordinateStopsForNav);
  }, [userLocation, coordinateStopsForNav]);

  const poiReference = useMemo<[number, number] | null>(() => {
    const refLat = userLocation ? userLocation[0] : (mapPoints[0]?.latitude ?? defaultCenter[0]);
    const refLng = userLocation ? userLocation[1] : (mapPoints[0]?.longitude ?? defaultCenter[1]);

    if (refLat == null || refLng == null || isNaN(refLat) || isNaN(refLng)) {
      return null;
    }

    return [refLat, refLng];
  }, [userLocation, mapPoints, defaultCenter]);

  const baseRoadsidePois = useMemo(() => {
    if (!poiReference) return [];
    return findNearbyRoadsidePois(poiReference[0], poiReference[1], undefined, 60, 25);
  }, [poiReference]);

  const poiHydrationKey = useMemo(() => {
    if (!poiReference || baseRoadsidePois.length === 0) return '';
    return `${travelMode}:${poiReference[0].toFixed(4)},${poiReference[1].toFixed(4)}:${baseRoadsidePois
      .map((p) => p.id)
      .join(',')}`;
  }, [travelMode, poiReference, baseRoadsidePois]);

  useEffect(() => {
    if (!poiReference || baseRoadsidePois.length === 0 || !poiHydrationKey) return;
    const controller = new AbortController();

    hydratePoisWithRoadDistances(poiReference, baseRoadsidePois, travelMode, {
      signal: controller.signal,
    })
      .then(({ pois }) => {
        if (!controller.signal.aborted) {
          setHydratedPoisState({ key: poiHydrationKey, pois });
        }
      })
      .catch(() => {
        // Fallback được xử lý an toàn trong client adapter
      });

    return () => {
      controller.abort();
    };
  }, [poiReference, baseRoadsidePois, travelMode, poiHydrationKey]);

  const allRoadsidePois = useMemo(() => {
    if (poiHydrationKey && hydratedPoisState?.key === poiHydrationKey) {
      return hydratedPoisState.pois;
    }
    return baseRoadsidePois;
  }, [poiHydrationKey, hydratedPoisState, baseRoadsidePois]);

  const routeWaypoints = useMemo<[number, number][]>(() => {
    const pts: [number, number][] = [];
    if (userLocation) {
      pts.push(userLocation);
    }
    for (const pt of mapPoints) {
      pts.push([pt.latitude, pt.longitude]);
    }
    return pts;
  }, [userLocation, mapPoints]);

  const routeKey = useMemo(
    () =>
      `${travelMode}:${routeWaypoints
        .map(([lat, lng]) => `${lat.toFixed(5)},${lng.toFixed(5)}`)
        .join(';')}`,
    [travelMode, routeWaypoints]
  );

  useEffect(() => {
    if (routeWaypoints.length < 2) return;
    const controller = new AbortController();
    let active = true;

    Promise.resolve().then(() => {
      if (active) setLoadingRouteKey(routeKey);
    });

    fetchRoadRoute(routeWaypoints, travelMode, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) {
          setRoadRouteState({ key: routeKey, result });
          setLoadingRouteKey((prev) => (prev === routeKey ? null : prev));
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadingRouteKey((prev) => (prev === routeKey ? null : prev));
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [routeWaypoints, travelMode, routeKey]);

  const activeRoadRoute =
    routeWaypoints.length >= 2 && roadRouteState?.key === routeKey
      ? roadRouteState.result
      : null;
  const isRouteLoading =
    routeWaypoints.length >= 2 && loadingRouteKey === routeKey;

  const hudDistanceKm =
    userLocation && activeRoadRoute?.legs[0]
      ? activeRoadRoute.legs[0].distanceKm
      : navStatus.distanceToNextStopKm;
  const hudDurationMinutes =
    userLocation && activeRoadRoute?.legs[0]
      ? activeRoadRoute.legs[0].durationMinutes
      : navStatus.distanceToNextStopKm !== null
      ? estimateTravelTimeMinutes(navStatus.distanceToNextStopKm, travelMode)
      : null;
  const hudRouteSource =
    userLocation && activeRoadRoute ? activeRoadRoute.source : 'fallback';

  const displayedPois = useMemo(() => {
    if (poiCategoryFilter === 'all') return allRoadsidePois;
    return allRoadsidePois.filter((p) => p.type === poiCategoryFilter);
  }, [allRoadsidePois, poiCategoryFilter]);

  const counts = useMemo(() => {
    return {
      lodging: allRoadsidePois.filter((p) => p.type === 'lodging').length,
      repair: allRoadsidePois.filter((p) => p.type === 'repair_shop').length,
      gas: allRoadsidePois.filter((p) => p.type === 'gas_station').length,
      food: allRoadsidePois.filter((p) => p.type === 'food').length,
    };
  }, [allRoadsidePois]);

  const handleFocusStopOnMap = (point: MapPoint | null) => {
    if (!point || typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('smart-trip:focus-map', {
        detail: {
          latitude: point.latitude,
          longitude: point.longitude,
          name: point.title,
        },
      })
    );
  };

  const hasRemainingStops = synchronizedStops.length > 0;
  const shortTargetDate = formatShortDayMonth(liveSelection.targetDate);
  const dayContextLabel =
    liveSelection.mode === 'today'
      ? `Hôm nay${shortTargetDate ? ` · ${shortTargetDate}` : ''}`
      : liveSelection.mode === 'upcoming-trip'
      ? `Ngày 1${shortTargetDate ? ` · ${shortTargetDate}` : ''}`
      : liveSelection.mode === 'ended-trip'
      ? 'Chuyến đi đã qua'
      : 'Hôm nay';

  const subtitleText = useMemo(() => {
    if (liveSelection.mode === 'ended-trip') {
      return `Chuyến đi đã hoàn tất • Bản đồ khu vực ${trip.destination || 'chuyến đi'}`;
    }

    if (hasRemainingStops) {
      const skippedText =
        liveSelection.completedStopsCount > 0
          ? ` (đã qua ${liveSelection.completedStopsCount} điểm)`
          : '';
      return `${dayContextLabel} · Còn ${synchronizedStops.length} điểm chưa đi${skippedText} • Tiện ích xung quanh`;
    }

    if (liveSelection.mode === 'today' && liveSelection.totalStopsInTargetDay > 0) {
      return `${dayContextLabel} · Đã đi hết toàn bộ ${liveSelection.totalStopsInTargetDay} điểm trong ngày`;
    }

    return `${dayContextLabel} chưa có điểm dừng nào • Hiển thị đầy đủ nhà nghỉ, sửa xe, cây xăng, quán ăn`;
  }, [
    liveSelection.mode,
    liveSelection.completedStopsCount,
    liveSelection.totalStopsInTargetDay,
    trip.destination,
    hasRemainingStops,
    dayContextLabel,
    synchronizedStops.length,
  ]);

  const emptyStateBanner = useMemo(() => {
    if (liveSelection.mode === 'ended-trip') {
      return {
        icon: 'check' as const,
        title: 'Chuyến đi đã kết thúc',
        description:
          'Toàn bộ ngày trong lịch trình đã đi qua. Bạn có thể xem lại chi tiết lộ trình đã thực hiện.',
        ctaLabel: 'Xem lại lịch trình',
      };
    }

    if (liveSelection.mode === 'today' && liveSelection.totalStopsInTargetDay > 0) {
      return {
        icon: 'check' as const,
        title: `Đã hoàn tất toàn bộ ${liveSelection.totalStopsInTargetDay} điểm hôm nay`,
        description:
          'Các điểm đã qua trong ngày đã được ẩn khỏi tuyến đường trực tiếp. Bạn có thể xem lại hoặc bổ sung điểm mới.',
        ctaLabel: 'Xem toàn bộ lịch trình',
      };
    }

    return {
      icon: 'route' as const,
      title:
        liveSelection.mode === 'today'
          ? `Hôm nay (${shortTargetDate}) chưa có điểm dừng nào`
          : 'Chưa có lịch trình cho ngày khởi hành',
      description:
        'Thêm các địa điểm tham quan, ăn uống, nghỉ ngơi cho ngày hiện tại để hệ thống vẽ tuyến đường trực quan.',
      ctaLabel: '+ Tạo lịch trình ngay',
    };
  }, [liveSelection.mode, liveSelection.totalStopsInTargetDay, shortTargetDate]);

  return (
    <section className="bg-white dark:bg-[#141C2E] rounded-[24px] p-5 sm:p-7 shadow-[0_4px_20px_rgba(24,78,119,0.06)] dark:shadow-none border border-border-hairline dark:border-[#1E2A42] flex flex-col gap-5 w-full min-w-0">
      {/* 1. Tiêu đề Widget & Bộ lọc tiện ích */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border-hairline dark:border-[#1E2A42]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-lime-cream dark:bg-sky-950/70 flex items-center justify-center text-yale-blue dark:text-sky-300 shrink-0 shadow-2xs">
            <Compass className="w-5 h-5 text-cerulean dark:text-sky-400" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg sm:text-xl font-bold text-yale-blue dark:text-white">
                Bản đồ &amp; Hành trình chuyến đi
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEF6E4] dark:bg-emerald-950/60 text-[#2E7D5B] dark:text-emerald-300 text-xs font-bold border border-emerald/30 dark:border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D5B] dark:bg-emerald-400 animate-ping" />
                Live Map
              </span>
            </div>
            <p className="text-xs text-text-muted dark:text-slate-400 mt-0.5">
              {subtitleText}
            </p>
          </div>
        </div>

        {/* Nút lọc danh mục tiện ích trên bản đồ & Nút GPS */}
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-surface-container/60 dark:bg-[#1E293B] p-1 rounded-xl border border-border-hairline dark:border-[#2E3C54] text-xs font-semibold overflow-x-auto scrollbar-none max-w-full">
            <button
              type="button"
              onClick={() => setPoiCategoryFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                poiCategoryFilter === 'all'
                  ? 'bg-cerulean text-white shadow-2xs'
                  : 'text-text-muted dark:text-slate-400 hover:text-yale-blue dark:hover:text-white hover:bg-white/80 dark:hover:bg-[#28354E]'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>Tất cả ({allRoadsidePois.length})</span>
            </button>

            {counts.lodging > 0 && (
              <button
                type="button"
                onClick={() => setPoiCategoryFilter('lodging')}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  poiCategoryFilter === 'lodging'
                    ? 'bg-purple-700 text-white shadow-2xs'
                    : 'text-purple-800 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40'
                }`}
                title="Nhà nghỉ, khách sạn, homestay"
              >
                <Hotel className="w-3 h-3" />
                <span>Nhà nghỉ ({counts.lodging})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setPoiCategoryFilter('repair_shop')}
              className={`px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                poiCategoryFilter === 'repair_shop'
                  ? 'bg-[#1E6091] dark:bg-sky-600 text-white shadow-2xs'
                  : 'text-[#1E6091] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40'
              }`}
              title="Trạm sửa xe, vá vỏ, cứu hộ"
            >
              <Wrench className="w-3 h-3" />
              <span>Sửa xe ({counts.repair})</span>
            </button>

            <button
              type="button"
              onClick={() => setPoiCategoryFilter('gas_station')}
              className={`px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                poiCategoryFilter === 'gas_station'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40'
              }`}
              title="Cửa hàng xăng dầu"
            >
              <Fuel className="w-3 h-3" />
              <span>Cây xăng ({counts.gas})</span>
            </button>

            {counts.food > 0 && (
              <button
                type="button"
                onClick={() => setPoiCategoryFilter('food')}
                className={`px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  poiCategoryFilter === 'food'
                    ? 'bg-orange-600 text-white shadow-2xs'
                    : 'text-orange-800 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-950/40'
                }`}
                title="Quán ăn, nhà hàng, cafe"
              >
                <UtensilsCrossed className="w-3 h-3" />
                <span>Quán ăn ({counts.food})</span>
              </button>
            )}
          </div>

          {/* Travel Mode Switcher & GPS Button */}
          <TravelModeToggle
            mode={travelMode}
            onChange={setTravelMode}
            isLoading={isRouteLoading}
          />

          {locationStatus && (
            <span className="text-[11px] text-text-muted dark:text-slate-400 hidden md:inline">
              {locationStatus}
            </span>
          )}
          <button
            type="button"
            onClick={handleGetLocation}
            disabled={isLocating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-hover-row dark:bg-slate-800 hover:bg-lime-cream/60 dark:hover:bg-slate-700 text-yale-blue dark:text-slate-100 text-xs font-semibold border border-border-hairline dark:border-slate-700 transition-all active:scale-95 cursor-pointer shrink-0"
            title="Định vị vị trí GPS hiện tại"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 text-cerulean dark:text-sky-400 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5 text-cerulean dark:text-sky-400" />
            )}
            <span>{userLocation ? 'GPS đã bật' : 'Bật GPS'}</span>
          </button>
        </div>
      </div>

      {/* 2. Thanh HUD Điều Hướng Thông Minh (Chỉ dựa trên điểm CHƯA ĐI của ngày hiện tại) */}
      {navStatus.nextStop && (
        <div className="rounded-2xl border border-border-hairline dark:border-sky-500/20 bg-gradient-to-r from-hover-row/70 via-white to-lime-cream/30 dark:from-slate-800/90 dark:via-slate-900 dark:to-sky-950/80 p-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-ocean-mist dark:text-sky-400">
                Điểm đến tiếp theo trên lộ trình ({dayContextLabel})
              </span>
              <h4 className="text-base font-bold text-yale-blue dark:text-white flex items-center gap-2 mt-0.5">
                <MapPin className="h-4 w-4 text-cerulean dark:text-sky-400 shrink-0" />
                <span>{navStatus.nextStop.title}</span>
              </h4>
            </div>

            {hudDistanceKm !== null ? (
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800/90 px-3.5 py-2 border border-border-hairline dark:border-slate-700 shadow-2xs">
                  <Navigation className="h-4 w-4 text-ocean-mist dark:text-sky-400" />
                  <div>
                    <span className="text-[10px] text-text-muted dark:text-slate-400 block leading-none font-medium">Khoảng cách</span>
                    <span className="text-sm font-bold text-yale-blue dark:text-white">
                      {formatDistance(hudDistanceKm)}
                    </span>
                  </div>
                </div>

                {hudDurationMinutes !== null && (
                  <div className="flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800/90 px-3.5 py-2 border border-border-hairline dark:border-slate-700 shadow-2xs">
                    <Clock className="h-4 w-4 text-cerulean dark:text-sky-400" />
                    <div>
                      <span className="text-[10px] text-text-muted dark:text-slate-400 block leading-none font-medium">Thời gian ước tính</span>
                      <span className="text-sm font-bold text-yale-blue dark:text-white">
                        {formatTravelTime(hudDurationMinutes)}
                      </span>
                    </div>
                  </div>
                )}

                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    hudRouteSource === 'osrm'
                      ? 'bg-[#F4F9EC] dark:bg-emerald-950/50 text-[#2E7D5B] dark:text-emerald-300 border-[#B5E48C] dark:border-emerald-700/40'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-700/40'
                  }`}
                >
                  {hudRouteSource === 'osrm' ? 'Đường bộ' : 'Ước tính chim bay'}
                </span>
              </div>
            ) : (
              <div className="flex flex-col sm:items-end gap-1">
                {activeRoadRoute && mapPoints.length >= 2 && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-800/90 border border-border-hairline dark:border-slate-700 text-[11px] font-semibold text-yale-blue dark:text-slate-200">
                    <Route className="w-3.5 h-3.5 text-cerulean dark:text-sky-400" />
                    <span>
                      Chặng còn lại ({mapPoints.length} điểm):{' '}
                      {formatDistance(activeRoadRoute.totalDistanceKm)} •{' '}
                      {formatTravelTime(activeRoadRoute.totalDurationMinutes)}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                        activeRoadRoute.source === 'osrm'
                          ? 'bg-[#F4F9EC] dark:bg-emerald-950/50 text-[#2E7D5B] dark:text-emerald-300'
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {activeRoadRoute.source === 'osrm' ? 'Đường bộ' : 'Chim bay'}
                    </span>
                  </span>
                )}
                <span className="text-xs text-text-muted dark:text-slate-300 italic">
                  Bật GPS để biết số km và thời gian di chuyển tới điểm dừng tiếp theo
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. Bố cục chính: Bản đồ kích thước lớn & Dòng chảy Hành trình ngày hiện tại */}
      <div className={`w-full ${hasRemainingStops ? 'grid grid-cols-1 lg:grid-cols-12 gap-5' : 'flex flex-col gap-4'}`}>
        {/* Bản đồ lớn trực quan */}
        <div className={`relative isolate z-0 w-full rounded-2xl overflow-hidden border border-border-hairline dark:border-[#24314A] shadow-xs ${hasRemainingStops ? 'lg:col-span-8' : 'w-full'}`}>
          <InteractiveMap
            points={mapPoints}
            center={defaultCenter}
            userLocation={userLocation}
            roadsidePois={displayedPois}
            showRoute={true}
            routeCoordinates={activeRoadRoute?.coordinates ?? null}
            isFallbackRoute={activeRoadRoute?.source === 'fallback'}
            zoom={mapPoints.length > 0 ? 13 : 12}
            className={`w-full rounded-2xl ${hasRemainingStops ? 'h-[440px] sm:h-[500px] lg:h-[540px]' : 'h-[420px] sm:h-[480px] lg:h-[520px]'}`}
          />

          {/* Chú giải nhanh các biểu tượng trên góc bản đồ */}
          <div className="hidden sm:flex absolute top-3 right-3 z-10 items-center gap-1.5 bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border border-border-hairline dark:border-slate-700 shadow-2xs text-[11px] font-semibold text-yale-blue dark:text-slate-200">
            <span className="flex items-center gap-1 text-purple-700 dark:text-purple-400">
              <Hotel className="w-3 h-3" />
              <span>Nhà nghỉ</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="flex items-center gap-1 text-[#0284C7] dark:text-[#38BDF8]">
              <Wrench className="w-3 h-3" />
              <span>Sửa xe</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
              <Fuel className="w-3 h-3" />
              <span>Cây xăng</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="flex items-center gap-1 text-rose-700 dark:text-rose-400">
              <UtensilsCrossed className="w-3 h-3" />
              <span>Quán ăn</span>
            </span>
          </div>
        </div>

        {/* Khối Hành Trình ngày hiện tại (chỉ hiển thị các điểm CHƯA ĐI của ngày hôm nay / ngày 1 nếu chưa tới ngày đi) */}
        {hasRemainingStops ? (
          <div className="lg:col-span-4 flex flex-col rounded-2xl border border-border-hairline dark:border-slate-800 bg-surface-card shadow-xs overflow-hidden h-[440px] sm:h-[500px] lg:h-[540px]">
            {/* Header của Khối Hành Trình */}
            <div className="p-4 bg-hover-row/60 dark:bg-slate-800/70 border-b border-border-hairline dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Route className="w-4 h-4 text-cerulean dark:text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-yale-blue dark:text-white truncate">
                    {liveSelection.mode === 'today'
                      ? 'Hành trình hôm nay'
                      : liveSelection.mode === 'upcoming-trip'
                      ? 'Hành trình Ngày 1'
                      : 'Hành trình di chuyển'}
                  </h4>
                  {(shortTargetDate || liveSelection.completedStopsCount > 0) && (
                    <p className="text-[10.5px] text-text-muted dark:text-slate-400 truncate">
                      {[
                        shortTargetDate,
                        liveSelection.completedStopsCount > 0
                          ? `đã bỏ qua ${liveSelection.completedStopsCount} điểm đã qua`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              </div>
              <Link
                href={`/trips/${trip.id}/itinerary`}
                className="text-xs font-semibold text-cerulean dark:text-sky-400 hover:text-baltic-blue dark:hover:text-sky-300 flex items-center gap-1 shrink-0"
              >
                <span>Xem lịch trình</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Danh sách các điểm dừng chưa đi trong ngày */}
            <div className="flex-1 overflow-y-auto divide-y divide-border-hairline/60 dark:divide-slate-800 p-2 space-y-1">
              {synchronizedStops.map(({ item, timeStatus, point, markerOrder }, index) => {
                const isInteractive = Boolean(point);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!isInteractive}
                    onClick={() => handleFocusStopOnMap(point)}
                    className={`w-full text-left p-3 rounded-xl transition-all duration-150 flex items-start gap-3 group ${
                      isInteractive
                        ? 'hover:bg-hover-row/70 dark:hover:bg-slate-800/70 cursor-pointer'
                        : 'opacity-75 cursor-default'
                    }`}
                    title={
                      isInteractive
                        ? 'Bấm để xem vị trí điểm này trên bản đồ'
                        : 'Điểm dừng chưa có tọa độ bản đồ'
                    }
                  >
                    {/* Số thứ tự đồng bộ khớp marker trên bản đồ */}
                    <div className="w-7 h-7 rounded-full bg-yale-blue dark:bg-sky-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-110 transition-transform">
                      {markerOrder ?? index + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold text-yale-blue dark:text-slate-100 group-hover:text-cerulean dark:group-hover:text-sky-400 truncate">
                          {item.placeName}
                        </span>
                        {item.startTime && (
                          <span className="text-[11px] font-semibold text-ocean-mist dark:text-sky-400 shrink-0 tabular-nums">
                            {item.startTime}
                          </span>
                        )}
                      </div>

                      {timeStatus.isInProgress && (
                        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Đang diễn ra
                        </span>
                      )}

                      {item.address && (
                        <p className="text-[11px] text-text-muted dark:text-slate-400 truncate mt-0.5">
                          {item.address}
                        </p>
                      )}
                      {item.note && (
                        <p className="text-[11px] text-text-muted/80 dark:text-slate-400/80 line-clamp-1 italic mt-0.5">
                          {item.note}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Nút thêm điểm vào lịch trình */}
            <div className="p-3 border-t border-border-hairline dark:border-[#1E2A42] bg-white dark:bg-[#141C2E] shrink-0">
              <Link
                href={`/trips/${trip.id}/itinerary`}
                className="w-full h-10 rounded-xl bg-hover-row dark:bg-[#1E293B] hover:bg-lime-cream/60 dark:hover:bg-[#283952] text-yale-blue dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 border border-border-hairline dark:border-[#2E3C54] transition-all"
              >
                <span>+ Thêm điểm vào lịch trình</span>
              </Link>
            </div>
          </div>
        ) : (
          /* Trạng thái ngày hôm nay chưa có điểm hoặc đã đi hết các điểm hôm nay */
          <div className="p-4 sm:p-5 rounded-2xl bg-hover-row/50 dark:bg-[#141C2E] border border-border-hairline dark:border-[#1E2A42] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1E293B] border border-border-hairline dark:border-[#2E3C54] flex items-center justify-center text-cerulean dark:text-sky-400 shrink-0 shadow-2xs">
                {emptyStateBanner.icon === 'check' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald dark:text-emerald-400" />
                ) : (
                  <Route className="w-5 h-5 text-cerulean dark:text-sky-400" />
                )}
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-yale-blue dark:text-white">
                  {emptyStateBanner.title}
                </h4>
                <p className="text-xs text-text-muted dark:text-slate-400 mt-0.5">
                  {emptyStateBanner.description}
                </p>
              </div>
            </div>

            <Link
              href={`/trips/${trip.id}/itinerary`}
              className="px-4 py-2.5 rounded-xl bg-cerulean hover:bg-baltic-blue text-white text-xs font-bold whitespace-nowrap shadow-xs transition-all active:scale-95"
            >
              {emptyStateBanner.ctaLabel}
            </Link>
          </div>
        )}
      </div>

      {/* 4. Danh sách chi tiết các Tiện ích & Cứu hộ có thể mở rộng */}
      {allRoadsidePois.length > 0 && (
        <div className="border-t border-border-hairline dark:border-[#1E2A42] pt-3">
          <button
            type="button"
            onClick={() => setShowRoadsideList((prev) => !prev)}
            className="w-full flex items-center justify-between py-2 text-xs font-bold text-yale-blue dark:text-slate-200 hover:text-cerulean dark:hover:text-sky-400 transition cursor-pointer"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-ocean-mist dark:text-sky-400" />
                Danh sách chi tiết tiện ích xung quanh ({allRoadsidePois.length} địa điểm: nhà nghỉ, sửa xe, cây xăng, quán ăn)
              </span>
            </div>
            {showRoadsideList ? (
              <ChevronUp className="h-4 w-4 text-text-muted" />
            ) : (
              <ChevronDown className="h-4 w-4 text-text-muted" />
            )}
          </button>

          {showRoadsideList && (
            <div className="mt-3">
              <RoadsidePoiList pois={allRoadsidePois} travelMode={travelMode} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
