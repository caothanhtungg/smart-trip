import { calculateHaversineDistance } from "./distance";
import { estimateTravelTimeMinutes } from "./roadside-format";
import {
  buildHaversineRouteFallback,
  buildHaversineTableFallback,
  dedupeConsecutiveWaypoints,
  isSameCoord,
  isValidGeoCoordinate,
  roundKm,
  roundTableKm,
} from "./routing-fallback";
import type {
  RoadRouteLeg,
  RoadRouteResult,
  RoadTableResult,
  TravelMode,
} from "./routing-types";

const DEFAULT_TIMEOUT_MS = 4500;
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const routeCache = new Map<string, CacheEntry<RoadRouteResult>>();
const tableCache = new Map<string, CacheEntry<RoadTableResult>>();
const inFlightRoutes = new Map<string, Promise<RoadRouteResult>>();
const inFlightTables = new Map<string, Promise<RoadTableResult>>();

interface OsrmRouteResponse {
  code?: unknown;
  routes?: Array<{
    distance?: unknown;
    duration?: unknown;
    geometry?: {
      coordinates?: unknown;
    };
    legs?: Array<{
      distance?: unknown;
      duration?: unknown;
    }>;
  }>;
}

interface OsrmTableResponse {
  code?: unknown;
  distances?: unknown;
  durations?: unknown;
}

function getProfileEndpointConfig(mode: TravelMode): {
  baseUrl: string;
  profileSegment: string;
} {
  switch (mode) {
    case "cycling":
      return {
        baseUrl: (
          process.env.OSRM_BIKE_BASE_URL ||
          "https://routing.openstreetmap.de/routed-bike"
        ).replace(/\/+$/, ""),
        profileSegment: "cycling",
      };
    case "walking":
      return {
        baseUrl: (
          process.env.OSRM_FOOT_BASE_URL ||
          "https://routing.openstreetmap.de/routed-foot"
        ).replace(/\/+$/, ""),
        profileSegment: "walking",
      };
    case "driving":
    default:
      return {
        baseUrl: (
          process.env.OSRM_CAR_BASE_URL ||
          "https://routing.openstreetmap.de/routed-car"
        ).replace(/\/+$/, ""),
        profileSegment: "driving",
      };
  }
}

function formatOsrmCoord(pt: [number, number]): string {
  return `${pt[1].toFixed(6)},${pt[0].toFixed(6)}`;
}

function roundCacheCoord(pt: [number, number]): string {
  return `${pt[0].toFixed(4)},${pt[1].toFixed(4)}`;
}

function buildRouteCacheKey(mode: TravelMode, waypoints: readonly [number, number][]): string {
  return `route:${mode}:${waypoints.map(roundCacheCoord).join(";")}`;
}

function buildTableCacheKey(
  mode: TravelMode,
  origins: readonly [number, number][],
  destinations: readonly [number, number][]
): string {
  return `table:${mode}:${origins.map(roundCacheCoord).join(";")}=>${destinations
    .map(roundCacheCoord)
    .join(";")}`;
}

function readCache<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function writeCache<T>(cache: Map<string, CacheEntry<T>>, key: string, value: T): void {
  const now = Date.now();
  if (cache.size >= MAX_CACHE_ENTRIES) {
    for (const [entryKey, entry] of cache.entries()) {
      if (entry.expiresAt <= now) {
        cache.delete(entryKey);
      }
    }
  }
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, {
    expiresAt: now + CACHE_TTL_MS,
    value,
  });
}

async function fetchJsonWithTimeout(
  url: string,
  fetchFn: typeof fetch,
  timeoutMs: number
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`OSRM HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function toDurationMinutes(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.max(1, Math.round(seconds / 60));
}

/**
 * Fetches real road polyline, distance, and duration between ordered waypoints.
 * Falls back cleanly to Haversine straight-line estimates on any network/data failure.
 */
export async function getRoadRoute(
  waypoints: readonly [number, number][],
  mode: TravelMode = "driving",
  options?: {
    fetchFn?: typeof fetch;
    timeoutMs?: number;
    skipCache?: boolean;
  }
): Promise<RoadRouteResult> {
  const clean = dedupeConsecutiveWaypoints(waypoints);
  if (clean.length < 2) {
    return buildHaversineRouteFallback(clean, mode);
  }

  const cacheKey = buildRouteCacheKey(mode, clean);
  if (!options?.skipCache) {
    const cached = readCache(routeCache, cacheKey);
    if (cached) return cached;

    const existingFlight = inFlightRoutes.get(cacheKey);
    if (existingFlight) return existingFlight;
  }

  const fetchFn = options?.fetchFn ?? fetch;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const { baseUrl, profileSegment } = getProfileEndpointConfig(mode);
  const coordStr = clean.map(formatOsrmCoord).join(";");
  const url = `${baseUrl}/route/v1/${profileSegment}/${coordStr}?overview=full&geometries=geojson&steps=false`;

  const promise = (async (): Promise<RoadRouteResult> => {
    try {
      const json = (await fetchJsonWithTimeout(url, fetchFn, timeoutMs)) as OsrmRouteResponse;
      if (json?.code !== "Ok" || !Array.isArray(json.routes) || json.routes.length === 0) {
        return buildHaversineRouteFallback(clean, mode);
      }

      const route = json.routes[0];
      const rawCoords = route.geometry?.coordinates;
      if (!Array.isArray(rawCoords) || rawCoords.length < 2) {
        return buildHaversineRouteFallback(clean, mode);
      }

      const coordinates: [number, number][] = [];
      for (const pair of rawCoords) {
        if (
          Array.isArray(pair) &&
          pair.length >= 2 &&
          typeof pair[0] === "number" &&
          typeof pair[1] === "number" &&
          Number.isFinite(pair[0]) &&
          Number.isFinite(pair[1])
        ) {
          coordinates.push([pair[1], pair[0]]);
        }
      }

      if (coordinates.length < 2) {
        return buildHaversineRouteFallback(clean, mode);
      }

      const distanceMeters = typeof route.distance === "number" && Number.isFinite(route.distance) ? route.distance : null;
      const durationSeconds = typeof route.duration === "number" && Number.isFinite(route.duration) ? route.duration : null;
      if (distanceMeters === null || durationSeconds === null) {
        return buildHaversineRouteFallback(clean, mode);
      }

      const legs: RoadRouteLeg[] = Array.isArray(route.legs)
        ? route.legs.map((leg, idx) => {
            const legDistM = typeof leg.distance === "number" && Number.isFinite(leg.distance) ? leg.distance : null;
            const legDurS = typeof leg.duration === "number" && Number.isFinite(leg.duration) ? leg.duration : null;
            if (legDistM !== null && legDurS !== null) {
              return {
                distanceKm: roundKm(legDistM / 1000),
                durationMinutes: toDurationMinutes(legDurS),
              };
            }
            const a = clean[idx] ?? clean[0];
            const b = clean[idx + 1] ?? clean[clean.length - 1];
            const fallbackKm = calculateHaversineDistance(a[0], a[1], b[0], b[1]) / 1000;
            return {
              distanceKm: roundKm(fallbackKm),
              durationMinutes: estimateTravelTimeMinutes(fallbackKm, mode),
            };
          })
        : [];

      const result: RoadRouteResult = {
        source: "osrm",
        mode,
        coordinates,
        totalDistanceKm: roundKm(distanceMeters / 1000),
        totalDurationMinutes: toDurationMinutes(durationSeconds),
        legs,
      };

      if (!options?.skipCache) {
        writeCache(routeCache, cacheKey, result);
      }
      return result;
    } catch {
      return buildHaversineRouteFallback(clean, mode);
    } finally {
      inFlightRoutes.delete(cacheKey);
    }
  })();

  if (!options?.skipCache) {
    inFlightRoutes.set(cacheKey, promise);
  }
  return promise;
}

/**
 * Fetches an NxM road distance & duration matrix in a single OSRM /table call.
 * Partial null cells or network errors safely fall back per-cell or full-matrix to Haversine.
 */
export async function getRoadTable(
  origins: readonly [number, number][],
  destinations: readonly [number, number][],
  mode: TravelMode = "driving",
  options?: {
    fetchFn?: typeof fetch;
    timeoutMs?: number;
    skipCache?: boolean;
  }
): Promise<RoadTableResult> {
  if (
    origins.length === 0 ||
    destinations.length === 0 ||
    !origins.every(isValidGeoCoordinate) ||
    !destinations.every(isValidGeoCoordinate)
  ) {
    return buildHaversineTableFallback(origins, destinations, mode);
  }

  const cacheKey = buildTableCacheKey(mode, origins, destinations);
  if (!options?.skipCache) {
    const cached = readCache(tableCache, cacheKey);
    if (cached) return cached;

    const existingFlight = inFlightTables.get(cacheKey);
    if (existingFlight) return existingFlight;
  }

  const isSelfMatrix =
    origins.length === destinations.length &&
    origins.every((origin, idx) => isSameCoord(origin, destinations[idx]));

  const fetchFn = options?.fetchFn ?? fetch;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const { baseUrl, profileSegment } = getProfileEndpointConfig(mode);

  // For square NxN matrices (e.g. TSP optimization), send N points once instead of 2*N duplicate points
  const url = isSelfMatrix
    ? `${baseUrl}/table/v1/${profileSegment}/${origins
        .map(formatOsrmCoord)
        .join(";")}?annotations=distance,duration`
    : (() => {
        const allPoints: [number, number][] = [...origins, ...destinations];
        const sourceIndices = origins.map((_, idx) => idx).join(";");
        const destIndices = destinations
          .map((_, idx) => origins.length + idx)
          .join(";");
        const coordStr = allPoints.map(formatOsrmCoord).join(";");
        return `${baseUrl}/table/v1/${profileSegment}/${coordStr}?sources=${sourceIndices}&destinations=${destIndices}&annotations=distance,duration`;
      })();

  const promise = (async (): Promise<RoadTableResult> => {
    try {
      const json = (await fetchJsonWithTimeout(url, fetchFn, timeoutMs)) as OsrmTableResponse;
      if (
        json?.code !== "Ok" ||
        !Array.isArray(json.distances) ||
        !Array.isArray(json.durations) ||
        json.distances.length !== origins.length ||
        json.durations.length !== origins.length
      ) {
        return buildHaversineTableFallback(origins, destinations, mode);
      }

      const rawDistRows = json.distances as unknown[][];
      const rawDurRows = json.durations as unknown[][];
      const distancesKm: (number | null)[][] = [];
      const durationsMinutes: (number | null)[][] = [];
      let hasOsrmMeasurement = false;

      for (let i = 0; i < origins.length; i++) {
        const distRow: (number | null)[] = [];
        const durRow: (number | null)[] = [];
        const rawDistRow = Array.isArray(rawDistRows[i]) ? rawDistRows[i] : [];
        const rawDurRow = Array.isArray(rawDurRows[i]) ? rawDurRows[i] : [];

        for (let j = 0; j < destinations.length; j++) {
          const origin = origins[i];
          const dest = destinations[j];
          if (isSameCoord(origin, dest)) {
            distRow.push(0);
            durRow.push(0);
            continue;
          }

          const rawD = rawDistRow[j];
          const rawT = rawDurRow[j];
          const validD = typeof rawD === "number" && Number.isFinite(rawD) && rawD >= 0;
          const validT = typeof rawT === "number" && Number.isFinite(rawT) && rawT >= 0;

          if (validD && validT) {
            hasOsrmMeasurement = true;
            distRow.push(roundTableKm(rawD / 1000));
            durRow.push(toDurationMinutes(rawT));
          } else {
            if (validD || validT) {
              hasOsrmMeasurement = true;
            }
            const fallbackKm =
              calculateHaversineDistance(origin[0], origin[1], dest[0], dest[1]) / 1000;
            distRow.push(validD ? roundTableKm(rawD / 1000) : roundTableKm(fallbackKm));
            durRow.push(
              validT
                ? toDurationMinutes(rawT)
                : estimateTravelTimeMinutes(fallbackKm, mode)
            );
          }
        }
        distancesKm.push(distRow);
        durationsMinutes.push(durRow);
      }

      const allSameCoords = origins.every((o) =>
        destinations.every((d) => isSameCoord(o, d))
      );
      const source: RoadTableResult["source"] =
        hasOsrmMeasurement || allSameCoords ? "osrm" : "fallback";

      const result: RoadTableResult = {
        source,
        mode,
        distancesKm,
        durationsMinutes,
      };

      if (!options?.skipCache && source === "osrm") {
        writeCache(tableCache, cacheKey, result);
      }
      return result;
    } catch {
      return buildHaversineTableFallback(origins, destinations, mode);
    } finally {
      inFlightTables.delete(cacheKey);
    }
  })();

  if (!options?.skipCache) {
    inFlightTables.set(cacheKey, promise);
  }
  return promise;
}

export function clearRoutingCacheForTests(): void {
  routeCache.clear();
  tableCache.clear();
  inFlightRoutes.clear();
  inFlightTables.clear();
}
