import { describe, it, expect } from "vitest";
import {
  getOverallBalance,
  computeMemberUserBalance,
  countPaidExpensesByMember,
} from "@/lib/trips/balance";
import { MOCK_TRIPS } from "@/lib/mock/trips";

describe("getOverallBalance", () => {
  it("calculates balance totals matching summary strip for MOCK_TRIPS", () => {
    const balance = getOverallBalance(MOCK_TRIPS);
    expect(balance.toReceive).toBe(350000);
    expect(balance.toPay).toBe(120000);
    expect(balance.net).toBe(230000);
  });

  it("handles empty trips array", () => {
    const balance = getOverallBalance([]);
    expect(balance.toReceive).toBe(0);
    expect(balance.toPay).toBe(0);
    expect(balance.net).toBe(0);
  });

  it("handles trips without userBalance or with SETTLED balance", () => {
    const trips = [
      { userBalance: { amount: 0, type: "SETTLED" as const } },
      { userBalance: { amount: 500000, type: "RECEIVE" as const } },
      { userBalance: { amount: 200000, type: "PAY" as const } },
    ];
    const balance = getOverallBalance(trips);
    expect(balance.toReceive).toBe(500000);
    expect(balance.toPay).toBe(200000);
    expect(balance.net).toBe(300000);
  });
});

describe("computeMemberUserBalance", () => {
  const expenses = [
    {
      paidByMemberId: "m1",
      amount: 300000,
      shares: [
        { memberId: "m1", amount: 100000 },
        { memberId: "m2", amount: 100000 },
        { memberId: "m3", amount: 100000 },
      ],
    },
    {
      paidByMemberId: "m2",
      amount: 100000,
      shares: [
        { memberId: "m1", amount: 50000 },
        { memberId: "m2", amount: 50000 },
      ],
    },
  ];

  it("computes RECEIVE, PAY, and SETTLED from expenses when no active settlement exists", () => {
    expect(
      computeMemberUserBalance({ memberId: "m1", expenses })
    ).toEqual({ type: "RECEIVE", amount: 150000 });

    expect(
      computeMemberUserBalance({ memberId: "m2", expenses })
    ).toEqual({ type: "PAY", amount: 50000 });

    expect(
      computeMemberUserBalance({ memberId: "m3", expenses })
    ).toEqual({ type: "PAY", amount: 100000 });

    expect(
      computeMemberUserBalance({ memberId: "m4", expenses })
    ).toEqual({ type: "SETTLED", amount: 0 });
  });

  it("uses uncompleted settlement transfers when an active settlement exists", () => {
    const transfers = [
      { fromMemberId: "m2", toMemberId: "m1", amount: 50000, status: "COMPLETED" },
      { fromMemberId: "m3", toMemberId: "m1", amount: 100000, status: "UNPAID" },
    ];

    expect(
      computeMemberUserBalance({
        memberId: "m1",
        expenses,
        activeSettlementTransfers: transfers,
      })
    ).toEqual({ type: "RECEIVE", amount: 100000 });

    expect(
      computeMemberUserBalance({
        memberId: "m2",
        expenses,
        activeSettlementTransfers: transfers,
      })
    ).toEqual({ type: "SETTLED", amount: 0 });

    expect(
      computeMemberUserBalance({
        memberId: "m3",
        expenses,
        activeSettlementTransfers: transfers,
      })
    ).toEqual({ type: "PAY", amount: 100000 });
  });

  it("returns SETTLED when memberId is missing or expenses are empty", () => {
    expect(
      computeMemberUserBalance({ memberId: null, expenses })
    ).toEqual({ type: "SETTLED", amount: 0 });
    expect(
      computeMemberUserBalance({ memberId: "m1", expenses: [] })
    ).toEqual({ type: "SETTLED", amount: 0 });
  });
});

describe("countPaidExpensesByMember", () => {
  it("counts expenses paid by the specified member", () => {
    const expenses = [
      { paidByMemberId: "m1" },
      { paidByMemberId: "m2" },
      { paidByMemberId: "m1" },
    ];
    expect(countPaidExpensesByMember(expenses, "m1")).toBe(2);
    expect(countPaidExpensesByMember(expenses, "m3")).toBe(0);
    expect(countPaidExpensesByMember(expenses, null)).toBe(0);
  });
});
