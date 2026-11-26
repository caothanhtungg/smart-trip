import { beforeEach, describe, expect, it, vi } from "vitest";

const { hashPasswordMock, consumeSetPasswordGrantMock, findFirstMock, createMock, updateMock, requireAuthMock } = vi.hoisted(() => ({
  hashPasswordMock: vi.fn(),
  consumeSetPasswordGrantMock: vi.fn(),
  findFirstMock: vi.fn(),
  createMock: vi.fn(),
  updateMock: vi.fn(),
  requireAuthMock: vi.fn(),
}));

vi.mock("better-auth/crypto", () => ({ hashPassword: hashPasswordMock }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { account: { findFirst: findFirstMock, create: createMock, update: updateMock } },
}));
vi.mock("@/lib/auth/set-password-otp-store", () => ({
  consumeSetPasswordGrant: consumeSetPasswordGrantMock,
}));
vi.mock("@/lib/auth/session", () => ({ requireAuth: requireAuthMock }));

import { POST } from "./route";

const requestWithPassword = () => new Request("http://localhost/api/me/login-methods/set-password", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ password: "new-password-123" }),
});

describe("POST /api/me/login-methods/set-password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireAuthMock.mockResolvedValue({ user: { id: "user-id", email: "user@example.com" } });
    consumeSetPasswordGrantMock.mockResolvedValue(true);
    hashPasswordMock.mockResolvedValue("password-hash");
    findFirstMock.mockResolvedValue(null);
    createMock.mockResolvedValue({});
    updateMock.mockResolvedValue({});
  });

  it("creates a credential password after consuming the verified OTP grant", async () => {
    const response = await POST(requestWithPassword());

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, data: { hasPassword: true } });
    expect(consumeSetPasswordGrantMock).toHaveBeenCalledWith("user@example.com");
    expect(hashPasswordMock).toHaveBeenCalledWith("new-password-123");
    expect(findFirstMock).toHaveBeenCalledWith({
      where: { userId: "user-id", providerId: "credential" },
      select: { id: true },
    });
    expect(createMock).toHaveBeenCalledWith({
      data: { userId: "user-id", providerId: "credential", accountId: "user-id", password: "password-hash" },
    });
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("replaces an existing credential password after consuming the verified OTP grant", async () => {
    findFirstMock.mockResolvedValueOnce({ id: "credential-account-id" });

    const response = await POST(requestWithPassword());

    expect(response.status).toBe(200);
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "credential-account-id" },
      data: { password: "password-hash" },
    });
    expect(createMock).not.toHaveBeenCalled();
  });

  it("does not update the password without a verified OTP grant", async () => {
    consumeSetPasswordGrantMock.mockResolvedValueOnce(false);

    const response = await POST(requestWithPassword());

    expect(response.status).toBe(403);
    expect((await response.json()).error.code).toBe("OTP_REQUIRED");
    expect(hashPasswordMock).not.toHaveBeenCalled();
    expect(findFirstMock).not.toHaveBeenCalled();
  });

  it("rejects passwords outside the supported length", async () => {
    const request = new Request("http://localhost/api/me/login-methods/set-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "short" }),
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
    expect(consumeSetPasswordGrantMock).not.toHaveBeenCalled();
    expect(hashPasswordMock).not.toHaveBeenCalled();
  });
});
