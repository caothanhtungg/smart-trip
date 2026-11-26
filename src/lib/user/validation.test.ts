import { describe, it, expect } from "vitest";
import {
  normalizeAccountHolderName,
  formatAccountHolderInput,
  validateProfileForm,
  validateBankForm,
} from "./validation";

describe("formatAccountHolderInput", () => {
  it("converts lowercase accented names to uppercase unaccented while typing", () => {
    expect(formatAccountHolderInput("Nguyễn Phương Lan")).toBe("NGUYEN PHUONG LAN");
    expect(formatAccountHolderInput("đoàn")).toBe("DOAN");
  });

  it("preserves trailing spaces while typing so users can type subsequent words", () => {
    expect(formatAccountHolderInput("NGUYEN ")).toBe("NGUYEN ");
    expect(formatAccountHolderInput("Nguyễn ")).toBe("NGUYEN ");
    expect(formatAccountHolderInput("LE QUANG ")).toBe("LE QUANG ");
  });

  it("strips special characters and numbers", () => {
    expect(formatAccountHolderInput("Nguyễn @123 Văn")).toBe("NGUYEN VAN");
  });

  it("returns empty string for empty input", () => {
    expect(formatAccountHolderInput("")).toBe("");
  });
});

describe("normalizeAccountHolderName", () => {
  it("converts lowercase accented names to uppercase unaccented", () => {
    expect(normalizeAccountHolderName("Nguyễn Phương Lan")).toBe("NGUYEN PHUONG LAN");
    expect(normalizeAccountHolderName("trần tuấn huy")).toBe("TRAN TUAN HUY");
    expect(normalizeAccountHolderName("Lê Quang Minh")).toBe("LE QUANG MINH");
  });

  it("handles Vietnamese letter 'đ' and 'Đ' correctly", () => {
    expect(normalizeAccountHolderName("Đặng Thị Đoan")).toBe("DANG THI DOAN");
    expect(normalizeAccountHolderName("đoàn văn hậu")).toBe("DOAN VAN HAU");
  });

  it("removes special characters and collapses excess whitespace", () => {
    expect(normalizeAccountHolderName("  Nguyễn   Văn -- A  ")).toBe("NGUYEN VAN A");
    expect(normalizeAccountHolderName("Lê @Hà!#")).toBe("LE HA");
  });

  it("returns empty string for empty input", () => {
    expect(normalizeAccountHolderName("")).toBe("");
    expect(normalizeAccountHolderName("   ")).toBe("");
  });
});

describe("validateProfileForm", () => {
  const validData = {
    fullName: "Nguyễn Phương Lan",
    displayName: "Lan",
  };

  it("passes for valid profile data", () => {
    const res = validateProfileForm(validData);
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
  });

  it("fails when full name is empty or whitespace only", () => {
    const res = validateProfileForm({ ...validData, fullName: "   " });
    expect(res.isValid).toBe(false);
    expect(res.errors.fullName).toBeDefined();
  });

  it("fails when full name is less than 2 characters", () => {
    const res = validateProfileForm({ ...validData, fullName: "A" });
    expect(res.isValid).toBe(false);
    expect(res.errors.fullName).toContain("2 ký tự");
  });

  it("fails when full name exceeds 100 characters", () => {
    const longName = "A".repeat(101);
    const res = validateProfileForm({ ...validData, fullName: longName });
    expect(res.isValid).toBe(false);
    expect(res.errors.fullName).toBeDefined();
  });

  it("fails when display name is empty", () => {
    const res = validateProfileForm({ ...validData, displayName: "" });
    expect(res.isValid).toBe(false);
    expect(res.errors.displayName).toBeDefined();
  });

  it("fails when display name is less than 2 characters", () => {
    const res = validateProfileForm({ ...validData, displayName: "L" });
    expect(res.isValid).toBe(false);
    expect(res.errors.displayName).toBeDefined();
  });
});

describe("validateBankForm", () => {
  const validBank = {
    bankBin: "970436", // Vietcombank
    bankName: "Vietcombank",
    accountNumber: "0071001234567",
    accountHolder: "NGUYEN PHUONG LAN",
  };

  it("passes for valid bank data", () => {
    const res = validateBankForm(validBank);
    expect(res.isValid).toBe(true);
    expect(res.errors).toEqual({});
  });

  it("fails when bankBin is invalid or empty", () => {
    const res1 = validateBankForm({ ...validBank, bankBin: "" });
    expect(res1.isValid).toBe(false);
    expect(res1.errors.bankBin).toBeDefined();

    const res2 = validateBankForm({ ...validBank, bankBin: "999999" });
    expect(res2.isValid).toBe(false);
    expect(res2.errors.bankBin).toBeDefined();
  });

  it("fails when account number is empty, too short, or has invalid characters", () => {
    expect(validateBankForm({ ...validBank, accountNumber: "" }).isValid).toBe(false);
    expect(validateBankForm({ ...validBank, accountNumber: "12345" }).isValid).toBe(false);
    expect(validateBankForm({ ...validBank, accountNumber: "123 456 789" }).isValid).toBe(false);
    expect(validateBankForm({ ...validBank, accountNumber: "12345-6789" }).isValid).toBe(false);
    expect(validateBankForm({ ...validBank, accountNumber: "123456abcd" }).isValid).toBe(false);
    expect(validateBankForm({ ...validBank, accountNumber: "ABC123456" }).isValid).toBe(false);
  });

  it("fails when account holder is empty or too short", () => {
    expect(validateBankForm({ ...validBank, accountHolder: "" }).isValid).toBe(false);
    expect(validateBankForm({ ...validBank, accountHolder: "A" }).isValid).toBe(false);
  });
});
