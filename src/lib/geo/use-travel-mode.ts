"use client";

import * as React from "react";
import type { TravelMode } from "./routing-types";

const STORAGE_KEY = "smart-trip:travel-mode";
const CHANGE_EVENT = "smart-trip:travel-mode-change";

export function isValidTravelMode(value: unknown): value is TravelMode {
  return value === "driving" || value === "cycling" || value === "walking";
}

export function readStoredTravelMode(): TravelMode {
  if (typeof window === "undefined") return "driving";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return isValidTravelMode(raw) ? raw : "driving";
  } catch {
    return "driving";
  }
}

export function persistTravelMode(mode: TravelMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Bỏ qua nếu private browsing / quota blocked
  }
  try {
    window.dispatchEvent(
      new CustomEvent<TravelMode>(CHANGE_EVENT, { detail: mode })
    );
  } catch {
    // Bỏ qua trong môi trường test mock hạn chế
  }
}

function subscribeToTravelMode(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      onStoreChange();
    }
  };
  const handleCustomChange = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(CHANGE_EVENT, handleCustomChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CHANGE_EVENT, handleCustomChange);
  };
}

function getServerTravelModeSnapshot(): TravelMode {
  return "driving";
}

/**
 * Shared client-side travel mode preference persisted in browser localStorage.
 * Uses useSyncExternalStore for hydration-safe reads without setState-in-effect.
 */
export function useTravelMode(): readonly [TravelMode, (next: TravelMode) => void] {
  const mode = React.useSyncExternalStore(
    subscribeToTravelMode,
    readStoredTravelMode,
    getServerTravelModeSnapshot
  );

  const updateMode = React.useCallback((next: TravelMode) => {
    persistTravelMode(next);
  }, []);

  return [mode, updateMode] as const;
}
