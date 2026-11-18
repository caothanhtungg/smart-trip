import {
  apiError,
  apiSuccess,
  handleApiError,
  parseJsonBody,
} from "@/lib/api";
import { requireAuth } from "@/lib/auth/session";
import { generateTravelSuggestions } from "@/lib/ai/travel-assistant-service";
import { AITripContext } from "@/lib/types/ai-assistant";
import { checkPostgresRateLimit, getClientIp } from "@/lib/api/rate-limit";
import { GlobalAIAssistantSchema } from "@/lib/validation/ai-assistant";

export const GLOBAL_AI_RATE_LIMIT = 20;
export const AI_RATE_LIMIT_WINDOW_SECONDS = 60;

function createTooManyRequestsResponse(rateLimit: {
  limit: number;
  remaining: number;
  resetAt: Date;
}) {
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
  );
  return apiError("Bạn đã gửi quá nhiều câu hỏi AI. Vui lòng thử lại sau.", {
    status: 429,
    code: "TOO_MANY_REQUESTS",
    headers: {
      "Retry-After": String(retryAfterSeconds),
      "X-RateLimit-Limit": String(rateLimit.limit),
      "X-RateLimit-Remaining": String(rateLimit.remaining),
      "X-RateLimit-Reset": String(Math.ceil(rateLimit.resetAt.getTime() / 1000)),
    },
  });
}

/**
 * POST /api/ai/assistant
 * Global AI Assistant endpoint for authenticated users querying travel suggestions across Vietnam.
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const { user } = await requireAuth();
    const input = await parseJsonBody(req, GlobalAIAssistantSchema);

    const [userRateLimit, ipRateLimit] = await Promise.all([
      checkPostgresRateLimit({
        key: `ai:global:user:${user.id}`,
        limit: GLOBAL_AI_RATE_LIMIT,
        windowSeconds: AI_RATE_LIMIT_WINDOW_SECONDS,
      }),
      checkPostgresRateLimit({
        key: `ai:global:ip:${getClientIp(req)}`,
        limit: GLOBAL_AI_RATE_LIMIT,
        windowSeconds: AI_RATE_LIMIT_WINDOW_SECONDS,
      }),
    ]);

    const blockedLimit = !userRateLimit.allowed
      ? userRateLimit
      : !ipRateLimit.allowed
        ? ipRateLimit
        : null;
    if (blockedLimit) {
      return createTooManyRequestsResponse(blockedLimit);
    }

    const context: AITripContext | undefined =
      input.tripContext ||
      (input.destination ? { destination: input.destination } : undefined);

    const result = await generateTravelSuggestions(input.message, context);

    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
