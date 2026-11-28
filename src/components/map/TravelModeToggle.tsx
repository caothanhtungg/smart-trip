"use client";

import * as React from "react";
import { Bike, Car, Footprints, Loader2 } from "lucide-react";
import type { TravelMode } from "@/lib/geo/routing-types";
import { cn } from "@/lib/utils";

interface TravelModeOption {
  id: TravelMode;
  label: string;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const MODE_OPTIONS: readonly TravelModeOption[] = [
  {
    id: "driving",
    label: "Lái xe",
    title: "Ô tô / Xe máy (lộ trình đường cơ giới)",
    Icon: Car,
  },
  {
    id: "cycling",
    label: "Xe đạp",
    title: "Đường dành cho xe đạp",
    Icon: Bike,
  },
  {
    id: "walking",
    label: "Đi bộ",
    title: "Lộ trình đi bộ",
    Icon: Footprints,
  },
];

export interface TravelModeToggleProps {
  mode: TravelMode;
  onChange: (mode: TravelMode) => void;
  isLoading?: boolean;
  compactLabels?: boolean;
  className?: string;
}

export function TravelModeToggle({
  mode,
  onChange,
  isLoading = false,
  compactLabels = false,
  className,
}: TravelModeToggleProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = MODE_OPTIONS.findIndex((o) => o.id === mode);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      onChange(MODE_OPTIONS[(currentIndex + 1) % MODE_OPTIONS.length].id);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onChange(
        MODE_OPTIONS[(currentIndex - 1 + MODE_OPTIONS.length) % MODE_OPTIONS.length].id
      );
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label="Chọn phương tiện di chuyển"
      onKeyDown={handleKeyDown}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-xl bg-white/95 dark:bg-[#141C2E]/95 backdrop-blur-xs p-0.5 border border-border-hairline dark:border-[#2E3C54] shadow-xs",
        className
      )}
    >
      {MODE_OPTIONS.map(({ id, label, title, Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={title}
            onClick={() => {
              if (!active) onChange(id);
            }}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cerulean",
              active
                ? "bg-[#0369A1] dark:bg-[#0369A1] text-white shadow-2xs"
                : "text-text-muted dark:text-slate-300 hover:text-yale-blue dark:hover:text-white hover:bg-hover-row/80 dark:hover:bg-[#1E293B]"
            )}
          >
            {active && isLoading ? (
              <Loader2 className="h-3 w-3 animate-spin shrink-0" />
            ) : (
              <Icon className="h-3 w-3 shrink-0" />
            )}
            <span className={compactLabels ? "hidden sm:inline" : undefined}>
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
