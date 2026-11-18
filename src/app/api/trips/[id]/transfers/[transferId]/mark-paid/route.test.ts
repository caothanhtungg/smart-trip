import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api/auth-guard", () => ({
  requireTripMembership: vi.fn(),
  isValidUuid: vi.fn((val: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val)
  ),
}));

vi.mock("../route", () => ({
  updateTransferStatus: vi.fn(),
}));

import { requireTripMembership } from "@/lib/api/auth-guard";
import { updateTransferStatus } from "../route";
import { POST } from "./route";

describe("POST /api/trips/[id]/transfers/[transferId]/mark-paid", () => {
  const tripId = "11111111-2222-4333-8444-555555555555";
  const transferId = "22222222-3333-4444-8555-666666666666";
  const mockMember = {
    id: "mem-1",
    tripId,
    userId: "usr-1",
    role: "MEMBER",
    status: "ACTIVE",
    displayName: "Thành viên 1",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireTripMembership).mockResolvedValue({
      member: mockMember,
    } as unknown as Awaited<ReturnType<typeof requireTripMembership>>);
    vi.mocked(updateTransferStatus).mockResolvedValue({
      id: transferId,
      status: "PAID",
      paymentMethod: "BANK_TRANSFER",
    } as unknown as Awaited<ReturnType<typeof updateTransferStatus>>);
  });

  it("defaults paymentMethod to BANK_TRANSFER when request body is empty", async () => {
    const req = new Request(`http://localhost/api/trips/${tripId}/transfers/${transferId}/mark-paid`, {
      method: "POST",
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId, transferId }) });
    expect(res.status).toBe(200);
    expect(updateTransferStatus).toHaveBeenCalledWith(
      tripId,
      transferId,
      { action: "MARK_PAID", paymentMethod: "BANK_TRANSFER" },
      mockMember
    );
  });

  it("forwards explicit valid paymentMethod CASH", async () => {
    const req = new Request(`http://localhost/api/trips/${tripId}/transfers/${transferId}/mark-paid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentMethod: "CASH" }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId, transferId }) });
    expect(res.status).toBe(200);
    expect(updateTransferStatus).toHaveBeenCalledWith(
      tripId,
      transferId,
      { action: "MARK_PAID", paymentMethod: "CASH" },
      mockMember
    );
  });

  it("rejects invalid paymentMethod or unknown body fields with 400 VALIDATION_ERROR", async () => {
    const req = new Request(`http://localhost/api/trips/${tripId}/transfers/${transferId}/mark-paid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentMethod: "CRYPTO" }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId, transferId }) });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("VALIDATION_ERROR");
    expect(updateTransferStatus).not.toHaveBeenCalled();
  });

  it("rejects malformed JSON body with 400 VALIDATION_ERROR", async () => {
    const req = new Request(`http://localhost/api/trips/${tripId}/transfers/${transferId}/mark-paid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId, transferId }) });
    expect(res.status).toBe(400);
    expect(updateTransferStatus).not.toHaveBeenCalled();
  });

  it("returns 404 for invalid UUID route params", async () => {
    const req = new Request("http://localhost/api/trips/bad/transfers/bad/mark-paid", {
      method: "POST",
    });

    const res = await POST(req, { params: Promise.resolve({ id: "bad", transferId: "bad" }) });
    expect(res.status).toBe(404);
  });
});
