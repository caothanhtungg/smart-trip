import {
  apiSuccess,
  handleApiError,
  parseJsonBody,
  tooManyRequestsResponse,
} from "@/lib/api";
import { requireAuth } from "@/lib/auth/session";
import { checkPostgresRateLimit, getClientIp } from "@/lib/api/rate-limit";
import { getRoadRoute, getRoadTable } from "@/lib/geo/osrm-routing";
import { RoutingRequestSchema } from "@/lib/validation/routing";

export const ROUTING_USER_RATE_LIMIT = 30;
export const ROUTING_IP_RATE_LIMIT = 60;
export const ROUTING_RATE_LIMIT_WINDOW_SECONDS = 60;

/**
 * POST /api/routing
 * Proxy định tuyến đường bộ (OSRM FOSSGIS + Haversine Fallback) cho người dùng đã đăng nhập.
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const { user } = await requireAuth();

    const [userRateLimit, ipRateLimit] = await Promise.all([
      checkPostgresRateLimit({
        key: `routing:user:${user.id}`,
        limit: ROUTING_USER_RATE_LIMIT,
        windowSeconds: ROUTING_RATE_LIMIT_WINDOW_SECONDS,
      }),
      checkPostgresRateLimit({
        key: `routing:ip:${getClientIp(req)}`,
        limit: ROUTING_IP_RATE_LIMIT,
        windowSeconds: ROUTING_RATE_LIMIT_WINDOW_SECONDS,
      }),
    ]);

    const blockedLimit = !userRateLimit.allowed
      ? userRateLimit
      : !ipRateLimit.allowed
        ? ipRateLimit
        : null;
    if (blockedLimit) {
      return tooManyRequestsResponse(
        "Bạn đang gửi quá nhiều yêu cầu định tuyến. Vui lòng thử lại sau ít giây.",
        blockedLimit
      );
    }

    const input = await parseJsonBody(req, RoutingRequestSchema);

    if (input.action === "route") {
      const result = await getRoadRoute(input.waypoints, input.mode);
      return apiSuccess(result);
    }

    const result = await getRoadTable(
      input.origins,
      input.destinations,
      input.mode
    );
    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
