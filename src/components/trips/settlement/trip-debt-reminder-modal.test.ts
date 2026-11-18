import { describe, expect, it } from "vitest";
import {
  buildDebtReminderMessages,
  resolveReminderBankInfo,
} from "./trip-debt-reminder-modal";

describe("TripDebtReminderModal helpers", () => {
  it("never falls back to mock bank accounts for real UUID recipient IDs", () => {
    const realUuid = "11111111-2222-4333-8444-555555555555";
    expect(resolveReminderBankInfo(realUuid)).toBeUndefined();

    const msgs = buildDebtReminderMessages({
      amount: 250000,
      tripName: "Đà Lạt",
      fromName: "An",
      toName: "Bình",
      bankInfo: resolveReminderBankInfo(realUuid),
    });

    expect(msgs.POLITE).not.toContain("STK:");
    expect(msgs.SHORT_QR).not.toContain("STK:");
  });

  it("includes explicit bank info when provided", () => {
    const info = resolveReminderBankInfo("11111111-2222-4333-8444-555555555555", {
      bankName: "VCB",
      accountNumber: "**** 9999",
    });

    expect(info).toEqual({ bankName: "VCB", accountNumber: "**** 9999" });

    const msgs = buildDebtReminderMessages({
      amount: 250000,
      tripName: "Đà Lạt",
      fromName: "An",
      toName: "Bình",
      bankInfo: info,
    });

    expect(msgs.POLITE).toContain("VCB - STK: **** 9999");
  });
});
