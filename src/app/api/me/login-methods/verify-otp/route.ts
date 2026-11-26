import { apiError, apiSuccess, handleApiError } from "@/lib/api";
import { verifySetPasswordOtp } from "@/lib/auth/set-password-otp-store";
import { requireAuth } from "@/lib/auth/session";

export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await requireAuth(); const body: unknown = await request.json().catch(() => ({}));
    const otp = body && typeof body === "object" && typeof (body as Record<string, unknown>).otp === "string" ? (body as Record<string, string>).otp.trim() : "";
    if (!/^\d{6}$/.test(otp)) return apiError("Mã OTP phải gồm đúng 6 chữ số.", { status: 400, code: "VALIDATION_ERROR" });
    if (!await verifySetPasswordOtp(user.email, otp)) return apiError("Mã OTP không chính xác hoặc đã hết hạn.", { status: 400, code: "OTP_INVALID" });
    return apiSuccess({ verified: true });
  } catch (error) { return handleApiError(error); }
}