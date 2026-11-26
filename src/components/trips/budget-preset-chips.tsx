"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface BudgetPresetChipsProps {
  currentAmount: number | null;
  onSelectAmount: (amount: number) => void;
  onSelectCustom: () => void;
}

const PRESETS = [
  { label: "5 triệu", amount: 5000000 },
  { label: "10 triệu", amount: 10000000 },
  { label: "20 triệu", amount: 20000000 },
];

export function BudgetPresetChips({
  currentAmount,
  onSelectAmount,
  onSelectCustom,
}: BudgetPresetChipsProps) {
  // Check if currentAmount matches one of presets
  const isCustom =
    currentAmount !== null &&
    !PRESETS.some((preset) => preset.amount === currentAmount);

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {PRESETS.map((preset) => {
        const isSelected = currentAmount === preset.amount;
        return (
          <button
            key={preset.amount}
            type="button"
            onClick={() => onSelectAmount(preset.amount)}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer border shadow-2xs",
              isSelected
                ? "bg-cerulean/15 dark:bg-sky-950/70 text-cerulean dark:text-sky-300 border-cerulean/30 dark:border-sky-500/40 ring-1 ring-cerulean/20"
                : "bg-white dark:bg-[#1E293B] hover:bg-hover-row dark:hover:bg-[#2A3B52] text-yale-blue dark:text-slate-200 border-border-hairline dark:border-[#2E3C54]"
            )}
          >
            {preset.label}
          </button>
        );
      })}

      <button
        type="button"
        onClick={onSelectCustom}
        className={cn(
          "px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer border shadow-2xs",
          isCustom
            ? "bg-cerulean/15 dark:bg-sky-950/70 text-cerulean dark:text-sky-300 border-cerulean/30 dark:border-sky-500/40 ring-1 ring-cerulean/20"
            : "bg-white dark:bg-[#1E293B] hover:bg-hover-row dark:hover:bg-[#2A3B52] text-text-muted dark:text-slate-300 border-border-hairline dark:border-[#2E3C54]"
        )}
      >
        Tùy chỉnh
      </button>
    </div>
  );
}
