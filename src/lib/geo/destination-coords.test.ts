import { describe, it, expect } from 'vitest';
import {
  getDestinationCoordinates,
  resolveItemCoordinates,
} from './destination-coords';

describe('destination-coords', () => {
  describe('getDestinationCoordinates', () => {
    it('returns Da Lat coordinates for Da Lat destination string', () => {
      const coords = getDestinationCoordinates('Thành phố Đà Lạt, Lâm Đồng');
      expect(coords).toEqual([11.9404, 108.4583]);
    });

    it('returns Hanoi coordinates for Hanoi destination string', () => {
      const coords = getDestinationCoordinates('Thủ đô Hà Nội');
      expect(coords).toEqual([21.0285, 105.8542]);
    });

    it('returns Da Nang coordinates for Da Nang destination string', () => {
      const coords = getDestinationCoordinates('Đà Nẵng');
      expect(coords).toEqual([16.0544, 108.2022]);
    });

    it('returns Con Dao coordinates for Con Dao destination string', () => {
      const coords = getDestinationCoordinates('Quần đảo Côn Đảo, Bà Rịa - Vũng Tàu');
      expect(coords).toEqual([8.6836, 106.6094]);
    });

    it('returns Mui Ne coordinates for Mui Ne destination string', () => {
      const coords = getDestinationCoordinates('Mũi Né – Phan Thiết, Bình Thuận');
      expect(coords).toEqual([10.9486, 108.2961]);
    });

    it('returns Mai Chau coordinates for Mai Chau destination string', () => {
      const coords = getDestinationCoordinates('Thung lũng Mai Châu, Hòa Bình');
      expect(coords).toEqual([20.6582, 105.0833]);
    });

    it('returns Nui Ba Den coordinates for Nui Ba Den destination string', () => {
      const coords = getDestinationCoordinates('Núi Bà Đen, Tây Ninh');
      expect(coords).toEqual([11.3739, 106.1742]);
    });

    it('returns Ba Na Hills coordinates for Ba Na Hills destination string', () => {
      const coords = getDestinationCoordinates('Sun World Ba Na Hills, Đà Nẵng');
      expect(coords).toEqual([15.9951, 107.9961]);
    });

    it('returns Tam Dao coordinates for Tam Dao destination string', () => {
      const coords = getDestinationCoordinates('Thị trấn Tam Đảo, Vĩnh Phúc');
      expect(coords).toEqual([21.4563, 105.6438]);
    });

    it('returns Ba Vi coordinates for Ba Vi destination string', () => {
      const coords = getDestinationCoordinates('Vườn Quốc gia Ba Vì, Hà Nội');
      expect(coords).toEqual([21.0811, 105.3769]);
    });

    it('returns Ham Lon coordinates for Ham Lon destination string', () => {
      const coords = getDestinationCoordinates('Núi Hàm Lợn, Sóc Sơn, Hà Nội');
      expect(coords).toEqual([21.2981, 105.7836]);
    });

    it('returns Sam Son coordinates for Sam Son destination string', () => {
      const coords = getDestinationCoordinates('Bãi biển Sầm Sơn, Thanh Hóa');
      expect(coords).toEqual([19.7408, 105.9056]);
    });

    it('returns Tam Chuc coordinates for Tam Chuc destination string', () => {
      const coords = getDestinationCoordinates('Quần thể Chùa Tam Chúc, Hà Nam');
      expect(coords).toEqual([20.5786, 105.8012]);
    });

    it('returns Bat Trang coordinates for Bat Trang destination string', () => {
      const coords = getDestinationCoordinates('Làng gốm Bát Tràng, Gia Lâm, Hà Nội');
      expect(coords).toEqual([20.9765, 105.9168]);
    });

    it('returns Eo Gio coordinates for Eo Gio destination string', () => {
      const coords = getDestinationCoordinates('Khu du lịch Eo Gió, Quy Nhơn, Bình Định');
      expect(coords).toEqual([13.8861, 109.2931]);
    });

    it('returns Nha Trang coordinates for Nha Trang destination string', () => {
      const coords = getDestinationCoordinates('Vịnh Nha Trang, Khánh Hòa');
      expect(coords).toEqual([12.2388, 109.1967]);
    });

    it('returns Cao Bang / Ban Gioc coordinates for Cao Bang destination string', () => {
      const coords1 = getDestinationCoordinates('Thác Bản Giốc & Non nước Cao Bằng');
      expect(coords1).toEqual([22.8545, 106.7235]);

      const coords2 = getDestinationCoordinates(null, 'Khám phá Thác Bản Giốc & Non nước Cao Bằng');
      expect(coords2).toEqual([22.8545, 106.7235]);
    });

    it('returns Cat Ba coordinates for Cat Ba destination string', () => {
      const coords = getDestinationCoordinates('Vịnh Lan Hạ & Quần đảo Cát Bà');
      expect(coords).toEqual([20.7385, 107.0545]);
    });

    it('returns Da Lat coordinates as fallback when destination is empty', () => {
      const coords = getDestinationCoordinates(null);
      expect(coords).toEqual([11.9404, 108.4583]);
    });
  });

  describe('resolveItemCoordinates', () => {
    it('uses explicit coordinates when present', () => {
      const item = {
        placeName: 'Random Spot',
        latitude: 10.5,
        longitude: 106.8,
      };
      const coords = resolveItemCoordinates(item);
      expect(coords).toEqual([10.5, 106.8]);
    });

    it('resolves Ho Xuan Huong landmark without explicit coords', () => {
      const item = {
        placeName: 'Hồ Xuân Hương',
        address: 'Da Lat',
      };
      const coords = resolveItemCoordinates(item);
      expect(coords).toEqual([11.9366, 108.4452]);
    });

    it('resolves Thung Lung Tinh Yeu landmark without explicit coords and without diacritics', () => {
      const item = {
        placeName: 'Thung Lung Tinh Yeu',
        address: 'Da Lat',
      };
      const coords = resolveItemCoordinates(item);
      expect(coords).toEqual([11.9806, 108.4503]);
    });

    it('resolves Eo Gio landmark without explicit coords', () => {
      const item = {
        placeName: 'Con đường đi bộ ven biển Eo Gió',
        address: 'Nhơn Lý, Quy Nhơn',
      };
      const coords = resolveItemCoordinates(item);
      expect(coords).toEqual([13.8856, 109.2942]);
    });

    it('resolves Hon Mun landmark without explicit coords', () => {
      const item = {
        placeName: 'Đảo Hòn Mun',
        address: 'Vịnh Nha Trang',
      };
      const coords = resolveItemCoordinates(item);
      expect(coords).toEqual([12.1681, 109.3019]);
    });

    it('returns null for unknown spot without coords', () => {
      const item = {
        placeName: 'Cửa hàng tạp hóa cô 7',
      };
      const coords = resolveItemCoordinates(item);
      expect(coords).toBeNull();
    });

    it('resolves multi-stop Chùa Thiên Mụ guide stops to distinct Huế coordinates instead of collapsing', () => {
      const dest = 'Chùa Thiên Mụ & Nhà vườn sông Hương';
      const stops = [
        'Xuất phát từ Bến thuyền Tòa Khâm, ngồi thuyền Rồng xuôi dòng sông Hương cập Bến thuyền Chùa Thiên Mụ',
        'Bước lên đồi Hà Khê chiêm ngưỡng Tháp Phước Duyên 7 tầng',
        'Tham quan Điện Đại Hùng, khu vườn bonsai cổ thụ',
        'Thưởng thức Đậu hũ gừng sầu riêng dưới chân chùa',
        'Thăm Nhà vườn An Hiên (nhà rường cổ hơn 130 năm tuổi)',
        'Ghé thăm Văn Thánh Huế sát bờ sông Hương',
      ];
      const resolved = stops.map((s) =>
        resolveItemCoordinates({ placeName: s, address: dest }, dest)
      );
      expect(resolved.every((c) => c !== null)).toBe(true);
      const unique = new Set(resolved.map((c) => `${c![0].toFixed(4)},${c![1].toFixed(4)}`));
      expect(unique.size).toBeGreaterThanOrEqual(5);
    });

    it('keeps Phố cổ Hội An and Đường ven biển Hồ Xuân Hương (Sầm Sơn) in their own regions', () => {
      const hoiAnCoords = resolveItemCoordinates(
        { placeName: 'Check-in Chùa Cầu & Phố cổ Hội An', address: 'Quảng Nam' },
        'Phố Cổ Hội An (Quảng Nam)'
      );
      expect(hoiAnCoords).not.toBeNull();
      expect(hoiAnCoords![0]).toBeCloseTo(15.87, 1);

      const samSonCoords = resolveItemCoordinates(
        { placeName: 'Đường ven biển Hồ Xuân Hương', address: 'Thanh Hóa' },
        'Bãi biển Sầm Sơn'
      );
      expect(samSonCoords).not.toBeNull();
      expect(samSonCoords![0]).toBeCloseTo(19.74, 1);

      // Generic province in address should not hijack unknown stop to Bảo tàng Quảng Ninh
      expect(
        resolveItemCoordinates({ placeName: 'Quán cà phê ven đường X', address: 'Quảng Ninh' }, 'Vịnh Hạ Long')
      ).toBeNull();
    });
  });
});
