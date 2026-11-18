import { beforeEach, describe, expect, it, vi } from "vitest";

const { handlerPostMock, checkPostgresRateLimitMock, consumeVerifiedEmailMock } = vi.hoisted(() => ({
  handlerPostMock: vi.fn(async () => Response.json({ ok: true }, { status: 200 })),
  checkPostgresRateLimitMock: vi.fn(),
  consumeVerifiedEmailMock: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {},
}));

vi.mock("better-auth", () => ({
  betterAuth: (options: Record<string, unknown>) => ({ options }),
}));

vi.mock("better-auth/adapters/prisma", () => ({
  prismaAdapter: vi.fn(() => ({})),
}));

vi.mock("better-auth/next-js", () => ({
  toNextJsHandler: () => ({
    GET: vi.fn(async () => new Response("ok")),
    POST: handlerPostMock,
  }),
}));

vi.mock("@/lib/api/rate-limit", () => ({
  getClientIp: vi.fn(() => "203.0.113.10"),
  checkPostgresRateLimit: checkPostgresRateLimitMock,
}));

vi.mock("@/lib/auth/otp-store", () => ({
  consumeVerifiedEmail: consumeVerifiedEmailMock,
}));

import { auth } from "@/lib/auth";
import { AppError } from "@/lib/api/errors";
import { POST } from "./route";

describe("Auth route handler & Pre-Account Takeover protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    checkPostgresRateLimitMock.mockResolvedValue({
      allowed: true,
      remaining: 5,
      limit: 10,
      resetAt: new Date(Date.now() + 60_000),
    });
    consumeVerifiedEmailMock.mockResolvedValue(true);
  });

  it("enforces requireLocalEmailVerified and omits blind emailVerified auto-verify hook on user creation", () => {
    expect(auth.options.account?.accountLinking?.requireLocalEmailVerified).toBe(true);
    expect("databaseHooks" in auth.options).toBe(false);
  });

  it("blocks unverified /api/auth/sign-up/email requests that bypass OTP verification (403 OTP_REQUIRED)", async () => {
    consumeVerifiedEmailMock.mockResolvedValueOnce(false);

    const req = new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Attacker",
        email: "victim@gmail.com",
        password: "Password123!",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error.code).toBe("OTP_REQUIRED");
    expect(handlerPostMock).not.toHaveBeenCalled();
  });

  it("forwards /api/auth/sign-up/email to Better Auth after consuming a valid email OTP grant", async () => {
    consumeVerifiedEmailMock.mockResolvedValueOnce(true);

    const req = new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Verified User",
        email: "verified@gmail.com",
        password: "Password123!",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(consumeVerifiedEmailMock).toHaveBeenCalledWith("verified@gmail.com");
    expect(handlerPostMock).toHaveBeenCalledTimes(1);
  });

  it("returns 429 TOO_MANY_REQUESTS when sign-in/email exceeds rate limit", async () => {
    checkPostgresRateLimitMock.mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      limit: 10,
      resetAt: new Date(Date.now() + 30_000),
    });

    const req = new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "user@example.com",
        password: "WrongPassword!",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(429);
    const json = await res.json();
    expect(json.error.code).toBe("TOO_MANY_REQUESTS");
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(handlerPostMock).not.toHaveBeenCalled();
  });

  it("returns structured JSON 500 RATE_LIMIT_ERROR when checkPostgresRateLimit throws AppError", async () => {
    checkPostgresRateLimitMock.mockRejectedValueOnce(
      new AppError("Không thể xác thực giới hạn tần suất truy cập. Vui lòng thử lại sau.", {
        statusCode: 500,
        code: "RATE_LIMIT_ERROR",
      })
    );

    const req = new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "user@example.com",
        password: "Password123!",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json).toEqual({
      success: false,
      error: {
        code: "RATE_LIMIT_ERROR",
        message: "Không thể xác thực giới hạn tần suất truy cập. Vui lòng thử lại sau.",
      },
    });
    expect(handlerPostMock).not.toHaveBeenCalled();
  });
});
