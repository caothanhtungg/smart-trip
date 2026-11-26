"use client";

import * as React from "react";
import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";

export interface MobileCardRailProps {
  children: React.ReactNode;
  /** Breakpoint at which the horizontal mobile rail turns into a regular desktop grid. */
  breakpoint?: "md" | "lg";
  /** Desktop grid layout classes applied cleanly from `breakpoint` upwards. */
  gridClassName: string;
  /** Extra classes for the horizontal scroll container on mobile. */
  railClassName?: string;
  /** Accessible label prefix for mobile pagination dots. */
  ariaLabel?: string;
  /** Changing value resets horizontal scroll position back to the first card (e.g., active filter tab). */
  resetKey?: string | number;
  /** Explicit item count when children are wrapped in AnimatePresence. */
  itemCount?: number;
}

const DOTS_HIDE_AT: Record<"md" | "lg", string> = {
  md: "md:hidden",
  lg: "lg:hidden",
};

/**
 * Renders a horizontal snap-scroll carousel with indicator dots on mobile viewports
 * and switches via CSS (single DOM tree, zero duplication) to a responsive grid on desktop.
 */
export function MobileCardRail({
  children,
  breakpoint = "md",
  gridClassName,
  railClassName = "",
  ariaLabel = "Danh sách thẻ",
  resetKey,
  itemCount: itemCountProp,
}: MobileCardRailProps) {
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const rafRef = React.useRef<number | null>(null);
  const reduceMotion = useShouldReduceMotion();
  const [{ trackedKey, activeIndex }, setRailState] = React.useState<{
    trackedKey: string | number | undefined;
    activeIndex: number;
  }>({ trackedKey: resetKey, activeIndex: 0 });

  const itemCount = itemCountProp ?? React.Children.count(children);
  const resolvedActiveIndex =
    trackedKey === resetKey ? Math.min(activeIndex, Math.max(0, itemCount - 1)) : 0;

  // Reset DOM scroll position when filter key or card count changes
  React.useEffect(() => {
    const container = scrollRef.current;
    if (container && typeof container.scrollTo === "function") {
      container.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [resetKey, itemCount]);

  React.useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleScroll = React.useCallback(() => {
    if (rafRef.current !== null) {
      return;
    }
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const container = scrollRef.current;
      if (!container) return;

      const items = Array.from(container.children) as HTMLElement[];
      if (items.length <= 1) return;

      const viewportCenter = container.scrollLeft + container.clientWidth / 2;
      let nearestIdx = 0;
      let smallestDistance = Number.POSITIVE_INFINITY;

      items.forEach((child, idx) => {
        const childCenter = child.offsetLeft + child.offsetWidth / 2;
        const distance = Math.abs(childCenter - viewportCenter);
        if (distance < smallestDistance) {
          smallestDistance = distance;
          nearestIdx = idx;
        }
      });

      setRailState({ trackedKey: resetKey, activeIndex: nearestIdx });
    });
  }, [resetKey]);

  const scrollToCard = (index: number) => {
    const container = scrollRef.current;
    if (!container) return;
    const target = container.children.item(index) as HTMLElement | null;
    if (!target) return;

    const targetLeft = Math.max(
      0,
      target.offsetLeft - (container.clientWidth - target.offsetWidth) / 2
    );
    setRailState({ trackedKey: resetKey, activeIndex: index });
    container.scrollTo({
      left: targetLeft,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="relative">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        aria-label={ariaLabel}
        className={`flex overflow-x-auto snap-x snap-mandatory gap-4 px-4 -mx-4 pt-1 pb-4 no-scrollbar scroll-pl-4 ${gridClassName} ${railClassName}`}
      >
        {children}
      </div>

      {itemCount > 1 && (
        <div
          className={`flex items-center justify-center gap-1.5 mt-2 ${DOTS_HIDE_AT[breakpoint]}`}
          role="group"
          aria-label={`Điều hướng ${ariaLabel.toLowerCase()}`}
        >
          {Array.from({ length: itemCount }).map((_, idx) => {
            const isActive = idx === resolvedActiveIndex;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => scrollToCard(idx)}
                aria-label={`Xem mục ${idx + 1}/${itemCount}`}
                aria-current={isActive ? "true" : undefined}
                className="p-1.5 -m-1 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cerulean"
              >
                <span
                  className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                    isActive
                      ? "w-6 bg-cerulean dark:bg-sky-400"
                      : "w-2 bg-yale-blue/20 dark:bg-slate-600 hover:bg-yale-blue/40 dark:hover:bg-slate-500"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
