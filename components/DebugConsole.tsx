"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

/**
 * DebugConsole - Loads Eruda mobile debugging console
 *
 * Add ?debug=true to any URL to enable on-screen console.
 * Shows console logs, network requests, errors, DOM inspector, etc.
 *
 * Example: https://storyme-app-roan.vercel.app/create/custom?debug=true
 */
export function DebugConsole() {
  const searchParams = useSearchParams();
  const debugEnabled = searchParams.get("debug") === "true";

  useEffect(() => {
    if (!debugEnabled) return;
    if (typeof window === "undefined") return;

    // Check if already loaded
    if ((window as any).eruda) {
      (window as any).eruda.init();
      return;
    }

    // Load Eruda script
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/eruda";
    script.onload = () => {
      (window as any).eruda.init();
      console.log("[Debug] Eruda console loaded - tap the gear icon to open");
    };
    script.onerror = () => {
      console.error("[Debug] Failed to load Eruda");
    };
    document.body.appendChild(script);

    return () => {
      // Cleanup on unmount (though typically not needed)
      if ((window as any).eruda) {
        (window as any).eruda.destroy();
      }
    };
  }, [debugEnabled]);

  return null;
}
