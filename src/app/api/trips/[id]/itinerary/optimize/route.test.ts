import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';

vi.mock('@/lib/api/auth-guard', () => ({
  isValidUuid: (id: string) => /^[0-9a-f-]{36}$/i.test(id),
  requireTripMembership: vi.fn(),
}));

vi.mock('@/lib/db/prisma', () => ({
  prisma: {
    itineraryItem: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('@/lib/api/rate-limit', () => ({
  checkPostgresRateLimit: vi.fn(),
}));

vi.mock('@/lib/geo/osrm-routing', () => ({
  getRoadTable: vi.fn(),
  getRoadRoute: vi.fn(),
}));

import { requireTripMembership, type TripMembershipAuth } from '@/lib/api/auth-guard';
import { prisma } from '@/lib/db/prisma';
import { checkPostgresRateLimit } from '@/lib/api/rate-limit';
import { getRoadRoute, getRoadTable } from '@/lib/geo/osrm-routing';

function createMockMembershipAuth(tripId: string): TripMembershipAuth {
  return {
    session: { id: 'session-1' },
    user: { id: 'user-1' },
    member: { id: 'member-1', role: 'MEMBER' },
    trip: {
      id: tripId,
      status: 'ACTIVE',
      startDate: new Date('2026-10-25'),
      endDate: new Date('2026-10-30'),
    },
  } as unknown as TripMembershipAuth;
}

describe('POST /api/trips/[id]/itinerary/optimize', () => {
  const tripId = '11111111-1111-1111-1111-111111111111';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(checkPostgresRateLimit).mockResolvedValue({
      allowed: true,
      count: 1,
      remaining: 14,
      limit: 15,
      resetAt: new Date(Date.now() + 60_000),
    });
    vi.mocked(getRoadTable).mockResolvedValue({
      source: 'fallback',
      mode: 'driving',
      distancesKm: [],
      durationsMinutes: [],
    });
    vi.mocked(getRoadRoute).mockResolvedValue({
      source: 'fallback',
      mode: 'driving',
      coordinates: [],
      totalDistanceKm: 0,
      totalDurationMinutes: 0,
      legs: [],
    });
  });

  it('trả về 400 nếu ngày không hợp lệ', async () => {
    vi.mocked(requireTripMembership).mockResolvedValue(createMockMembershipAuth(tripId));

    const req = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ dayDate: 'invalid-date' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId }) });
    expect(res.status).toBe(400);
  });

  it('tối ưu lại thứ tự và cập nhật sortOrder thành công', async () => {
    vi.mocked(requireTripMembership).mockResolvedValue(createMockMembershipAuth(tripId));

    const mockItems = [
      { id: 'p1', latitude: 11.940, longitude: 108.440, isLocked: true, sortOrder: 0 },
      { id: 'p4', latitude: 11.940, longitude: 108.500, isLocked: false, sortOrder: 1 },
      { id: 'p3', latitude: 11.940, longitude: 108.450, isLocked: false, sortOrder: 2 },
      { id: 'p2', latitude: 11.940, longitude: 108.480, isLocked: false, sortOrder: 3 },
    ];

    vi.mocked(prisma.itineraryItem.findMany).mockResolvedValue(
      mockItems as unknown as Awaited<ReturnType<typeof prisma.itineraryItem.findMany>>
    );
    type TransactionCallback = Parameters<typeof prisma.$transaction>[0];
    vi.mocked(prisma.$transaction).mockImplementation(async (cb: TransactionCallback) => {
      if (typeof cb === 'function') {
        const txMock = {
          itineraryItem: {
            update: vi.fn(),
          },
        };
        return cb(txMock as unknown as Parameters<TransactionCallback>[0]);
      }
      return cb;
    });

    const req = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ dayDate: '2026-10-27' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId }) });
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.map((item: { id: string }) => item.id)).toEqual(['p1', 'p3', 'p2', 'p4']);
    expect(json.data.map((item: { sortOrder: number }) => item.sortOrder)).toEqual([1, 2, 3, 4]);
  });

  it('chuẩn hóa DTO ngày và giờ hợp lệ khi tối ưu hóa các điểm dừng từ Prisma', async () => {
    vi.mocked(requireTripMembership).mockResolvedValue(createMockMembershipAuth(tripId));

    const mockItems = [
      {
        id: 'p1',
        tripId,
        dayDate: new Date('2026-10-27T00:00:00.000Z'),
        startTime: new Date('1970-01-01T08:30:00.000Z'),
        endTime: null,
        latitude: 11.94,
        longitude: 108.44,
        isLocked: true,
        sortOrder: 2,
        placeName: 'Chợ Đà Lạt',
        address: null,
        note: null,
        createdByMemberId: 'member-1',
        createdAt: new Date('2026-10-20T00:00:00.000Z'),
        updatedAt: new Date('2026-10-20T00:00:00.000Z'),
      },
      {
        id: 'p2',
        tripId,
        dayDate: new Date('2026-10-27T00:00:00.000Z'),
        startTime: new Date('1970-01-01T14:00:00.000Z'),
        endTime: null,
        latitude: 11.95,
        longitude: 108.45,
        isLocked: false,
        sortOrder: 1,
        placeName: 'Hồ Xuân Hương',
        address: null,
        note: null,
        createdByMemberId: 'member-1',
        createdAt: new Date('2026-10-20T00:00:00.000Z'),
        updatedAt: new Date('2026-10-20T00:00:00.000Z'),
      },
    ];

    vi.mocked(prisma.itineraryItem.findMany).mockResolvedValue(
      mockItems as unknown as Awaited<ReturnType<typeof prisma.itineraryItem.findMany>>
    );
    type TransactionCallback = Parameters<typeof prisma.$transaction>[0];
    vi.mocked(prisma.$transaction).mockImplementation(async (cb: TransactionCallback) => {
      if (typeof cb === 'function') {
        return cb({
          itineraryItem: { update: vi.fn() },
        } as unknown as Parameters<TransactionCallback>[0]);
      }
      return cb;
    });

    const req = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ dayDate: '2026-10-27' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId }) });
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.data[0].dayDate).toBe('2026-10-27');
    expect(json.data[0].startTime).toBe('08:30');
    expect(json.data[0].sortOrder).toBe(1);
    expect(json.data[1].sortOrder).toBe(2);
  });

  it('sử dụng ma trận khoảng cách đường bộ OSRM theo mode được chọn và gắn X-Route headers', async () => {
    vi.mocked(requireTripMembership).mockResolvedValue(createMockMembershipAuth(tripId));

    const mockItems = [
      { id: 'hotel', latitude: 16.46, longitude: 107.58, isLocked: true, sortOrder: 0 },
      { id: 'bank_b', latitude: 16.465, longitude: 107.585, isLocked: false, sortOrder: 1 },
      { id: 'bridge_c', latitude: 16.48, longitude: 107.60, isLocked: false, sortOrder: 2 },
    ];
    vi.mocked(prisma.itineraryItem.findMany).mockResolvedValue(
      mockItems as unknown as Awaited<ReturnType<typeof prisma.itineraryItem.findMany>>
    );
    type TransactionCallback = Parameters<typeof prisma.$transaction>[0];
    vi.mocked(prisma.$transaction).mockImplementation(async (cb: TransactionCallback) => {
      if (typeof cb === 'function') {
        return cb({
          itineraryItem: { update: vi.fn() },
        } as unknown as Parameters<TransactionCallback>[0]);
      }
      return cb;
    });

    vi.mocked(getRoadTable).mockResolvedValueOnce({
      source: 'osrm',
      mode: 'walking',
      distancesKm: [
        [0, 25.0, 4.0],
        [25.0, 0, 5.0],
        [4.0, 5.0, 0],
      ],
      durationsMinutes: [
        [0, 300, 50],
        [300, 0, 60],
        [50, 60, 0],
      ],
    });

    const req = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ dayDate: '2026-10-27', mode: 'walking' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId }) });
    expect(res.status).toBe(200);
    expect(getRoadTable).toHaveBeenCalledWith(
      [
        [16.46, 107.58],
        [16.465, 107.585],
        [16.48, 107.60],
      ],
      [
        [16.46, 107.58],
        [16.465, 107.585],
        [16.48, 107.60],
      ],
      'walking'
    );
    expect(res.headers.get('X-Route-Source')).toBe('osrm');
    expect(res.headers.get('X-Route-Distance-Km')).toBe('9');
    expect(res.headers.get('X-Route-Duration-Minutes')).toBe('110');
    expect(getRoadRoute).not.toHaveBeenCalled();

    const json = await res.json();
    expect(json.data.map((it: { id: string }) => it.id)).toEqual([
      'hotel',
      'bridge_c',
      'bank_b',
    ]);
  });

  it('calls getRoadRoute once without calling getRoadTable when only 2 stops have valid coords', async () => {
    vi.mocked(requireTripMembership).mockResolvedValue(createMockMembershipAuth(tripId));
    const mockItems = [
      { id: 's1', latitude: 11.94, longitude: 108.44, isLocked: false, sortOrder: 0 },
      { id: 's2', latitude: 11.95, longitude: 108.46, isLocked: true, sortOrder: 1 },
    ];
    vi.mocked(prisma.itineraryItem.findMany).mockResolvedValue(
      mockItems as unknown as Awaited<ReturnType<typeof prisma.itineraryItem.findMany>>
    );
    type TransactionCallback = Parameters<typeof prisma.$transaction>[0];
    vi.mocked(prisma.$transaction).mockImplementation(async (cb: TransactionCallback) => {
      if (typeof cb === 'function') {
        return cb({ itineraryItem: { update: vi.fn() } } as unknown as Parameters<TransactionCallback>[0]);
      }
      return cb;
    });
    vi.mocked(getRoadRoute).mockResolvedValueOnce({
      source: 'osrm',
      mode: 'cycling',
      coordinates: [
        [11.95, 108.46],
        [11.94, 108.44],
      ],
      totalDistanceKm: 3.1,
      totalDurationMinutes: 12,
      legs: [{ distanceKm: 3.1, durationMinutes: 12 }],
    });

    const req = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ dayDate: '2026-10-27', mode: 'cycling' }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: tripId }) });
    expect(res.status).toBe(200);
    expect(getRoadTable).not.toHaveBeenCalled();
    expect(getRoadRoute).toHaveBeenCalledTimes(1);
    expect(res.headers.get('X-Route-Source')).toBe('osrm');
    expect(res.headers.get('X-Route-Distance-Km')).toBe('3.1');
    expect(res.headers.get('X-Route-Duration-Minutes')).toBe('12');
  });

  it('trả về 429 khi vượt quá giới hạn tối ưu lộ trình', async () => {
    vi.mocked(requireTripMembership).mockResolvedValue(createMockMembershipAuth(tripId));
    vi.mocked(checkPostgresRateLimit).mockResolvedValueOnce({
      allowed: false,
      count: 16,
      remaining: 0,
      limit: 15,
      resetAt: new Date(Date.now() + 45_000),
    });

    const req = new Request('http://localhost', {
      method: 'POST',
      body: JSON.stringify({ dayDate: '2026-10-27' }),
    });

    const res = await POST(req, { params: Promise.resolve({ id: tripId }) });
    expect(res.status).toBe(429);
  });
});
