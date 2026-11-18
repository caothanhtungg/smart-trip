import {
  apiSuccess,
  handleApiError,
  parseJsonBody,
  BadRequestError,
  NotFoundError,
} from "@/lib/api";
import { requireTripMembership, isValidUuid } from "@/lib/api/auth-guard";
import { prisma } from "@/lib/db/prisma";
import { OptimizeItinerarySchema } from "@/lib/validation/itinerary";
import { optimizeDayRoute } from "@/lib/geo/distance";
import { resolveItemCoordinates } from "@/lib/geo/destination-coords";
import { dbTimeToTimeString } from "@/lib/itinerary/date";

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
    const { trip } = await requireTripMembership(tripId);

    if (trip.status !== "ACTIVE") {
      throw new BadRequestError(
        "Chỉ có thể tối ưu lộ trình khi chuyến đi đang ở trạng thái lên kế hoạch."
      );
    }

    const input = await parseJsonBody(req, OptimizeItinerarySchema);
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

    // Tối ưu lộ trình bằng thuật toán TSP (Nearest Neighbor + 2-Opt)
    const optimizedItems = optimizeDayRoute(items);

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

    return apiSuccess(
      optimizedItems.map((item) => formatOptimizedItem(item as unknown as Record<string, unknown>))
    );
  } catch (error) {
    return handleApiError(error);
  }
}
