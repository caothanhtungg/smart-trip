import { describe, it, expect } from "vitest";
import {
  matchDestinationKey,
  resolveStrictDestinationKey,
  resolveHumanReadableDestinationFromCoords,
  findStrictItinerarySpotsForDestination,
  getItinerarySpotsForDestination,
  getExpenseSpotsForDestination,
  normalizeText,
} from "./destination-spots";

describe("destination-spots", () => {
  describe("normalizeText", () => {
    it("removes Vietnamese accents and converts to lower case", () => {
      expect(normalizeText("Vịnh Hạ Long")).toBe("vinh ha long");
      expect(normalizeText("Đà Nẵng")).toBe("da nang");
      expect(normalizeText("Thành phố Hồ Chí Minh")).toBe("thanh pho ho chi minh");
    });
  });

  describe("matchDestinationKey", () => {
    it("matches Ha Long when destination or trip name contains Ha Long or Quang Ninh", () => {
      expect(matchDestinationKey("Vịnh Hạ Long", "Du lịch cùng nhóm")).toBe("ha-long");
      expect(matchDestinationKey(undefined, "Chuyến đi Bãi Cháy")).toBe("ha-long");
      expect(matchDestinationKey("Quảng Ninh")).toBe("ha-long");
    });

    it("matches Da Lat", () => {
      expect(matchDestinationKey("Đà Lạt")).toBe("da-lat");
      expect(matchDestinationKey("Lâm Đồng")).toBe("da-lat");
    });

    it("matches Da Nang", () => {
      expect(matchDestinationKey("Đà Nẵng")).toBe("da-nang");
      expect(matchDestinationKey("Bà Nà Hills")).toBe("da-nang");
    });

    it("matches Hoi An", () => {
      expect(matchDestinationKey("Hội An")).toBe("hoi-an");
    });

    it("matches Ninh Binh", () => {
      expect(matchDestinationKey("Ninh Bình")).toBe("ninh-binh");
      expect(matchDestinationKey("Tràng An")).toBe("ninh-binh");
    });

    it("matches Sa Pa", () => {
      expect(matchDestinationKey("Sa Pa")).toBe("sa-pa");
      expect(matchDestinationKey(null, "Leo Fansipan")).toBe("sa-pa");
    });

    it("matches Ha Giang", () => {
      expect(matchDestinationKey("Hà Giang")).toBe("ha-giang");
      expect(matchDestinationKey("Đồng Văn")).toBe("ha-giang");
    });

    it("matches Phu Quoc", () => {
      expect(matchDestinationKey("Phú Quốc")).toBe("phu-quoc");
    });

    it("matches Nha Trang", () => {
      expect(matchDestinationKey("Nha Trang")).toBe("nha-trang");
    });

    it("matches Quy Nhon", () => {
      expect(matchDestinationKey("Quy Nhơn")).toBe("quy-nhon");
    });

    it("matches Hue", () => {
      expect(matchDestinationKey("Huế")).toBe("hue");
    });

    it("matches Vung Tau", () => {
      expect(matchDestinationKey("Vũng Tàu")).toBe("vung-tau");
    });

    it("matches Phan Thiet", () => {
      expect(matchDestinationKey("Phan Thiết")).toBe("phan-thiet");
      expect(matchDestinationKey("Mũi Né")).toBe("phan-thiet");
    });

    it("matches Cat Ba", () => {
      expect(matchDestinationKey("Cát Bà")).toBe("cat-ba");
      expect(matchDestinationKey("Vịnh Lan Hạ")).toBe("cat-ba");
    });

    it("matches Cao Bang", () => {
      expect(matchDestinationKey("Cao Bằng")).toBe("cao-bang");
      expect(matchDestinationKey("Thác Bản Giốc")).toBe("cao-bang");
    });

    it("fallbacks to ha-long for unknown or empty input", () => {
      expect(matchDestinationKey("", "")).toBe("ha-long");
      expect(matchDestinationKey("Nơi xa xôi")).toBe("ha-long");
    });
  });

  describe("resolveStrictDestinationKey & findStrictItinerarySpotsForDestination", () => {
    it("resolves Thừa Thiên Huế names, landmarks, and map coordinates without falling back to Hạ Long", () => {
      expect(resolveStrictDestinationKey("Thừa Thiên Huế", "Chuyến đi cuối tuần")).toBe("hue");
      expect(resolveStrictDestinationKey("Chùa Thiên Mụ, Hương Hồ", "")).toBe("hue");
      expect(resolveStrictDestinationKey("16.4637, 107.5909", "Đi chơi")).toBe("hue");
      // Prioritizes explicit destinationName over competing keywords in tripName
      expect(resolveStrictDestinationKey("Thừa Thiên Huế", "Hẹn bạn từ Hạ Long")).toBe("hue");

      const hueSpots = findStrictItinerarySpotsForDestination("Thừa Thiên Huế", "Nghỉ dưỡng");
      const names = hueSpots.map((s) => s.name);
      expect(names).toContain("Đại Nội Huế (Hoàng thành)");
      expect(names).toContain("Chùa Thiên Mụ");
      expect(names).not.toContain("Bảo tàng Quảng Ninh");
    });

    it("resolves all newly curated regions without falling back to Ha Long", () => {
      const cases: Array<[string, string]> = [
        ["Phong Nha - Kẻ Bàng, Quảng Bình", "phong-nha"],
        ["Côn Đảo, Bà Rịa - Vũng Tàu", "con-dao"],
        ["Thánh địa Mỹ Sơn, Quảng Nam", "my-son"],
        ["Thung lũng Mai Châu", "mai-chau"],
        ["Núi Bà Đen, Tây Ninh", "nui-ba-den"],
        ["Thị trấn Tam Đảo", "tam-dao"],
        ["Vườn Quốc gia Ba Vì", "ba-vi"],
        ["Núi Hàm Lợn, Sóc Sơn", "ham-lon"],
        ["Bãi biển Sầm Sơn, Thanh Hóa", "sam-son"],
        ["Quần thể Chùa Tam Chúc, Hà Nam", "tam-chuc"],
        ["Làng gốm Bát Tràng", "bat-trang"],
        ["Chợ nổi Cái Răng, Cần Thơ", "can-tho"],
      ];

      for (const [input, expectedKey] of cases) {
        expect(resolveStrictDestinationKey(input)).toBe(expectedKey);
        const spots = findStrictItinerarySpotsForDestination(input);
        expect(spots.length).toBeGreaterThan(0);
        expect(spots.some((s) => s.name === "Bảo tàng Quảng Ninh")).toBe(false);
      }
    });

    it("returns null and empty spots for unknown placeholders or far-away coordinates", () => {
      expect(resolveStrictDestinationKey("Chưa xác định", "Trip ABC")).toBeNull();
      expect(resolveStrictDestinationKey("Sao Hỏa", "Khám phá")).toBeNull();
      expect(resolveStrictDestinationKey("48.8566, 2.3522", "")).toBeNull();

      expect(findStrictItinerarySpotsForDestination("Chưa xác định", "Trip ABC")).toEqual([]);
      expect(findStrictItinerarySpotsForDestination("48.8566, 2.3522", "")).toEqual([]);

      expect(resolveHumanReadableDestinationFromCoords(16.4637, 107.5909)).toBe("TP. Huế, Thừa Thiên Huế");
      expect(resolveHumanReadableDestinationFromCoords(48.8566, 2.3522)).toBeNull();
    });
  });

  describe("getItinerarySpotsForDestination", () => {
    it("returns famous sightseeing spots around the destination (e.g. Ha Long)", () => {
      const spots = getItinerarySpotsForDestination("Vịnh Hạ Long");
      expect(spots.length).toBeGreaterThan(0);
      const names = spots.map((s) => s.name);
      expect(names).toContain("Bảo tàng Quảng Ninh");
      expect(names).toContain("Cung Quy hoạch, Hội chợ và Triển lãm (Cung Cá Heo)");
      expect(names).toContain("Bãi biển Bãi Cháy");
      expect(names).toContain("Cảng tàu khách quốc tế Hạ Long");
    });

    it("returns Da Lat spots when destination is Da Lat", () => {
      const spots = getItinerarySpotsForDestination("Đà Lạt");
      const names = spots.map((s) => s.name);
      expect(names).toContain("Quảng trường Lâm Viên");
      expect(names).toContain("Hồ Xuân Hương");
      expect(names).toContain("Chợ Đêm Đà Lạt");
    });

    it("returns Cao Bang spots when destination is Cao Bang or Ban Gioc", () => {
      const spots = getItinerarySpotsForDestination("Thác Bản Giốc & Non nước Cao Bằng");
      const names = spots.map((s) => s.name);
      expect(names).toContain("Thác Bản Giốc");
      expect(names).toContain("Động Ngườm Ngao");
      expect(names).toContain("Suối Lê Nin & Hang Pác Bó");
      expect(names).toContain("Hồ Thang Hen");
    });
  });

  describe("getExpenseSpotsForDestination", () => {
    it("returns specific expense places (restaurants, ticket counters, hotels) around Ha Long", () => {
      const spots = getExpenseSpotsForDestination("Vịnh Hạ Long");
      expect(spots.length).toBeGreaterThan(0);
      const names = spots.map((s) => s.name);
      expect(names).toContain("Nhà hàng Cua Vàng Bãi Cháy");
      expect(names).toContain("Nhà hàng Hải sản Hồng Hạnh 3");
      expect(names).toContain("Quán Sam Bà Tỵ");
      expect(names).toContain("Quầy vé Cảng tàu quốc tế Hạ Long");

      // Verify category typing
      const foodSpot = spots.find((s) => s.name === "Nhà hàng Cua Vàng Bãi Cháy");
      expect(foodSpot?.category).toBe("FOOD");
      const ticketSpot = spots.find((s) => s.name === "Quầy vé Cảng tàu quốc tế Hạ Long");
      expect(ticketSpot?.category).toBe("TICKET");
    });

    it("returns specific expense places around Da Lat", () => {
      const spots = getExpenseSpotsForDestination("Đà Lạt");
      const names = spots.map((s) => s.name);
      expect(names).toContain("Quán Lẩu bò Ba Toa Quán Gỗ");
      expect(names).toContain("Quán Bánh ướt lòng gà Long");
    });

    it("returns specific expense places around Cao Bang / Ban Gioc", () => {
      const spots = getExpenseSpotsForDestination("Thác Bản Giốc & Non nước Cao Bằng");
      const names = spots.map((s) => s.name);
      expect(names).toContain("Quầy vé KDL Thác Bản Giốc");
      expect(names).toContain("Quầy vé Động Ngườm Ngao");
      expect(names).toContain("Sài Gòn - Bản Giốc Resort");
      expect(names).toContain("Cây xăng Petrolimex 30 Trùng Khánh");
    });
  });
});
