import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { calculateNavigationStatus, findNearbyRoadsidePois } from '@/lib/geo/roadside-service';
import { formatDistance, formatTravelTime } from '@/lib/geo/roadside-format';
import { selectLiveOverviewStops } from '@/lib/itinerary/live-overview';
import { ItineraryItem, TripDetailData } from '@/types/trip';
import { TripLiveMapWidget } from './trip-live-map-widget';

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) =>
    React.createElement('a', { href, ...props }, children),
}));

vi.mock('@/components/map/InteractiveMap', () => ({
  default: ({ points }: { points: Array<{ title: string }> }) =>
    React.createElement('div', { 'data-testid': 'mock-interactive-map' }, `Points:${points.length}`),
}));

describe('TripLiveMapWidget Data & HUD Synchronization Logic', () => {
  const dalatGps: [number, number] = [11.9404, 108.4583];

  const mockItineraryItems: ItineraryItem[] = [
    {
      id: 'it-1',
      dayDate: '2026-11-01',
      startTime: '09:00',
      placeName: 'Hồ Xuân Hương',
      latitude: 11.9378,
      longitude: 108.4447,
      sortOrder: 0,
      isLocked: true,
      tripId: 'trip-1',
      createdByMemberId: 'member-1',
      address: 'Đà Lạt',
      createdAt: '2026-10-27T00:00:00Z',
      updatedAt: '2026-10-27T00:00:00Z',
    },
    {
      id: 'it-2',
      dayDate: '2026-11-01',
      startTime: '14:00',
      placeName: 'Đỉnh Langbiang',
      latitude: 12.0463,
      longitude: 108.4358,
      sortOrder: 1,
      isLocked: false,
      tripId: 'trip-1',
      createdByMemberId: 'member-1',
      address: 'Lạc Dương',
      createdAt: '2026-10-27T00:00:00Z',
      updatedAt: '2026-10-27T00:00:00Z',
    },
  ];

  it('computes accurate next stop and remaining distance from GPS', () => {
    const status = calculateNavigationStatus(dalatGps, mockItineraryItems);
    expect(status.nextStop).not.toBeNull();
    expect(status.nextStop?.title).toBe('Hồ Xuân Hương');
    expect(status.distanceToNextStopKm).toBeGreaterThan(0);
    expect(status.estimatedMinutesToNextStop).toBeGreaterThan(0);

    const formattedDist = formatDistance(status.distanceToNextStopKm!);
    expect(formattedDist).toMatch(/(m|km)/);

    const formattedTime = formatTravelTime(status.estimatedMinutesToNextStop!);
    expect(formattedTime).toContain('phút');
  });

  it('retrieves gas stations and repair shops near coordinates', () => {
    const pois = findNearbyRoadsidePois(dalatGps[0], dalatGps[1], undefined, 30, 5);
    expect(pois.length).toBeGreaterThan(0);
    expect(pois.some((p) => p.type === 'gas_station')).toBe(true);
    expect(pois.some((p) => p.type === 'repair_shop')).toBe(true);
  });

  it('picks only remaining stops of today for navigation status instead of completed morning or next-day stops', () => {
    const dayItems: ItineraryItem[] = [
      { ...mockItineraryItems[0], dayDate: '2026-11-26', startTime: '08:00', endTime: '10:00' },
      { ...mockItineraryItems[1], dayDate: '2026-11-26', startTime: '15:00', endTime: '17:00' },
      { ...mockItineraryItems[0], id: 'it-day2', dayDate: '2026-11-27', startTime: '08:00', endTime: '10:00' },
    ];
    const filtered = selectLiveOverviewStops(
      { startDate: '2026-11-26', endDate: '2026-11-28' },
      dayItems,
      new Date(2026, 10, 26, 14, 15, 0)
    );
    const status = calculateNavigationStatus(dalatGps, filtered.remainingStops.map((s) => s.item));
    expect(status.nextStop?.id).toBe('it-2');
    expect(status.nextStop?.title).toBe('Đỉnh Langbiang');
  });

  it('renders TravelModeToggle cleanly in TripLiveMapWidget', () => {
    const trip: TripDetailData = {
      id: 'trip-1',
      name: 'Khám phá Đà Lạt',
      destination: 'Đà Lạt',
      startDate: '2026-11-01',
      endDate: '2026-11-03',
      budgetAmount: 5000000,
      status: 'ACTIVE',
      inviteCode: 'DL2026',
      updatedAt: '2026-10-27T00:00:00Z',
      members: [],
      currentMemberId: 'member-1',
      currentRole: 'HOST',
      plannedBudget: 5000000,
      totalSpent: 0,
      userSpent: 0,
      expenseCount: 0,
      paidActivitiesCount: 0,
      recentExpenses: [],
      expenses: [],
      categoryAllocations: [],
      itineraryItems: mockItineraryItems,
    };

    const html = renderToStaticMarkup(
      React.createElement(TripLiveMapWidget, { trip, itineraryItems: mockItineraryItems })
    );

    expect(html).toContain('Chọn phương tiện di chuyển');
    expect(html).toContain('Lái xe');
    expect(html).toContain('Xe đạp');
    expect(html).toContain('Đi bộ');
  });
});
