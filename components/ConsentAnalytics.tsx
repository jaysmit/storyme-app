"use client";

import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getConsentStatus } from "./CookieConsent";

export function ConsentAnalytics() {
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    // Check consent status on mount
    const status = getConsentStatus();
    setHasConsent(status === "accepted");
  }, []);

  // Only render analytics if user has accepted cookies
  if (!hasConsent) {
    return null;
  }

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
