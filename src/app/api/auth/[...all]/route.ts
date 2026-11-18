import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { handleApiError } from "@/lib/api";
import { checkPostgresRateLimit, getClientIp } from "@/lib/api/rate-limit";
import { consumeVerifiedEmail } from "@/lib/auth/otp-store";

const handler = toNextJsHandler(auth);

const AUTH_SIGNIN_IP_LIMIT = 10;
const AUTH_SIGNIN_EMAIL_LIMIT = 10;
const AUTH_SIGNIN_WINDOW_SECONDS = 5 * 60;

const AUTH_SIGNUP_IP_LIMIT = 5;
const AUTH_SIGNUP_EMAIL_LIMIT = 5;
const AUTH_SIGNUP_WINDOW_SECONDS = 15 * 60;

function jsonRateLimitResponse(rateLimit: { limit: number; remaining: number; resetAt: Date }) {
  const retryAfterSeconds = Math.max(1, Math.ceil((rateLimit.resetAt.getTime() - Date.now()) / 1000));
  return Response.json(
    {
      error: {
        code: "TOO_MANY_REQUESTS",
        message: "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.",
      },
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "X-RateLimit-Limit": String(rateLimit.limit),
        "X-RateLimit-Remaining": String(rateLimit.remaining),
        "X-RateLimit-Reset": String(Math.ceil(rateLimit.resetAt.getTime() / 1000)),
      },
    }
  );
}

export const { GET } = handler;

export async function POST(req: Request): Promise<Response> {
  try {
    const pathname = new URL(req.url).pathname;
    const isSignInEmail = pathname.endsWith("/sign-in/email");
    const isSignUpEmail = pathname.endsWith("/sign-up/email");

    if (!isSignInEmail && !isSignUpEmail) {
      return await handler.POST(req);
    }

    const body: unknown = await req.clone().json().catch(() => null);
    const input = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    const normalizedEmail = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
    const clientIp = getClientIp(req);

    const prefix = isSignUpEmail ? "auth:signup" : "auth:signin";
    const ipLimit = isSignUpEmail ? AUTH_SIGNUP_IP_LIMIT : AUTH_SIGNIN_IP_LIMIT;
    const emailLimit = isSignUpEmail ? AUTH_SIGNUP_EMAIL_LIMIT : AUTH_SIGNIN_EMAIL_LIMIT;
    const windowSeconds = isSignUpEmail ? AUTH_SIGNUP_WINDOW_SECONDS : AUTH_SIGNIN_WINDOW_SECONDS;

    const ipResult = await checkPostgresRateLimit({
      key: `${prefix}:ip:${clientIp}`,
      limit: ipLimit,
      windowSeconds,
    });
    if (!ipResult.allowed) {
      return jsonRateLimitResponse(ipResult);
    }

    if (normalizedEmail) {
      const emailResult = await checkPostgresRateLimit({
        key: `${prefix}:email:${normalizedEmail}`,
        limit: emailLimit,
        windowSeconds,
      });
      if (!emailResult.allowed) {
        return jsonRateLimitResponse(emailResult);
      }
    }

    if (isSignUpEmail) {
      const hasVerifiedOtp = normalizedEmail ? await consumeVerifiedEmail(normalizedEmail) : false;
      if (!hasVerifiedOtp) {
        return Response.json(
          {
            error: {
              code: "OTP_REQUIRED",
              message: "Vui lòng xác thực mã OTP qua email trước khi tạo tài khoản.",
            },
          },
          { status: 403 }
        );
      }
    }

    return await handler.POST(req);
  } catch (error) {
    return handleApiError(error);
  }
}
