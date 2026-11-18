import {
  apiSuccess,
  handleApiError,
  NotFoundError,
  ValidationError,
} from "@/lib/api";
import { requireTripMembership, isValidUuid } from "@/lib/api/auth-guard";
import { PaymentMethodSchema } from "@/lib/validation/settlement-api";
import { mapSettlementDatabaseError } from "@/lib/api/settlement-db-errors";
import { updateTransferStatus } from "../route";
import { z } from "zod";

interface RouteContext {
  params:
    | Promise<{ id: string; transferId: string }>
    | { id: string; transferId: string };
}

const MarkPaidBodySchema = z
  .object({
    paymentMethod: PaymentMethodSchema.default("BANK_TRANSFER"),
  })
  .strict();

/**
 * POST /api/trips/[id]/transfers/[transferId]/mark-paid
 * Convenience action endpoint to mark a transfer as PAID.
 */
export async function POST(
  req: Request,
  context: RouteContext
): Promise<Response> {
  try {
    const params = await context.params;
    const { id: tripId, transferId } = params;

    if (!tripId || !isValidUuid(tripId) || !transferId || !isValidUuid(transferId)) {
      throw new NotFoundError("Không tìm thấy chuyến đi hoặc giao dịch.");
    }

    const { member: callerMember } = await requireTripMembership(tripId);

    let paymentMethod: "BANK_TRANSFER" | "CASH" = "BANK_TRANSFER";
    const rawText = await req.text();
    if (rawText.trim() !== "") {
      let body: unknown;
      try {
        body = JSON.parse(rawText);
      } catch {
        throw new ValidationError("Dữ liệu JSON gửi lên không hợp lệ.");
      }

      const parsed = MarkPaidBodySchema.safeParse(body);
      if (!parsed.success) {
        throw parsed.error;
      }
      paymentMethod = parsed.data.paymentMethod;
    }

    try {
      const dto = await updateTransferStatus(
        tripId,
        transferId,
        { action: "MARK_PAID", paymentMethod },
        callerMember
      );

      return apiSuccess(
        { transfer: dto },
        { message: "Đã đánh dấu chuyển tiền thành công! Đang chờ người nhận xác nhận." }
      );
    } catch (txError) {
      const mapped = mapSettlementDatabaseError(txError);
      if (mapped) throw mapped;
      throw txError;
    }
  } catch (error) {
    const mapped = mapSettlementDatabaseError(error);
    return handleApiError(mapped || error);
  }
}
