'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import { RoadsidePoi } from '@/lib/types/roadside';
import {
  buildFocusMapPopupHtml,
  buildMapPointPopupHtml,
  buildRoadsidePoiPopupHtml,
} from './map-popup';

export interface MapPoint {
  id: string;
  title: string;
  address?: string | null;
  latitude: number;
  longitude: number;
  sortOrder?: number;
  isLocked?: boolean;
  photoUrl?: string | null;
  weather?: {
    tempC: number;
    condition: 'sunny' | 'cloudy' | 'rainy' | 'storm';
    labelVi: string;
    isOutdoorWarning?: boolean;
    warningMessage?: string;
  } | null;
}

export interface TripLeafletMapProps {
  points?: MapPoint[];
  center?: [number, number];
  zoom?: number;
  showRoute?: boolean;
  routeCoordinates?: [number, number][] | null;
  isFallbackRoute?: boolean;
  onSelectPoint?: (point: MapPoint) => void;
  userLocation?: [number, number] | null;
  roadsidePois?: RoadsidePoi[];
  className?: string;
  interactive?: boolean;
  onMapClick?: (lat: number, lng: number) => void;
}

export default function TripLeafletMap({
  points = [],
  center,
  zoom = 13,
  showRoute = true,
  routeCoordinates = null,
  isFallbackRoute = false,
  onSelectPoint,
  userLocation,
  roadsidePois = [],
  className = 'h-[400px] w-full rounded-2xl overflow-hidden',
  interactive = true,
  onMapClick,
}: TripLeafletMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeCasingRef = useRef<L.Polyline | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);
  const lastFittedPinsKeyRef = useRef<string>('');
  const onMapClickRef = useRef(onMapClick);

  useEffect(() => {
    onMapClickRef.current = onMapClick;
  }, [onMapClick]);

  // Khởi tạo Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    let initResizeTimer: ReturnType<typeof setTimeout> | null = null;

    if (!mapInstanceRef.current) {
      // Tọa độ mặc định: Trung tâm các điểm hoặc Đà Lạt nếu trống
      const initialCenter: [number, number] = center
        ? center
        : points.length > 0
          ? [points[0].latitude, points[0].longitude]
          : [11.9404, 108.4583];

      const map = L.map(mapContainerRef.current, {
        center: initialCenter,
        zoom: zoom,
        zoomControl: interactive,
        dragging: interactive,
        scrollWheelZoom: interactive ? 'center' : false,
      });

      // Sử dụng OpenStreetMap Tile Server chính thức (100% miễn phí, không yêu cầu API key)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const markersGroup = L.layerGroup().addTo(map);
      markersLayerRef.current = markersGroup;
      mapInstanceRef.current = map;

      // Invalidate size after layout settles
      initResizeTimer = setTimeout(() => {
        if (mapInstanceRef.current === map) {
          map.invalidateSize();
        }
      }, 200);

      map.on('click', (e: L.LeafletMouseEvent) => {
        onMapClickRef.current?.(e.latlng.lat, e.latlng.lng);
      });
    }

    const handleFocusMap = (e: Event) => {
      const customEvent = e as CustomEvent<{ latitude: number; longitude: number; name?: string }>;
      if (!customEvent.detail || !mapInstanceRef.current) return;
      const { latitude, longitude, name } = customEvent.detail;
      if (typeof latitude === 'number' && typeof longitude === 'number') {
        const map = mapInstanceRef.current;
        map.flyTo([latitude, longitude], 15, { duration: 1.2 });
        mapContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

        L.popup()
          .setLatLng([latitude, longitude])
          .setContent(buildFocusMapPopupHtml(name))
          .openOn(map);
      }
    };

    window.addEventListener('smart-trip:focus-map', handleFocusMap);

    return () => {
      if (initResizeTimer) clearTimeout(initResizeTimer);
      window.removeEventListener('smart-trip:focus-map', handleFocusMap);
      if (routeCasingRef.current) {
        routeCasingRef.current.remove();
        routeCasingRef.current = null;
      }
      if (routePolylineRef.current) {
        routePolylineRef.current.remove();
        routePolylineRef.current = null;
      }
      markersLayerRef.current = null;
      lastFittedPinsKeyRef.current = '';
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
    // This effect intentionally initializes Leaflet once. Adding changing props here would
    // remove and recreate the map; reactive marker updates are handled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cập nhật Markers và Route Polyline
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersLayerRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    if (routeCasingRef.current) {
      routeCasingRef.current.remove();
      routeCasingRef.current = null;
    }
    if (routePolylineRef.current) {
      routePolylineRef.current.remove();
      routePolylineRef.current = null;
    }

    const latLngs: [number, number][] = [];

    // 1. Vẽ User Live GPS Location nếu có
    if (userLocation) {
      const userIcon = L.divIcon({
        className: 'user-location-marker',
        html: `
          <div style="position: relative; width: 24px; height: 24px;">
            <div style="position: absolute; width: 24px; height: 24px; background: rgba(26, 117, 159, 0.3); border-radius: 50%; animation: pulse 2s infinite;"></div>
            <div style="position: absolute; top: 4px; left: 4px; width: 16px; height: 16px; background: #1A759F; border: 3px solid #FFFFFF; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      L.marker(userLocation, { icon: userIcon, zIndexOffset: 1000 })
        .addTo(markersGroup)
        .bindPopup('<b>Vị trí hiện tại của nhóm</b>');

      latLngs.push(userLocation);
    }

    // 2. Vẽ các điểm dừng lịch trình
    points.forEach((point, idx) => {
      const displayIndex = point.sortOrder !== undefined ? point.sortOrder + 1 : idx + 1;
      const isLocked = point.isLocked;
      const weather = point.weather;

      // Icon màu Yale Blue (#184E77), nếu locked màu Emerald đậm (#047857) đảm bảo WCAG AA
      const bgColor = isLocked ? '#047857' : '#184E77';
      const textColor = '#FFFFFF';

      const customIcon = L.divIcon({
        className: 'custom-trip-marker',
        html: `
          <div style="
            background: ${bgColor};
            color: ${textColor};
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 13px;
            border: 2.5px solid #FFFFFF;
            box-shadow: 0 4px 10px rgba(24, 78, 119, 0.35);
            cursor: pointer;
            position: relative;
          ">
            ${displayIndex}
            ${weather?.isOutdoorWarning ? `
              <span style="
                position: absolute;
                top: -6px;
                right: -6px;
                width: 14px;
                height: 14px;
                background: #C2410C;
                border: 2px solid #FFF;
                border-radius: 50%;
              "></span>
            ` : ''}
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([point.latitude, point.longitude], { icon: customIcon }).addTo(markersGroup);

      // Popup thông tin điểm đến & thời tiết kèm hình ảnh minh họa
      const popupHtml = buildMapPointPopupHtml(point);

      marker.bindPopup(popupHtml);

      if (onSelectPoint) {
        marker.on('click', () => onSelectPoint(point));
      }

      latLngs.push([point.latitude, point.longitude]);
    });

    // 3. Vẽ các Roadside POIs (Nhà nghỉ, Sửa xe, Cây xăng, Quán ăn, Cứu hộ)
    if (roadsidePois && roadsidePois.length > 0) {
      roadsidePois.forEach((poi) => {
        let bgColor = '#1A759F';
        let iconSymbol = '📍';

        switch (poi.type) {
          case 'gas_station':
            bgColor = '#D97706';
            iconSymbol = '⛽';
            break;
          case 'repair_shop':
            bgColor = '#1E6091';
            iconSymbol = '🔧';
            break;
          case 'lodging':
            bgColor = '#7C3AED';
            iconSymbol = '🏨';
            break;
          case 'food':
            bgColor = '#EA580C';
            iconSymbol = '🍽️';
            break;
          case 'emergency':
            bgColor = '#DC2626';
            iconSymbol = '🏥';
            break;
          default:
            bgColor = '#1A759F';
            iconSymbol = '📍';
            break;
        }

        const poiIcon = L.divIcon({
          className: 'roadside-poi-marker',
          html: `
            <div style="
              background: ${bgColor};
              color: #FFFFFF;
              width: 28px;
              height: 28px;
              border-radius: 8px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 14px;
              border: 2px solid #FFFFFF;
              box-shadow: 0 3px 8px rgba(0,0,0,0.25);
              cursor: pointer;
            ">
              ${iconSymbol}
            </div>
          `,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        const poiPopup = buildRoadsidePoiPopupHtml(poi);

        L.marker([poi.latitude, poi.longitude], { icon: poiIcon })
          .addTo(markersGroup)
          .bindPopup(poiPopup);
      });
    }

    // 4. Nối tuyến Polyline giữa các điểm (uốn bám mặt đường thật nếu có, fallback nét đứt)
    const hasCurvedRoadRoute =
      !isFallbackRoute && Array.isArray(routeCoordinates) && routeCoordinates.length >= 2;
    const lineCoords = hasCurvedRoadRoute ? routeCoordinates : latLngs;

    if (showRoute && lineCoords.length >= 2) {
      if (hasCurvedRoadRoute) {
        routeCasingRef.current = L.polyline(lineCoords, {
          color: '#FFFFFF',
          weight: 7,
          opacity: 0.75,
          lineJoin: 'round',
          lineCap: 'round',
        }).addTo(map);
        routePolylineRef.current = L.polyline(lineCoords, {
          color: '#1A759F',
          weight: 4,
          opacity: 0.95,
          lineJoin: 'round',
          lineCap: 'round',
        }).addTo(map);
      } else {
        routePolylineRef.current = L.polyline(lineCoords, {
          color: '#1A759F',
          weight: 3.5,
          opacity: 0.85,
          dashArray: '6, 8',
        }).addTo(map);
      }
    }

    // 5. Tự động Fit Bounds khi tập điểm/vị trí thay đổi hoặc tuyến đường bộ mở rộng khung nhìn
    const pinsKey = `${
      userLocation ? `${userLocation[0].toFixed(5)},${userLocation[1].toFixed(5)}` : ''
    }|${points
      .map((p) => `${p.id}:${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}`)
      .join(';')}|${
      points.length === 0 && center ? `${center[0].toFixed(5)},${center[1].toFixed(5)}` : ''
    }|${zoom}`;

    if (lastFittedPinsKeyRef.current !== pinsKey) {
      lastFittedPinsKeyRef.current = pinsKey;
      if (latLngs.length > 0) {
        if (latLngs.length === 1 && !(showRoute && hasCurvedRoadRoute)) {
          map.setView(latLngs[0], zoom);
        } else {
          const boundsPoints =
            showRoute && hasCurvedRoadRoute ? [...latLngs, ...lineCoords] : latLngs;
          const bounds = L.latLngBounds(boundsPoints);
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
        }
      } else if (center) {
        map.setView(center, zoom);
      }
    } else if (showRoute && hasCurvedRoadRoute && lineCoords.length >= 2) {
      const routeBounds = L.latLngBounds(lineCoords);
      if (!map.getBounds().contains(routeBounds)) {
        const bounds = L.latLngBounds([...latLngs, ...lineCoords]);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 });
      }
    }

    const resizeTimer = setTimeout(() => {
      if (mapContainerRef.current && mapInstanceRef.current === map) {
        try {
          map.invalidateSize();
        } catch {
          // Bỏ qua nếu map pane hoặc container đã bị gỡ khỏi DOM
        }
      }
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
    };
  }, [points, center, userLocation, roadsidePois, showRoute, routeCoordinates, isFallbackRoute, zoom, onSelectPoint]);

  return <div ref={mapContainerRef} className={`relative isolate z-0 ${className}`} />;
}
