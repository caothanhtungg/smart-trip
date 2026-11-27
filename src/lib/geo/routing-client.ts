import {
  buildHaversineRouteFallback,
  buildHaversineTableFallback,
  dedupeConsecutiveWaypoints,
} from "./routing-fallback";
import type {
  RoadRouteResult,
  RoadTableResult,
  RoutingDataSource,
  TravelMode,
} from "./routing-types";
import type { RoadsidePoi } from "@/lib/types/roadside";

const MAX_CLIENT_WAYPOINTS = 25;

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

/**
 * Fetches road route geometry, distance, and duration from server `/api/routing` proxy.
 * Automatically degrades to local Haversine estimates if network/auth fails.
 * Rethrows AbortError so stale cancelled requests never overwrite newer mode selections.
 */
export async function fetchRoadRoute(
  waypoints: readonly [number, number][],
  mode: TravelMode = "driving",
  options?: {
    signal?: AbortSignal;
    fetchFn?: typeof fetch;
  }
): Promise<RoadRouteResult> {
  const clean = dedupeConsecutiveWaypoints(waypoints).slice(0, MAX_CLIENT_WAYPOINTS);
  if (clean.length < 2) {
    return buildHaversineRouteFallback(clean, mode);
  }

  const fetchFn = options?.fetchFn ?? fetch;

  try {
    const res = await fetchFn("/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: options?.signal,
      body: JSON.stringify({
        action: "route",
        mode,
        waypoints: clean,
      }),
    });

    if (!res.ok) {
      return buildHaversineRouteFallback(clean, mode);
    }

    const json = (await res.json()) as { success?: boolean; data?: RoadRouteResult };
    if (!json?.success || !json.data || !Array.isArray(json.data.coordinates)) {
      return buildHaversineRouteFallback(clean, mode);
    }

    return json.data;
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    return buildHaversineRouteFallback(clean, mode);
  }
}

/**
 * Batch-hydrates Roadside POIs with real road distances & travel durations in 1 `/api/routing` call,
 * then sorts ascending by actual road distance.
 */
export async function hydratePoisWithRoadDistances(
  origin: [number, number],
  pois: readonly RoadsidePoi[],
  mode: TravelMode = "driving",
  options?: {
    signal?: AbortSignal;
    fetchFn?: typeof fetch;
  }
): Promise<{ pois: RoadsidePoi[]; source: RoutingDataSource }> {
  if (pois.length === 0) {
    return { pois: [], source: "fallback" };
  }

  const targetPois = pois.slice(0, MAX_CLIENT_WAYPOINTS);
  const destinations: [number, number][] = targetPois.map((p) => [
    p.latitude,
    p.longitude,
  ]);

  const fetchFn = options?.fetchFn ?? fetch;
  let table: RoadTableResult;

  try {
    const res = await fetchFn("/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: options?.signal,
      body: JSON.stringify({
        action: "table",
        mode,
        origins: [origin],
        destinations,
      }),
    });

    if (!res.ok) {
      table = buildHaversineTableFallback([origin], destinations, mode);
    } else {
      const json = (await res.json()) as { success?: boolean; data?: RoadTableResult };
      if (!json?.success || !json.data || !Array.isArray(json.data.distancesKm?.[0])) {
        table = buildHaversineTableFallback([origin], destinations, mode);
      } else {
        table = json.data;
      }
    }
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    table = buildHaversineTableFallback([origin], destinations, mode);
  }

  const rowDist = table.distancesKm[0] ?? [];
  const rowDur = table.durationsMinutes[0] ?? [];

  const merged = targetPois.map((poi, idx): RoadsidePoi => {
    const dist = rowDist[idx];
    const dur = rowDur[idx];
    return {
      ...poi,
      distanceKm: typeof dist === "number" && Number.isFinite(dist) ? dist : poi.distanceKm,
      durationMinutes:
        typeof dur === "number" && Number.isFinite(dur) ? dur : undefined,
      routeSource: table.source,
    };
  });

  merged.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));

  return {
    pois: [...merged, ...pois.slice(MAX_CLIENT_WAYPOINTS)],
    source: table.source,
  };
}
