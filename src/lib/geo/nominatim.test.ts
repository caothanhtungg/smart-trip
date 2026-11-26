import { describe, it, expect, vi } from 'vitest';
import { searchPlaces, reverseGeocodePlace } from './nominatim';

describe('searchPlaces', () => {
  it('tìm kiếm và chuẩn hóa kết quả từ Nominatim OpenStreetMap', async () => {
    const mockNominatimResults = [
      {
        place_id: 12345,
        display_name: 'Đà Lạt, Lâm Đồng, Việt Nam',
        lat: '11.940419',
        lon: '108.458313',
      },
    ];

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockNominatimResults,
    });

    const results = await searchPlaces('Đà Lạt');
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe('Đà Lạt');
    expect(results[0].lat).toBeCloseTo(11.9404, 3);
    expect(results[0].lng).toBeCloseTo(108.4583, 3);
  });

  it('trả về mảng rỗng nếu chuỗi tìm kiếm quá ngắn hoặc rỗng', async () => {
    const results = await searchPlaces('');
    expect(results).toEqual([]);
  });

  it('xử lý an toàn khi API gặp sự cố', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Network failure'));
    const results = await searchPlaces('Nha Trang');
    expect(results).toEqual([]);
  });
});

describe('reverseGeocodePlace', () => {
  it('chuyển tọa độ bản đồ thành tên địa phương và tỉnh ngắn gọn, dễ đọc', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        display_name: 'Phường Hương Hồ, Thị xã Hương Trà, Thừa Thiên Huế, Việt Nam',
        address: {
          suburb: 'Hương Hồ',
          town: 'Hương Trà',
          state: 'Thừa Thiên Huế',
          country: 'Việt Nam',
        },
      }),
    });

    const res = await reverseGeocodePlace(16.4637, 107.5909);
    expect(res).not.toBeNull();
    expect(res?.displayLabel).toBe('Hương Trà, Thừa Thiên Huế');
  });

  it('fallback sang display_name khi address bị thiếu và trả null khi lỗi mạng', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        display_name: 'Cửa Lò, Nghệ An, Việt Nam',
      }),
    });

    const fallback = await reverseGeocodePlace(18.807, 105.714);
    expect(fallback?.displayLabel).toBe('Cửa Lò, Nghệ An');

    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Offline'));
    expect(await reverseGeocodePlace(16.4637, 107.5909)).toBeNull();
    expect(await reverseGeocodePlace(Number.NaN, 107)).toBeNull();
  });
});
