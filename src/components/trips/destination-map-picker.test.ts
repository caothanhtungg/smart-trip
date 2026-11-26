import { describe, expect, it } from "vitest";
import {
  formatCustomDestinationCoordinates,
  resolveDestinationMetadata,
  POPULAR_DESTINATION_CHIPS,
} from "./destination-map-picker";

describe("formatCustomDestinationCoordinates", () => {
  it("formats a location selected directly on the map with four decimal places", () => {
    expect(formatCustomDestinationCoordinates(11.940419, 108.458313)).toBe("11.9404, 108.4583");
  });

  it("preserves negative coordinates for locations outside Vietnam", () => {
    expect(formatCustomDestinationCoordinates(-33.86882, 151.209296)).toBe("-33.8688, 151.2093");
  });
});

describe("resolveDestinationMetadata", () => {
  it("resolves rich metadata for known Vietnamese destinations (Đà Lạt)", () => {
    const meta = resolveDestinationMetadata("Đà Lạt");
    expect(meta).not.toBeNull();
    expect(meta?.displayName).toContain("Đà Lạt");
    expect(meta?.province).toBe("Lâm Đồng");
    expect(meta?.photoUrl).toBeDefined();
    expect(meta?.photoUrl.startsWith("http") || meta?.photoUrl.startsWith("/images/")).toBe(true);
  });

  it("resolves rich metadata for Phú Quốc", () => {
    const meta = resolveDestinationMetadata("Phú Quốc");
    expect(meta).not.toBeNull();
    expect(meta?.displayName).toContain("Phú Quốc");
    expect(meta?.province).toBe("Kiên Giang");
    expect(meta?.photoUrl).toBeDefined();
  });

  it("recognizes coordinate strings and marks isCoords: true", () => {
    const meta = resolveDestinationMetadata("11.9404, 108.4583");
    expect(meta).not.toBeNull();
    expect(meta?.displayName).toBe("Tọa độ: 11.9404, 108.4583");
    expect(meta?.isCoords).toBe(true);
  });

  it("handles freeform destinations with fallback photo", () => {
    const meta = resolveDestinationMetadata("Cửa Lò, Nghệ An");
    expect(meta).not.toBeNull();
    expect(meta?.displayName).toBe("Cửa Lò, Nghệ An");
    expect(meta?.photoUrl).toBeDefined();
  });

  it("returns null for empty or whitespace destination", () => {
    expect(resolveDestinationMetadata("")).toBeNull();
    expect(resolveDestinationMetadata("   ")).toBeNull();
  });
});

describe("POPULAR_DESTINATION_CHIPS", () => {
  it("contains essential travel destinations in Vietnam including TP. Huế", () => {
    const chipNames = POPULAR_DESTINATION_CHIPS.map((c) => c.name);
    expect(chipNames).toContain("Đà Lạt");
    expect(chipNames).toContain("TP. Huế");
    expect(chipNames).toContain("Phú Quốc");
    expect(chipNames).toContain("Sa Pa");
    expect(chipNames).toContain("Vịnh Hạ Long");
  });
});
