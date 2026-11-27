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
        typeof it.latitude === "number" &&
        Number.isFinite(it.latitude) &&
        it.latitude >= -90 &&
        it.latitude <= 90 &&
        typeof it.longitude === "number" &&
        Number.isFinite(it.longitude) &&
        it.longitude >= -180 &&
        it.longitude <= 180
    );

    const coordsById = new Map<string, number>();
    locatedItems.forEach((it, idx) => coordsById.set(it.id, idx));

    let distanceLookup: PairwiseDistanceLookup<(typeof items)[number]> | undefined;
    let matrixResult: Awaited<ReturnType<typeof getRoadTable>> | null = null;

    if (locatedItems.length >= 3 && locatedItems.length <= MAX_MATRIX_LOCATED_STOPS) {
      const coords = locatedItems.map(
        (it): [number, number] => [it.latitude, it.longitude]
      );
      matrixResult = await getRoadTable(coords, coords, input.mode);
      if (matrixResult.distancesKm.length === locatedItems.length) {
        distanceLookup = buildDistanceLookupFromMatrix<(typeof items)[number]>(
          locatedItems,
          matrixResult.distancesKm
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

    const optimizedLocated = optimizedItems.filter(
      (it): it is typeof it & { latitude: number; longitude: number } =>
        typeof it.latitude === "number" &&
        Number.isFinite(it.latitude) &&
        it.latitude >= -90 &&
        it.latitude <= 90 &&
        typeof it.longitude === "number" &&
        Number.isFinite(it.longitude) &&
        it.longitude >= -180 &&
        it.longitude <= 180
    );

    const routeHeaders: Record<string, string> = {};
    if (optimizedLocated.length === 2) {
      const routeSummary = await getRoadRoute(
        optimizedLocated.map((it): [number, number] => [it.latitude, it.longitude]),
        input.mode
      );
      routeHeaders["X-Route-Source"] = routeSummary.source;
      routeHeaders["X-Route-Distance-Km"] = String(routeSummary.totalDistanceKm);
      routeHeaders["X-Route-Duration-Minutes"] = String(routeSummary.totalDurationMinutes);
    } else if (
      optimizedLocated.length >= 3 &&
      optimizedLocated.length <= MAX_MATRIX_LOCATED_STOPS &&
      matrixResult &&
      matrixResult.distancesKm.length === locatedItems.length
    ) {
      let totalKm = 0;
      let totalMinutes = 0;
      let completeMatrixLegs = true;

      for (let i = 0; i < optimizedLocated.length - 1; i++) {
        const fromIdx = coordsById.get(optimizedLocated[i].id);
        const toIdx = coordsById.get(optimizedLocated[i + 1].id);
        const legKm =
          fromIdx !== undefined && toIdx !== undefined
            ? matrixResult.distancesKm[fromIdx]?.[toIdx]
            : null;
        const legMinutes =
          fromIdx !== undefined && toIdx !== undefined
            ? matrixResult.durationsMinutes[fromIdx]?.[toIdx]
            : null;

        if (
          typeof legKm === "number" &&
          Number.isFinite(legKm) &&
          typeof legMinutes === "number" &&
          Number.isFinite(legMinutes)
        ) {
          totalKm += legKm;
          totalMinutes += legMinutes;
        } else {
          completeMatrixLegs = false;
          break;
        }
      }

      if (completeMatrixLegs) {
        routeHeaders["X-Route-Source"] = matrixResult.source;
        routeHeaders["X-Route-Distance-Km"] = String(Math.round(totalKm * 10) / 10);
        routeHeaders["X-Route-Duration-Minutes"] = String(Math.round(totalMinutes));
      }
    }

    return apiSuccess(
      optimizedItems.map((item) => formatOptimizedItem(item as unknown as Record<string, unknown>)),
      Object.keys(routeHeaders).length > 0 ? { headers: routeHeaders } : undefined
    );
  } catch (error) {
    return handleApiError(error);
  }
}
