"use client";
import { useSyncExternalStore } from "react";

function subscribeTo(query: string) {
  return (cb: () => void) => {
    const mql = window.matchMedia(query);
    mql.addEventListener("change", cb);
    return () => mql.removeEventListener("change", cb);
  };
}

export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    subscribeTo(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

/** Tablet (iPad portrait) and up uses dialogs; phones use bottom sheets. */
export const useIsDesktop = () => useMediaQuery("(min-width: 768px)", true);

export function useNow(intervalMs = 1000, enabled = true): number {
  return useSyncExternalStore(
    (cb) => {
      if (!enabled) return () => undefined;
      const id = window.setInterval(cb, intervalMs);
      return () => window.clearInterval(id);
    },
    () => Math.floor(Date.now() / intervalMs) * intervalMs,
    () => 0,
  );
}
