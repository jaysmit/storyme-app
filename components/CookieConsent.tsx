"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const CONSENT_KEY = "fableandme-cookie-consent";

export type ConsentStatus = "pending" | "accepted" | "declined";

export function getConsentStatus(): ConsentStatus {
  if (typeof window === "undefined") return "pending";
  const stored = localStorage.getItem(CONSENT_KEY);
  if (stored === "accepted" || stored === "declined") return stored;
  return "pending";
}

export function CookieConsent() {
  // Start as null to prevent any flash - only show after confirmed pending
  const [status, setStatus] = useState<ConsentStatus | null>(null);

  useEffect(() => {
    // Small delay to avoid hydration flash and let page settle
    const timer = setTimeout(() => {
      const currentStatus = getConsentStatus();
      // Only set status if truly pending - otherwise stay hidden
      if (currentStatus === "pending") {
        setStatus("pending");
      } else {
        setStatus(currentStatus);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const handleAccept = () => {
    localStorage.setItem(CONSENT_KEY, "accepted");
    setStatus("accepted");
    // Reload to initialize analytics
    window.location.reload();
  };

  const handleDecline = () => {
    localStorage.setItem(CONSENT_KEY, "declined");
    setStatus("declined");
  };

  // Don't render until we've checked localStorage, or if already decided
  if (status !== "pending") {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] p-4 bg-brand-darker border-t border-brand-purple-muted">
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center gap-4">
        <div className="flex-1 text-center sm:text-left">
          <p className="text-sm text-text-light">
            We use cookies to improve your experience and analyze site traffic.{" "}
            <Link href="/privacy" className="text-accent-gold hover:text-accent-gold-light underline">
              Read our privacy policy
            </Link>
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <button
            onClick={handleDecline}
            className="px-4 py-2 text-sm font-semibold text-text-muted hover:text-white border border-brand-purple-muted rounded-lg hover:bg-brand-purple-muted transition-colors"
          >
            Decline
          </button>
          <button
            onClick={handleAccept}
            className="px-4 py-2 text-sm font-bold bg-accent-gold text-brand-dark rounded-lg hover:bg-accent-gold-light transition-colors"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
