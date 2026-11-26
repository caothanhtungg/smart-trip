import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  checkPostgresRateLimitMock,
  generateOtpMock,
  requireAuthMock,
  saveSetPasswordOtpMock,
  sendEmailOtpMock,
} = vi.hoisted(() => ({
  checkPostgresRateLimitMock: vi.fn(),
  generateOtpMock: vi.fn(),
  requireAuthMock: vi.fn(),
  saveSetPasswordOtpMock: vi.fn(),
  sendEmailOtpMock: vi.fn(),
}));

vi.mock("@/lib/api/rate-limit", () => ({
  checkPostgresRateLimit: checkPostgresRateLimitMock,
  getClientIp: vi.fn(() => "203.0.113.10"),
}));
vi.mock("@/lib/auth/otp-store", () => ({ generateOtp: generateOtpMock }));
vi.mock("@/lib/auth/set-password-otp-store", () => ({
  saveSetPasswordOtp: saveSetPasswordOtpMock,
}));
vi.mock("@/lib/auth/session", () => ({ requireAuth: requireAuthMock }));
vi.mock("@/lib/email/resend-service", () => ({ sendEmailOtp: sendEmailOtpMock }));

import {
  POST,
  SET_PASSWORD_OTP_SEND_LIMIT,
  SET_PASSWORD_OTP_SEND_WINDOW_SECONDS,
} from "./route";

describe("POST /api/me/login-methods/send-otp", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuthMock.mockResolvedValue({
      user: { id: "user-1", email: "user@example.com", name: "Nguyễn A" },
    });
    checkPostgresRateLimitMock.mockResolvedValue({
      allowed: true,
      remaining: 2,
      limit: SET_PASSWORD_OTP_SEND_LIMIT,
      resetAt: new Date(Date.now() + SET_PASSWORD_OTP_SEND_WINDOW_SECONDS * 1_000),
    });
    generateOtpMock.mockReturnValue("123456");
    sendEmailOtpMock.mockResolvedValue({ success: true, messageId: "email-1" });
    saveSetPasswordOtpMock.mockResolvedValue(undefined);
  });

  it("sends and persists a password-setup OTP for the authenticated user", async () => {
    const response = await POST(new Request("http://localhost/api/me/login-methods/send-otp", { method: "POST" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, data: { delivered: true } });
    expect(sendEmailOtpMock).toHaveBeenCalledWith({
      to: "user@example.com",
      otp: "123456",
      userName: "Nguyễn A",
    });
    expect(saveSetPasswordOtpMock).toHaveBeenCalledWith("user@example.com", "123456");
  });

  it("does not save an OTP when email delivery fails", async () => {
    sendEmailOtpMock.mockResolvedValueOnce({ success: false, error: "MISSING_API_KEY" });

    const response = await POST(new Request("http://localhost/api/me/login-methods/send-otp", { method: "POST" }));

    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("OTP_DELIVERY_UNAVAILABLE");
    expect(saveSetPasswordOtpMock).not.toHaveBeenCalled();
  });

  it("returns Retry-After and rate-limit headers when the request is throttled", async () => {
    checkPostgresRateLimitMock.mockResolvedValueOnce({
      allowed: false,
      remaining: 0,
      limit: SET_PASSWORD_OTP_SEND_LIMIT,
      resetAt: new Date(Date.now() + 30_000),
    });

    const response = await POST(new Request("http://localhost/api/me/login-methods/send-otp", { method: "POST" }));

    expect(response.status).toBe(429);
    expect((await response.json()).error.code).toBe("TOO_MANY_REQUESTS");
    expect(response.headers.get("Retry-After")).toBeTruthy();
    expect(response.headers.get("X-RateLimit-Limit")).toBe(String(SET_PASSWORD_OTP_SEND_LIMIT));
    expect(sendEmailOtpMock).not.toHaveBeenCalled();
  });
});
