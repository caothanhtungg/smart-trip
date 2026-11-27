"use client";

import * as React from "react";
import { fetchRoadRoute } from "./routing-client";
import { buildHaversineRouteFallback, isSameCoord } from "./routing-fallback";
import { estimateTravelTimeMinutes } from "./roadside-format";
import type {
  RoadRouteResult,
  RoutingDataSource,
  TravelMode,
} from "./routing-types";
import type { NavigationStatus } from "@/lib/types/roadside";

export interface UseRoadRouteResult {
  activeRoute: RoadRouteResult | null;
  /**
   * Keeps the prior OSRM/fallback polyline visible on mode changes over the same waypoints
   * so Leaflet does not flash dashed lines and trigger redundant fitBounds calls while fetching.
   */
  displayRoute: RoadRouteResult | null;
  isLoading: boolean;
}

/**
 * Stable React hook for fetching real road route geometry from `/api/routing`.
 * Keyed by coordinate/mode strings so unrelated object recreation (e.g. 60s timer ticks
 * or itinerary metadata edits) never triggers redundant API calls.
 */
export function useRoadRoute(
  waypoints: readonly [number, number][],
  mode: TravelMode,
  options?: { enabled?: boolean }
): UseRoadRouteResult {
  const enabled = options?.enabled ?? true;
  const [routeState, setRouteState] = React.useState<{
    routeKey: string;
    waypointsKey: string;
    result: RoadRouteResult;
  } | null>(null);

  const waypointsKey = React.useMemo(
    () =>
      waypoints
        .map(([lat, lng]) => `${lat.toFixed(6)},${lng.toFixed(6)}`)
        .join(";"),
    [waypoints]
  );

  const stableWaypoints = React.useMemo<[number, number][]>(() => {
    if (!waypointsKey) return [];
    return waypointsKey.split(";").map((pair) => {
      const [lat, lng] = pair.split(",").map(Number);
      return [lat, lng];
    });
  }, [waypointsKey]);

  const routeKey = `${mode}:${waypointsKey}`;

  React.useEffect(() => {
    if (!enabled || stableWaypoints.length < 2) return;
    const controller = new AbortController();

    fetchRoadRoute(stableWaypoints, mode, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) {
          setRouteState({ routeKey, waypointsKey, result });
        }
      })
      .catch((err: unknown) => {
        if (
          !controller.signal.aborted &&
          !(err instanceof Error && err.name === "AbortError")
        ) {
          setRouteState({
            routeKey,
            waypointsKey,
            result: buildHaversineRouteFallback(stableWaypoints, mode),
          });
        }
      });

    return () => {
      controller.abort();
    };
  }, [enabled, mode, routeKey, waypointsKey, stableWaypoints]);

  const activeRoute =
    enabled && stableWaypoints.length >= 2 && routeState?.routeKey === routeKey
      ? routeState.result
      : null;

  const sameWaypointStaleRoute =
    enabled &&
    stableWaypoints.length >= 2 &&
    routeState?.waypointsKey === waypointsKey &&
    routeState.routeKey !== routeKey
      ? routeState.result
      : null;

  const displayRoute = activeRoute ?? sameWaypointStaleRoute;
  const isLoading =
    enabled && stableWaypoints.length >= 2 && routeState?.routeKey !== routeKey;

  return {
    activeRoute,
    displayRoute,
    isLoading,
  };
}

/**
 * Resolves Overview next-stop HUD distance, duration, and data source while guarding
 * against userLocation coinciding with Stop 1 (which collapses legs[0] onto Stop 2).
 */
export function selectHudNextStopMetrics(
  userLocation: [number, number] | null,
  firstStopCoords: [number, number] | null,
  roadRoute: RoadRouteResult | null,
  navStatus: Pick<NavigationStatus, "distanceToNextStopKm">,
  travelMode: TravelMode
): {
  distanceKm: number | null;
  durationMinutes: number | null;
  source: RoutingDataSource;
} {
  if (!userLocation || navStatus.distanceToNextStopKm === null) {
    return {
      distanceKm: null,
      durationMinutes: null,
      source: "fallback",
    };
  }

  if (firstStopCoords && isSameCoord(userLocation, firstStopCoords)) {
    return {
      distanceKm: 0,
      durationMinutes: 0,
      source: roadRoute?.source ?? "fallback",
    };
  }

  if (roadRoute?.legs[0]) {
    return {
      distanceKm: roadRoute.legs[0].distanceKm,
      durationMinutes: roadRoute.legs[0].durationMinutes,
      source: roadRoute.source,
    };
  }

  return {
    distanceKm: navStatus.distanceToNextStopKm,
    durationMinutes: estimateTravelTimeMinutes(
      navStatus.distanceToNextStopKm,
      travelMode
    ),
    source: roadRoute?.source ?? "fallback",
  };
}
