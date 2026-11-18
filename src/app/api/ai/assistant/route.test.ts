import { describe, it, expect, vi, beforeEach } from "vitest";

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

import { requireAuth, UnauthorizedError, type AuthSession, type AuthUser } from "@/lib/auth/session";
import { checkPostgresRateLimit } from "@/lib/api/rate-limit";
import { POST } from "./route";

describe("Global AI Assistant API (POST /api/ai/assistant)", () => {
  const mockUser: AuthUser = {
    id: "usr-ai-1",
    email: "ai-user@smarttrip.vn",
    name: "Người dùng AI",
    emailVerified: true,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    image: null,
    displayName: "AI User",
    bankBin: null,
    bankAccountNo: null,
    bankAccountName: null,
    bankAccountKeyVersion: 1,
  };

  const mockSession: AuthSession = {
    id: "sess-ai-1",
    userId: "usr-ai-1",
    token: "tok-ai-1",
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
      remaining: 19,
      limit: 20,
      resetAt: new Date(Date.now() + 60_000),
    });
  });

  it("returns 401 when caller is not authenticated", async () => {
    vi.mocked(requireAuth).mockRejectedValueOnce(new UnauthorizedError());

    const req = new Request("http://localhost:3000/api/ai/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Gợi ý Đà Lạt" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 when message is missing or empty", async () => {
    const req = new Request("http://localhost:3000/api/ai/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);

    const json = await res.json();
    expect(json.success).toBe(false);
  });

  it("returns 429 when user or IP exceeds rate limit", async () => {
    vi.mocked(checkPostgresRateLimit).mockResolvedValueOnce({
      allowed: false,
      count: 21,
      remaining: 0,
      limit: 20,
      resetAt: new Date(Date.now() + 30_000),
    });

    const req = new Request("http://localhost:3000/api/ai/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Gợi ý homestay" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
  });

  it("generates travel suggestions for general queries even without trip context", async () => {
    const req = new Request("http://localhost:3000/api/ai/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Gợi ý homestay view đồi thông ở Đà Lạt",
        destination: "Đà Lạt",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.answer).toBeDefined();
    expect(json.data.suggestions).toBeDefined();
    expect(Array.isArray(json.data.suggestions)).toBe(true);
  });
});
