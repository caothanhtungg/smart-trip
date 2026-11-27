import { describe, expect, it, vi } from "vitest";
import { fetchRoadRoute, hydratePoisWithRoadDistances } from "./routing-client";
import type { RoadsidePoi } from "@/lib/types/roadside";

describe("Routing Client Adapter", () => {
  it("fetches curved road route via POST /api/routing and returns osrm source", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe("/api/routing");
      expect(init?.method).toBe("POST");
      const parsed = JSON.parse(String(init?.body));
      expect(parsed).toEqual({
        action: "route",
        mode: "driving",
        waypoints: [
          [11.94, 108.44],
          [11.95, 108.46],
        ],
      });
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            source: "osrm",
            mode: "driving",
            coordinates: [
              [11.94, 108.44],
              [11.945, 108.45],
              [11.95, 108.46],
            ],
            totalDistanceKm: 4.1,
            totalDurationMinutes: 8,
            legs: [{ distanceKm: 4.1, durationMinutes: 8 }],
          },
        }),
        { status: 200 }
      );
    });

    const route = await fetchRoadRoute(
      [
        [11.94, 108.44],
        [11.95, 108.46],
      ],
      "driving",
      { fetchFn: fetchMock }
    );

    expect(route.source).toBe("osrm");
    expect(route.totalDistanceKm).toBe(4.1);
    expect(route.coordinates).toHaveLength(3);
  });

  it("falls back cleanly to Haversine when /api/routing errors, while rethrowing AbortError", async () => {
    const failFetch = vi.fn(async () => new Response("error", { status: 500 }));
    const fallback = await fetchRoadRoute(
      [
        [11.94, 108.44],
        [11.95, 108.46],
      ],
      "walking",
      { fetchFn: failFetch }
    );
    expect(fallback.source).toBe("fallback");
    expect(fallback.mode).toBe("walking");
    expect(fallback.totalDistanceKm).toBeGreaterThan(2);

    const abortErr = new DOMException("Aborted", "AbortError");
    const abortFetch = vi.fn(async () => {
      throw abortErr;
    });
    await expect(
      fetchRoadRoute(
        [
          [11.94, 108.44],
          [11.95, 108.46],
        ],
        "driving",
        { fetchFn: abortFetch }
      )
    ).rejects.toThrow("Aborted");
  });

  it("hydrates Roadside POIs with batch road distances and sorts ascending by real road distance", async () => {
    const pois: RoadsidePoi[] = [
      {
        id: "poi-a",
        name: "Trạm A (gần chim bay nhưng xa đường bộ)",
        type: "gas_station",
        address: "Đà Lạt",
        latitude: 11.945,
        longitude: 108.445,
        distanceKm: 1.0,
      },
      {
        id: "poi-b",
        name: "Trạm B (thuận đường bộ hơn)",
        type: "repair_shop",
        address: "Đà Lạt",
        latitude: 11.95,
        longitude: 108.46,
        distanceKm: 2.5,
      },
    ];

    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            source: "osrm",
            mode: "cycling",
            distancesKm: [[6.4, 2.2]],
            durationsMinutes: [[26, 9]],
          },
        }),
        { status: 200 }
      )
    );

    const hydrated = await hydratePoisWithRoadDistances(
      [11.94, 108.44],
      pois,
      "cycling",
      { fetchFn: fetchMock }
    );

    expect(hydrated.source).toBe("osrm");
    expect(hydrated.pois.map((p) => p.id)).toEqual(["poi-b", "poi-a"]);
    expect(hydrated.pois[0].distanceKm).toBe(2.2);
    expect(hydrated.pois[0].durationMinutes).toBe(9);
    expect(hydrated.pois[0].routeSource).toBe("osrm");
  });
});
