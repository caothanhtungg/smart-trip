import { beforeEach, describe, expect, it, vi } from "vitest";

const { verification } = vi.hoisted(() => ({
  verification: {
    create: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    verification,
    $transaction: vi.fn(async (callback: (tx: { verification: typeof verification }) => unknown) =>
      callback({ verification })
    ),
  },
}));

import {
  consumeVerifiedEmail,
  generateOtp,
  saveOtp,
  verifyOtp,
} from "./otp-store";

describe("OTP Store (otp-store.ts)", () => {
  const testEmail = "traveler@smarttrip.vn";
  const record = {
    id: "otp-record",
    identifier: `email-otp:${testEmail}`,
    value: "",
    expiresAt: new Date(Date.now() + 60_000),
    createdAt: new Date(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    verification.deleteMany.mockResolvedValue({ count: 1 });
    verification.updateMany.mockResolvedValue({ count: 1 });
  });

  it("generates a six-digit OTP, including leading zeroes", () => {
    expect(generateOtp()).toMatch(/^\d{6}$/);
  });

  it("stores only a hash and verifies a matching OTP once, granting email verification token", async () => {
    await saveOtp(testEmail, "123456");
    const savedValue = vi.mocked(verification.create).mock.calls[0][0].data.value;
    expect(savedValue).not.toContain("123456");

    verification.findFirst.mockResolvedValue({ ...record, value: savedValue });
    await expect(verifyOtp(testEmail, "123456")).resolves.toEqual({ valid: true });
    expect(verification.deleteMany).toHaveBeenCalledWith({
      where: { id: record.id, value: savedValue },
    });
    expect(verification.create).toHaveBeenLastCalledWith({
      data: expect.objectContaining({
        identifier: `email-verified:${testEmail}`,
      }),
    });
  });

  it("fails gracefully when a concurrent request already consumed the OTP", async () => {
    await saveOtp(testEmail, "123456");
    const savedValue = vi.mocked(verification.create).mock.calls[0][0].data.value;

    verification.findFirst.mockResolvedValue({ ...record, value: savedValue });
    verification.deleteMany.mockResolvedValue({ count: 0 });

    await expect(verifyOtp(testEmail, "123456")).resolves.toEqual({
      valid: false,
      reason: "NOT_FOUND",
    });
  });

  it("increments attempts atomically with compare-and-swap for an incorrect OTP", async () => {
    await saveOtp(testEmail, "654321");
    const savedValue = vi.mocked(verification.create).mock.calls[0][0].data.value;
    verification.findFirst.mockResolvedValue({ ...record, value: savedValue });

    await expect(verifyOtp(testEmail, "111111")).resolves.toEqual({
      valid: false,
      reason: "INCORRECT",
    });
    expect(verification.updateMany).toHaveBeenCalledWith({
      where: { id: record.id, value: savedValue },
      data: { value: expect.stringContaining(":1") },
    });
  });

  it("rejects non-existent OTP requests", async () => {
    verification.findFirst.mockResolvedValue(null);
    await expect(verifyOtp("unknown@nowhere.com", "123456")).resolves.toEqual({
      valid: false,
      reason: "NOT_FOUND",
    });
  });

  it("consumes the email-verified grant at most once and rejects expired or missing grants", async () => {
    verification.findFirst.mockResolvedValueOnce(null);
    await expect(consumeVerifiedEmail(testEmail)).resolves.toBe(false);

    verification.findFirst.mockResolvedValueOnce({
      id: "grant-expired",
      identifier: `email-verified:${testEmail}`,
      value: "grant-uuid",
      expiresAt: new Date(Date.now() - 1000),
      createdAt: new Date(),
    });
    await expect(consumeVerifiedEmail(testEmail)).resolves.toBe(false);

    verification.findFirst.mockResolvedValueOnce({
      id: "grant-valid",
      identifier: `email-verified:${testEmail}`,
      value: "grant-uuid",
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
    });
    verification.deleteMany.mockResolvedValueOnce({ count: 1 });
    await expect(consumeVerifiedEmail(testEmail)).resolves.toBe(true);
  });
});
