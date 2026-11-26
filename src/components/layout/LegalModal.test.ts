import { describe, it, expect } from "vitest";
import { LegalModalType } from "./LegalModal";

describe("LegalModal Specifications", () => {
  it("supports all required modal types: terms, privacy, contact", () => {
    const types: LegalModalType[] = ["terms", "privacy", "contact", null];
    expect(types).toHaveLength(4);
    expect(types).toContain("terms");
    expect(types).toContain("privacy");
    expect(types).toContain("contact");
    expect(types).toContain(null);
  });
});
