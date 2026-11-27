import { calculateHaversineDistance } from "./distance";
import { estimateTravelTimeMinutes } from "./roadside-format";
import type {
  RoadRouteLeg,
  RoadRouteResult,
  RoadTableResult,
  TravelMode,
} from "./routing-types";

export function roundKm(distanceKm: number): number {
  return Math.round(distanceKm * 10) / 10;
}

/**
 * Keeps 1-meter precision (0.001 km) in distance matrices so short urban/walking hops
 * are not tied by 100 m display rounding during TSP 2-Opt optimization.
 */
export function roundTableKm(distanceKm: number): number {
  return Math.round(distanceKm * 1000) / 1000;
}

export function isValidGeoCoordinate(pt: readonly [number, number]): boolean {
  return (
    Number.isFinite(pt[0]) &&
    Number.isFinite(pt[1]) &&
    pt[0] >= -90 &&
    pt[0] <= 90 &&
    pt[1] >= -180 &&
    pt[1] <= 180
  );
}

export function isSameCoord(a: [number, number], b: [number, number]): boolean {
  return Math.abs(a[0] - b[0]) < 1e-5 && Math.abs(a[1] - b[1]) < 1e-5;
}

/**
 * Collapses consecutive identical coordinates to avoid degenerate zero-length routing requests.
 */
export function dedupeConsecutiveWaypoints(
  waypoints: readonly [number, number][]
): [number, number][] {
  const deduped: [number, number][] = [];
  for (const pt of waypoints) {
    if (!isValidGeoCoordinate(pt)) continue;
    const prev = deduped[deduped.length - 1];
    if (!prev || !isSameCoord(prev, pt)) {
      deduped.push([pt[0], pt[1]]);
    }
  }
  return deduped;
}

/**
 * Deterministic Haversine straight-line fallback route used when OSRM is unreachable or < 2 stops.
 */
export function buildHaversineRouteFallback(
  waypoints: readonly [number, number][],
  mode: TravelMode = "driving"
): RoadRouteResult {
  const clean = dedupeConsecutiveWaypoints(waypoints);
  if (clean.length < 2) {
    return {
      source: "fallback",
      mode,
      coordinates: clean,
      totalDistanceKm: 0,
      totalDurationMinutes: 0,
      legs: [],
    };
  }

  const legs: RoadRouteLeg[] = [];
  let rawTotalKm = 0;

  for (let i = 0; i < clean.length - 1; i++) {
    const legKm =
      calculateHaversineDistance(
        clean[i][0],
        clean[i][1],
        clean[i + 1][0],
        clean[i + 1][1]
      ) / 1000;
    const roundedLegKm = roundKm(legKm);
    const legMinutes = estimateTravelTimeMinutes(legKm, mode);
    rawTotalKm += legKm;
    legs.push({
      distanceKm: roundedLegKm,
      durationMinutes: legMinutes,
    });
  }

  const totalDistanceKm = roundKm(rawTotalKm);
  const totalDurationMinutes = estimateTravelTimeMinutes(rawTotalKm, mode);

  return {
    source: "fallback",
    mode,
    coordinates: clean,
    totalDistanceKm,
    totalDurationMinutes,
    legs,
  };
}

/**
 * Deterministic Haversine straight-line distance/duration matrix fallback.
 */
export function buildHaversineTableFallback(
  origins: readonly [number, number][],
  destinations: readonly [number, number][],
  mode: TravelMode = "driving"
): RoadTableResult {
  const distancesKm: (number | null)[][] = [];
  const durationsMinutes: (number | null)[][] = [];

  for (const origin of origins) {
    const rowDist: (number | null)[] = [];
    const rowDur: (number | null)[] = [];
    for (const dest of destinations) {
      if (!isValidGeoCoordinate(origin) || !isValidGeoCoordinate(dest)) {
        rowDist.push(null);
        rowDur.push(null);
      } else if (isSameCoord(origin, dest)) {
        rowDist.push(0);
        rowDur.push(0);
      } else {
        const km =
          calculateHaversineDistance(origin[0], origin[1], dest[0], dest[1]) /
          1000;
        rowDist.push(roundTableKm(km));
        rowDur.push(estimateTravelTimeMinutes(km, mode));
      }
    }
    distancesKm.push(rowDist);
    durationsMinutes.push(rowDur);
  }

  return {
    source: "fallback",
    mode,
    distancesKm,
    durationsMinutes,
  };
}
