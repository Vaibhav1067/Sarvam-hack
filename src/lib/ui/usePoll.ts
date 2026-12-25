"use client";

import { useEffect } from "react";

/** Runs something again and again while there is a reason to, and the page is in front. */
export function usePoll(active: boolean, run: () => void, everyMs = 5000) {
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) run();
    }, everyMs);
    return () => window.clearInterval(timer);
  }, [active, run, everyMs]);
}
