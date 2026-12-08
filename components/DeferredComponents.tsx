"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";

// Deferred components - load after initial render (non-blocking)
const AuthenticatedOrchestrator = dynamic(
  () => import("@/components/AuthenticatedOrchestrator").then(m => ({ default: m.AuthenticatedOrchestrator })),
  { ssr: false }
);
const ReferralApplicator = dynamic(
  () => import("@/components/ReferralApplicator"),
  { ssr: false }
);
const DebugConsole = dynamic(
  () => import("@/components/DebugConsole").then(m => ({ default: m.DebugConsole })),
  { ssr: false }
);
const ConsentAnalytics = dynamic(
  () => import("@/components/ConsentAnalytics").then(m => ({ default: m.ConsentAnalytics })),
  { ssr: false }
);
const InstallPrompt = dynamic(
  () => import("@/components/InstallPrompt").then(m => ({ default: m.InstallPrompt })),
  { ssr: false }
);
const SupportButtonWrapper = dynamic(
  () => import("@/components/SupportButtonWrapper"),
  { ssr: false }
);
const SocialProofNotification = dynamic(
  () => import("@/components/SocialProofNotification"),
  { ssr: false }
);
const ExitIntentPopup = dynamic(
  () => import("@/components/ExitIntentPopup"),
  { ssr: false }
);

/**
 * Deferred components that load after the main page renders.
 * These are non-critical for initial page load and can be lazy loaded.
 */
export function DeferredComponents() {
  return (
    <>
      {/* App-wide generation orchestrator - automatically resumes incomplete books */}
      <AuthenticatedOrchestrator />
      {/* Apply referral code after signup verification */}
      <ReferralApplicator />
      {/* Debug console - add ?debug=true to any URL to enable */}
      <Suspense fallback={null}>
        <DebugConsole />
      </Suspense>
      {/* PWA install prompt */}
      <InstallPrompt />
      {/* Floating support button */}
      <SupportButtonWrapper />
      {/* Vercel Analytics & Speed Insights - only loaded with consent */}
      <ConsentAnalytics />
      {/* Social proof notifications */}
      <SocialProofNotification />
      {/* Exit intent popup for lead capture */}
      <ExitIntentPopup />
    </>
  );
}
