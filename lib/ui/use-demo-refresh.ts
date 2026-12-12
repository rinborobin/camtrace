"use client";

import { useEffect } from "react";
import { DEMO_REFRESH_EVENT } from "@/lib/ui/demo-nav";

/** Calls reload() whenever the demo panel runs Simulate or Reset. */
export function useDemoRefresh(reload: () => void): void {
  useEffect(() => {
    window.addEventListener(DEMO_REFRESH_EVENT, reload);
    return () => window.removeEventListener(DEMO_REFRESH_EVENT, reload);
  }, [reload]);
}
