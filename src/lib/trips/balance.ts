import type { OverallBalanceSummary, UserTripBalance } from "@/types/trip";

/**
 * Tính toán tổng hợp số dư công nợ của người dùng trên toàn bộ các chuyến đi.
 */
export function getOverallBalance(
  trips: readonly { userBalance?: UserTripBalance }[]
): OverallBalanceSummary {
  let toReceive = 0;
  let toPay = 0;

  if (!trips) return { toReceive: 0, toPay: 0, net: 0 };

  for (const trip of trips) {
    if (!trip.userBalance) continue;
    if (trip.userBalance.type === "RECEIVE") {
      toReceive += trip.userBalance.amount;
    } else if (trip.userBalance.type === "PAY") {
      toPay += trip.userBalance.amount;
    }
  }

  return {
    toReceive,
    toPay,
    net: toReceive - toPay,
  };
}

export interface TripBalanceExpenseInput {
  paidByMemberId: string;
  amount: number;
  shares: readonly { memberId: string; amount: number }[];
}

export interface TripBalanceTransferInput {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  status: string;
}

/**
 * Computes a member's net balance in a trip:
 * - If an active settlement exists, sums uncompleted settlement transfers.
 * - Otherwise sums (paid - owed) directly from trip expenses and shares.
 */
export function computeMemberUserBalance(params: {
  memberId: string | null | undefined;
  expenses: readonly TripBalanceExpenseInput[];
  activeSettlementTransfers?: readonly TripBalanceTransferInput[] | null;
}): UserTripBalance {
  const { memberId, expenses, activeSettlementTransfers } = params;
  if (!memberId) {
    return { type: "SETTLED", amount: 0 };
  }

  let net = 0;

  if (activeSettlementTransfers) {
    for (const transfer of activeSettlementTransfers) {
      if (transfer.status === "COMPLETED") continue;
      if (transfer.toMemberId === memberId) {
        net += transfer.amount;
      }
      if (transfer.fromMemberId === memberId) {
        net -= transfer.amount;
      }
    }
  } else {
    for (const exp of expenses) {
      if (exp.paidByMemberId === memberId) {
        net += exp.amount;
      }
      for (const share of exp.shares) {
        if (share.memberId === memberId) {
          net -= share.amount;
        }
      }
    }
  }

  if (net > 0) {
    return { type: "RECEIVE", amount: net };
  }
  if (net < 0) {
    return { type: "PAY", amount: Math.abs(net) };
  }
  return { type: "SETTLED", amount: 0 };
}

/**
 * Counts how many expenses in the trip were paid by the specified member.
 */
export function countPaidExpensesByMember(
  expenses: readonly { paidByMemberId: string }[],
  memberId: string | null | undefined
): number {
  if (!memberId) return 0;
  let count = 0;
  for (const exp of expenses) {
    if (exp.paidByMemberId === memberId) {
      count += 1;
    }
  }
  return count;
}
