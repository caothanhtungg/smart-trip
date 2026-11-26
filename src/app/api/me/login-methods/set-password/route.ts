import { hashPassword } from "better-auth/crypto";
import { apiError, apiSuccess, handleApiError } from "@/lib/api";
import { prisma } from "@/lib/db/prisma";
import { consumeSetPasswordGrant } from "@/lib/auth/set-password-otp-store";
import { requireAuth } from "@/lib/auth/session";

export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await requireAuth(); const body: unknown = await request.json().catch(() => ({}));
    const password = body && typeof body === "object" && typeof (body as Record<string, unknown>).password === "string" ? (body as Record<string, string>).password : "";
    if (password.length < 8 || password.length > 128) return apiError("Mật khẩu phải từ 8 đến 128 ký tự.", { status: 400, code: "VALIDATION_ERROR" });
    if (!await consumeSetPasswordGrant(user.email)) return apiError("Vui lòng xác thực OTP trước khi đổi mật khẩu.", { status: 403, code: "OTP_REQUIRED" });

    const passwordHash = await hashPassword(password);
    const credentialAccount = await prisma.account.findFirst({
      where: { userId: user.id, providerId: "credential" },
      select: { id: true },
    });

    if (credentialAccount) {
      await prisma.account.update({ where: { id: credentialAccount.id }, data: { password: passwordHash } });
    } else {
      await prisma.account.create({
        data: { userId: user.id, providerId: "credential", accountId: user.id, password: passwordHash },
      });
    }

    return apiSuccess({ hasPassword: true });
  } catch (error) { return handleApiError(error); }
}