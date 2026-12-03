"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

/**
 * DebugConsole - Loads Eruda mobile debugging console
 *
 * Enabled when:
 * - ?debug=true in URL
 * - ?debug=false to explicitly disable
 * - Automatically on mobile devices (for beta testing)
 *
 * Example: https://storyme-app-roan.vercel.app/create/custom?debug=true
 */
export function DebugConsole() {
  const searchParams = useSearchParams();
  const debugParam = searchParams.get("debug");
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
      const isSmallScreen = window.innerWidth < 768;
      setIsMobile(isTouchDevice && isSmallScreen);
    };
    checkMobile();
  }, []);

  // Enable debug: explicit ?debug=true, or auto on mobile (unless ?debug=false)
  const debugEnabled = debugParam === "true" || (isMobile && debugParam !== "false");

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
