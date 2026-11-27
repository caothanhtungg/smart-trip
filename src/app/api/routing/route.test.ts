import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({
  requireAuth: vi.fn(),
  UnauthorizedError: class UnauthorizedError extends Error {
    constructor(message = "Yêu cầu đăng nhập để thực hiện thao tác này.") {
      super(message);
      this.name = "UnauthorizedError";
    }
  },
}));

vi.mock("@/lib/api/rate-limit", () => ({
  getClientIp: vi.fn(() => "127.0.0.1"),
  checkPostgresRateLimit: vi.fn(),
}));

vi.mock("@/lib/geo/osrm-routing", () => ({
  getRoadRoute: vi.fn(),
  getRoadTable: vi.fn(),
}));

import {
  requireAuth,
  UnauthorizedError,
  type AuthSession,
  type AuthUser,
} from "@/lib/auth/session";
import { checkPostgresRateLimit } from "@/lib/api/rate-limit";
import { getRoadRoute, getRoadTable } from "@/lib/geo/osrm-routing";
import { POST } from "./route";

describe("POST /api/routing", () => {
  const mockUser: AuthUser = {
    id: "usr-route-1",
    email: "route-user@smarttrip.vn",
    name: "Route User",
    emailVerified: true,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    image: null,
    displayName: "Route User",
    bankBin: null,
    bankAccountNo: null,
    bankAccountName: null,
    bankAccountKeyVersion: 1,
  };

  const mockSession: AuthSession = {
    id: "sess-route-1",
    userId: "usr-route-1",
    token: "tok-route-1",
    expiresAt: new Date(Date.now() + 86_400_000),
    createdAt: new Date(),
    updatedAt: new Date(),
    ipAddress: null,
    userAgent: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuth).mockResolvedValue({
      user: mockUser,
      session: mockSession,
    });
    vi.mocked(checkPostgresRateLimit).mockResolvedValue({
      allowed: true,
      count: 1,
      remaining: 29,
      limit: 30,
      resetAt: new Date(Date.now() + 60_000),
    });
  });

  it("returns 401 when caller is not authenticated", async () => {
    vi.mocked(requireAuth).mockRejectedValueOnce(new UnauthorizedError());

    const req = new Request("http://localhost:3000/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "route",
        mode: "driving",
        waypoints: [
          [11.94, 108.44],
          [11.95, 108.46],
        ],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 429 with rate-limit headers when rate limit is exceeded", async () => {
    vi.mocked(checkPostgresRateLimit).mockResolvedValueOnce({
      allowed: false,
      count: 31,
      remaining: 0,
      limit: 30,
      resetAt: new Date(Date.now() + 30_000),
    });

    const req = new Request("http://localhost:3000/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "route",
        mode: "driving",
        waypoints: [
          [11.94, 108.44],
          [11.95, 108.46],
        ],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(res.headers.get("X-RateLimit-Limit")).toBe("30");
  });

  it("returns 400 for invalid mode, out-of-range coordinates, or < 2 waypoints", async () => {
    const req1 = new Request("http://localhost:3000/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "route",
        mode: "flying",
        waypoints: [
          [11.94, 108.44],
          [11.95, 108.46],
        ],
      }),
    });
    expect((await POST(req1)).status).toBe(400);

    const req2 = new Request("http://localhost:3000/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "route",
        mode: "driving",
        waypoints: [[95, 108.44], [11.95, 108.46]],
      }),
    });
    expect((await POST(req2)).status).toBe(400);

    const req3 = new Request("http://localhost:3000/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "route",
        mode: "driving",
        waypoints: [[11.94, 108.44]],
      }),
    });
    expect((await POST(req3)).status).toBe(400);
  });

  it("dispatches action=route to getRoadRoute and returns 200 envelope", async () => {
    vi.mocked(getRoadRoute).mockResolvedValueOnce({
      source: "osrm",
      mode: "driving",
      coordinates: [
        [11.94, 108.44],
        [11.945, 108.45],
        [11.95, 108.46],
      ],
      totalDistanceKm: 4.2,
      totalDurationMinutes: 8,
      legs: [{ distanceKm: 4.2, durationMinutes: 8 }],
    });

    const req = new Request("http://localhost:3000/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "route",
        mode: "driving",
        waypoints: [
          [11.94, 108.44],
          [11.95, 108.46],
        ],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.source).toBe("osrm");
    expect(json.data.totalDistanceKm).toBe(4.2);
    expect(getRoadRoute).toHaveBeenCalledWith(
      [
        [11.94, 108.44],
        [11.95, 108.46],
      ],
      "driving"
    );
  });

  it("dispatches action=table to getRoadTable and returns 200 envelope", async () => {
    vi.mocked(getRoadTable).mockResolvedValueOnce({
      source: "fallback",
      mode: "walking",
      distancesKm: [[1.5, 2.3]],
      durationsMinutes: [[23, 35]],
    });

    const req = new Request("http://localhost:3000/api/routing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "table",
        mode: "walking",
        origins: [[11.94, 108.44]],
        destinations: [
          [11.95, 108.45],
          [11.96, 108.46],
        ],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.source).toBe("fallback");
    expect(json.data.distancesKm).toEqual([[1.5, 2.3]]);
    expect(getRoadTable).toHaveBeenCalledWith(
      [[11.94, 108.44]],
      [
        [11.95, 108.45],
        [11.96, 108.46],
      ],
      "walking"
    );
  });
});
