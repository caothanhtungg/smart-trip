import { apiError, apiSuccess, handleApiError, ServiceUnavailableError } from "@/lib/api";
import { checkPostgresRateLimit, getClientIp, type RateLimitResult } from "@/lib/api/rate-limit";
import { generateOtp } from "@/lib/auth/otp-store";
import { saveSetPasswordOtp } from "@/lib/auth/set-password-otp-store";
import { requireAuth } from "@/lib/auth/session";
import { sendEmailOtp } from "@/lib/email/resend-service";

export const SET_PASSWORD_OTP_SEND_LIMIT = 3;
export const SET_PASSWORD_OTP_SEND_WINDOW_SECONDS = 10 * 60;

function createRateLimitHeaders(rateLimit: RateLimitResult): HeadersInit {
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000)
  );

  return {
    "Retry-After": String(retryAfterSeconds),
    "X-RateLimit-Limit": String(rateLimit.limit),
    "X-RateLimit-Remaining": String(rateLimit.remaining),
    "X-RateLimit-Reset": String(Math.ceil(rateLimit.resetAt.getTime() / 1000)),
  };
}

export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await requireAuth();
    const rateLimit = await checkPostgresRateLimit({
      key: `otp:set-password:${user.id}:${getClientIp(request)}`,
      limit: SET_PASSWORD_OTP_SEND_LIMIT,
      windowSeconds: SET_PASSWORD_OTP_SEND_WINDOW_SECONDS,
    });

    if (!rateLimit.allowed) {
      return apiError("Bạn đã yêu cầu mã OTP quá nhiều lần. Vui lòng thử lại sau.", {
        status: 429,
        code: "TOO_MANY_REQUESTS",
        headers: createRateLimitHeaders(rateLimit),
      });
    }
    const otp = generateOtp();
    const delivery = await sendEmailOtp({ to: user.email, otp, userName: user.name });
    if (!delivery.success) throw new ServiceUnavailableError("Không thể gửi mã xác thực. Vui lòng thử lại sau.", "OTP_DELIVERY_UNAVAILABLE");
    await saveSetPasswordOtp(user.email, otp);
    return apiSuccess({ delivered: true });
  } catch (error) { return handleApiError(error); }
}