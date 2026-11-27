import {
  apiSuccess,
  handleApiError,
  parseJsonBody,
  tooManyRequestsResponse,
  BadRequestError,
  NotFoundError,
} from "@/lib/api";
import { requireTripMembership, isValidUuid } from "@/lib/api/auth-guard";
import { checkPostgresRateLimit } from "@/lib/api/rate-limit";
import { prisma } from "@/lib/db/prisma";
import { OptimizeItinerarySchema } from "@/lib/validation/itinerary";
import {
  buildDistanceLookupFromMatrix,
  optimizeDayRoute,
  type PairwiseDistanceLookup,
} from "@/lib/geo/distance";
import { resolveItemCoordinates } from "@/lib/geo/destination-coords";
import { getRoadRoute, getRoadTable } from "@/lib/geo/osrm-routing";
import { dbTimeToTimeString } from "@/lib/itinerary/date";

const OPTIMIZE_USER_RATE_LIMIT = 15;
const OPTIMIZE_RATE_LIMIT_WINDOW_SECONDS = 60;
const MAX_MATRIX_LOCATED_STOPS = 25;

function formatOptimizedItem<T extends Record<string, unknown>>(item: T) {
  const formatted: Record<string, unknown> = { ...item };
  if (item.dayDate instanceof Date) {
    formatted.dayDate = item.dayDate.toISOString().split("T")[0];
  }
  if ("startTime" in item && (item.startTime instanceof Date || item.startTime === null)) {
    formatted.startTime = dbTimeToTimeString(item.startTime as Date | null);
  }
  if ("endTime" in item && (item.endTime instanceof Date || item.endTime === null)) {
    formatted.endTime = dbTimeToTimeString(item.endTime as Date | null);
  }
  if (item.createdAt instanceof Date) {
    formatted.createdAt = item.createdAt.toISOString();
  }
  if (item.updatedAt instanceof Date) {
    formatted.updatedAt = item.updatedAt.toISOString();
  }
  return formatted;
}

interface RouteContext {
  params: Promise<{ id: string }> | { id: string };
}

/**
 * POST /api/trips/[id]/itinerary/optimize
 * Tự động tối ưu hóa thứ tự các điểm dừng trong ngày theo tuyến đường ngắn nhất (TSP).
 */
export async function POST(
  req: Request,
  context: RouteContext
): Promise<Response> {
  try {
    const params = await context.params;
    const tripId = params.id;

    if (!tripId || !isValidUuid(tripId)) {
      throw new NotFoundError("Không tìm thấy chuyến đi.");
    }

    // Xác thực người dùng và quyền thành viên ACTIVE
    const { trip, user } = await requireTripMembership(tripId);

    if (trip.status !== "ACTIVE") {
      throw new BadRequestError(
        "Chỉ có thể tối ưu lộ trình khi chuyến đi đang ở trạng thái lên kế hoạch."
      );
    }

    const input = await parseJsonBody(req, OptimizeItinerarySchema);

    const rateLimit = await checkPostgresRateLimit({
      key: `optimize:user:${user.id}`,
      limit: OPTIMIZE_USER_RATE_LIMIT,
      windowSeconds: OPTIMIZE_RATE_LIMIT_WINDOW_SECONDS,
    });
    if (!rateLimit.allowed) {
      return tooManyRequestsResponse(
        "Bạn đã tối ưu lộ trình quá nhiều lần. Vui lòng thử lại sau ít giây.",
        rateLimit
      );
    }

    const dayDateObj = new Date(`${input.dayDate}T00:00:00Z`);

    // Lấy toàn bộ items của ngày đó
    const items = await prisma.itineraryItem.findMany({
      where: {
        tripId,
        dayDate: dayDateObj,
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });

    if (items.length <= 1) {
      return apiSuccess(
        items.map((item) => formatOptimizedItem(item as unknown as Record<string, unknown>))
      );
    }

    // Tự động bổ sung tọa độ cho các địa điểm chưa lưu tọa độ (nếu khớp địa danh)
    for (const item of items) {
      if (item.latitude == null || item.longitude == null) {
        const coords = resolveItemCoordinates(item, trip.destination);
        if (coords) {
          item.latitude = coords[0];
          item.longitude = coords[1];
          try {
            await prisma.itineraryItem.update({
              where: { id: item.id },
              data: { latitude: coords[0], longitude: coords[1] },
            });
          } catch {
            // bỏ qua nếu lỗi DB
          }
        }
      }
    }

    const locatedItems = items.filter(
      (it): it is typeof it & { latitude: number; longitude: number } =>
        it.latitude != null && it.longitude != null
    );

    let distanceLookup: PairwiseDistanceLookup<(typeof items)[number]> | undefined;
    if (locatedItems.length >= 2 && locatedItems.length <= MAX_MATRIX_LOCATED_STOPS) {
      const coords = locatedItems.map(
        (it): [number, number] => [it.latitude, it.longitude]
      );
      const table = await getRoadTable(coords, coords, input.mode);
      if (table.distancesKm.length === locatedItems.length) {
        distanceLookup = buildDistanceLookupFromMatrix<(typeof items)[number]>(
          locatedItems,
          table.distancesKm
        );
      }
    }

    // Tối ưu lộ trình bằng thuật toán TSP (Nearest Neighbor + 2-Opt theo ma trận đường bộ)
    const optimizedItems = optimizeDayRoute(items, distanceLookup);

    // Cập nhật lại sortOrder (1-based) trong transaction
    await prisma.$transaction(async (tx) => {
      for (let i = 0; i < optimizedItems.length; i++) {
        const item = optimizedItems[i];
        const nextSortOrder = i + 1;
        if (item.sortOrder !== nextSortOrder) {
          await tx.itineraryItem.update({
            where: { id: item.id },
            data: { sortOrder: nextSortOrder },
          });
          item.sortOrder = nextSortOrder;
        }
      }
    });

    const optimizedCoords = optimizedItems
      .filter(
        (it): it is typeof it & { latitude: number; longitude: number } =>
          it.latitude != null && it.longitude != null
      )
      .map((it): [number, number] => [it.latitude, it.longitude]);

    const routeHeaders: Record<string, string> = {};
    if (optimizedCoords.length >= 2 && optimizedCoords.length <= MAX_MATRIX_LOCATED_STOPS) {
      const routeSummary = await getRoadRoute(optimizedCoords, input.mode);
      routeHeaders["X-Route-Source"] = routeSummary.source;
      routeHeaders["X-Route-Distance-Km"] = String(routeSummary.totalDistanceKm);
      routeHeaders["X-Route-Duration-Minutes"] = String(routeSummary.totalDurationMinutes);
    }

    return apiSuccess(
      optimizedItems.map((item) => formatOptimizedItem(item as unknown as Record<string, unknown>)),
      Object.keys(routeHeaders).length > 0 ? { headers: routeHeaders } : undefined
    );
  } catch (error) {
    return handleApiError(error);
  }
}
