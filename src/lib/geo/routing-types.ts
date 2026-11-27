export type TravelMode = "driving" | "cycling" | "walking";

export type RoutingDataSource = "osrm" | "fallback";

export interface RoadRouteLeg {
  distanceKm: number;
  durationMinutes: number;
}

export interface RoadRouteResult {
  source: RoutingDataSource;
  mode: TravelMode;
  coordinates: [number, number][];
  totalDistanceKm: number;
  totalDurationMinutes: number;
  legs: RoadRouteLeg[];
}

export interface RoadTableResult {
  source: RoutingDataSource;
  mode: TravelMode;
  distancesKm: (number | null)[][];
  durationsMinutes: (number | null)[][];
}

export const TRAVEL_MODE_SPEED_KMH: Record<TravelMode, number> = {
  driving: 40,
  cycling: 15,
  walking: 4.5,
};
