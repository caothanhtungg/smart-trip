import { describe, expect, it } from "vitest";
import { selectHudNextStopMetrics } from "./use-road-route";
import type { RoadRouteResult } from "./routing-types";

describe("selectHudNextStopMetrics", () => {
  const stop1: [number, number] = [11.94, 108.44];

  it("returns 0 km and 0 min instead of shifting onto leg 1->2 when GPS coincides with Stop 1", () => {
    const routeWithTwoStops: RoadRouteResult = {
      source: "osrm",
      mode: "driving",
      coordinates: [
        [11.94, 108.44],
        [12.0463, 108.4358],
      ],
      totalDistanceKm: 12.5,
      totalDurationMinutes: 22,
      legs: [{ distanceKm: 12.5, durationMinutes: 22 }],
    };

    const metrics = selectHudNextStopMetrics(
      [11.94, 108.44],
      stop1,
      routeWithTwoStops,
      { distanceToNextStopKm: 0 },
      "driving"
    );

    expect(metrics).toEqual({
      distanceKm: 0,
      durationMinutes: 0,
      source: "osrm",
    });
  });

  it("uses legs[0] from OSRM route when userLocation differs from Stop 1", () => {
    const routeFromGps: RoadRouteResult = {
      source: "osrm",
      mode: "cycling",
      coordinates: [
        [11.93, 108.43],
        [11.94, 108.44],
        [12.04, 108.45],
      ],
      totalDistanceKm: 15.2,
      totalDurationMinutes: 60,
      legs: [
        { distanceKm: 2.3, durationMinutes: 9 },
        { distanceKm: 12.9, durationMinutes: 51 },
      ],
    };

    const metrics = selectHudNextStopMetrics(
      [11.93, 108.43],
      stop1,
      routeFromGps,
      { distanceToNextStopKm: 1.5 },
      "cycling"
    );

    expect(metrics).toEqual({
      distanceKm: 2.3,
      durationMinutes: 9,
      source: "osrm",
    });
  });
});
