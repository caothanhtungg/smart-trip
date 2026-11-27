import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearRoutingCacheForTests,
  getRoadRoute,
  getRoadTable,
} from "./osrm-routing";
import { estimateTravelTimeMinutes } from "./roadside-format";

describe("OSRM Real Road Routing Service", () => {
  beforeEach(() => {
    clearRoutingCacheForTests();
    vi.restoreAllMocks();
  });

  it("maps TravelMode to FOSSGIS OSRM endpoints, swaps [lat,lng] <-> [lng,lat], and returns road geometry & legs", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      expect(url).toContain("https://routing.openstreetmap.de/routed-bike/route/v1/");
      expect(url).toContain("108.440000,11.940000;108.460000,11.950000");
      expect(url).toContain("geometries=geojson");
      expect(url).toContain("overview=full");

      return new Response(
        JSON.stringify({
          code: "Ok",
          routes: [
            {
              distance: 4250,
              duration: 900,
              geometry: {
                type: "LineString",
                coordinates: [
                  [108.44, 11.94],
                  [108.45, 11.945],
                  [108.46, 11.95],
                ],
              },
              legs: [{ distance: 4250, duration: 900 }],
            },
          ],
        }),
        { status: 200 }
      );
    });

    const result = await getRoadRoute(
      [
        [11.94, 108.44],
        [11.95, 108.46],
      ],
      "cycling",
      { fetchFn: fetchMock }
    );

    expect(result.source).toBe("osrm");
    expect(result.mode).toBe("cycling");
    expect(result.totalDistanceKm).toBe(4.3);
    expect(result.totalDurationMinutes).toBe(15);
    expect(result.coordinates).toEqual([
      [11.94, 108.44],
      [11.945, 108.45],
      [11.95, 108.46],
    ]);
    expect(result.legs).toEqual([{ distanceKm: 4.3, durationMinutes: 15 }]);
  });

  it("deduplicates consecutive identical coordinates and returns 0 without network call", async () => {
    const fetchMock = vi.fn();
    const result = await getRoadRoute(
      [
        [11.94, 108.44],
        [11.94, 108.44],
      ],
      "driving",
      { fetchFn: fetchMock }
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.totalDistanceKm).toBe(0);
    expect(result.totalDurationMinutes).toBe(0);
    expect(result.legs).toEqual([]);
  });

  it("falls back to Haversine with mode-specific speed on HTTP error or invalid code", async () => {
    const fetchMock = vi.fn(async () => new Response("Service Unavailable", { status: 503 }));

    const result = await getRoadRoute(
      [
        [11.94, 108.44],
        [11.95, 108.46],
      ],
      "walking",
      { fetchFn: fetchMock }
    );

    expect(result.source).toBe("fallback");
    expect(result.mode).toBe("walking");
    expect(result.coordinates).toEqual([
      [11.94, 108.44],
      [11.95, 108.46],
    ]);
    expect(result.totalDistanceKm).toBeGreaterThan(2);
    expect(result.totalDurationMinutes).toBe(
      estimateTravelTimeMinutes(result.totalDistanceKm, "walking")
    );
  });

  it("caches rounded-coordinate routes and coalesces concurrent identical calls", async () => {
    let calls = 0;
    const fetchMock = vi.fn(async () => {
      calls++;
      await new Promise((r) => setTimeout(r, 15));
      return new Response(
        JSON.stringify({
          code: "Ok",
          routes: [
            {
              distance: 2100,
              duration: 300,
              geometry: {
                type: "LineString",
                coordinates: [
                  [108.44, 11.94],
                  [108.45, 11.945],
                ],
              },
              legs: [{ distance: 2100, duration: 300 }],
            },
          ],
        }),
        { status: 200 }
      );
    });

    const waypoints: [number, number][] = [
      [11.94001, 108.44001],
      [11.94501, 108.45001],
    ];
    const [r1, r2] = await Promise.all([
      getRoadRoute(waypoints, "driving", { fetchFn: fetchMock }),
      getRoadRoute(waypoints, "driving", { fetchFn: fetchMock }),
    ]);

    expect(calls).toBe(1);
    expect(r1).toEqual(r2);

    // Subsequent call within TTL hits cache even with tiny coordinate jitter (< 0.00005 deg)
    const r3 = await getRoadRoute(
      [
        [11.94002, 108.44002],
        [11.94502, 108.45002],
      ],
      "driving",
      { fetchFn: fetchMock }
    );
    expect(calls).toBe(1);
    expect(r3.source).toBe("osrm");
  });

  it("handles OSRM /table responses and replaces partial null cells with Haversine fallback", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      expect(url).toContain("https://routing.openstreetmap.de/routed-foot/table/v1/");
      expect(url).toContain("annotations=distance,duration");
      return new Response(
        JSON.stringify({
          code: "Ok",
          distances: [[0, 3200, null]],
          durations: [[0, 2400, null]],
        }),
        { status: 200 }
      );
    });

    const table = await getRoadTable(
      [[11.94, 108.44]],
      [
        [11.94, 108.44],
        [11.95, 108.45],
        [11.98, 108.48],
      ],
      "walking",
      { fetchFn: fetchMock }
    );

    expect(table.source).toBe("osrm");
    expect(table.distancesKm[0][0]).toBe(0);
    expect(table.distancesKm[0][1]).toBe(3.2);
    expect(table.durationsMinutes[0][1]).toBe(40);
    // Null cell replaced seamlessly with Haversine estimate rather than NaN/null
    expect(table.distancesKm[0][2]).toBeGreaterThan(4);
    expect(table.durationsMinutes[0][2]).toBeGreaterThan(30);
  });

  it("supports TravelMode in estimateTravelTimeMinutes while preserving numeric speed overload", () => {
    expect(estimateTravelTimeMinutes(10, 40)).toBe(17);
    expect(estimateTravelTimeMinutes(10, "driving")).toBe(17);
    expect(estimateTravelTimeMinutes(10, "cycling")).toBe(46);
    expect(estimateTravelTimeMinutes(10, "walking")).toBe(153);
  });

  it("sends N coordinates once on self-matrix /table calls and preserves 1-meter precision", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      // 3 coords sent once (2 semicolons in path, no ?sources=... duplication)
      expect(url).toContain("108.440000,11.940000;108.450000,11.941000;108.460000,11.942000");
      expect(url).not.toContain("sources=");
      return new Response(
        JSON.stringify({
          code: "Ok",
          distances: [
            [0, 150, 240],
            [150, 0, 180],
            [240, 180, 0],
          ],
          durations: [
            [0, 120, 190],
            [120, 0, 145],
            [190, 145, 0],
          ],
        }),
        { status: 200 }
      );
    });

    const coords: [number, number][] = [
      [11.94, 108.44],
      [11.941, 108.45],
      [11.942, 108.46],
    ];
    const table = await getRoadTable(coords, coords, "walking", { fetchFn: fetchMock });

    expect(table.source).toBe("osrm");
    expect(table.distancesKm[0][1]).toBe(0.15);
    expect(table.distancesKm[0][2]).toBe(0.24);
  });

  it("tags all-null OSRM /table responses as fallback instead of osrm", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          code: "Ok",
          distances: [[null, null]],
          durations: [[null, null]],
        }),
        { status: 200 }
      )
    );

    const table = await getRoadTable(
      [[11.94, 108.44]],
      [
        [11.95, 108.45],
        [11.96, 108.46],
      ],
      "driving",
      { fetchFn: fetchMock }
    );

    expect(table.source).toBe("fallback");
    expect(table.distancesKm[0][0]).toBeGreaterThan(1);
  });
});
