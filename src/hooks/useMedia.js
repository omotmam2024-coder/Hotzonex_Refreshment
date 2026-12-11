import { useSyncExternalStore } from "react";

/** True while the CSS media query matches. */
export function useMedia(query) {
  return useSyncExternalStore(
    cb => { const m = window.matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
export const useIsMobile = () => useMedia("(max-width: 767px)");
