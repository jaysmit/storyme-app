import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { AuthenticatedOrchestrator } from "@/components/AuthenticatedOrchestrator";
import { DebugConsole } from "@/components/DebugConsole";
import { ToastContainer } from "@/components/ui/Toast";
import { CookieConsent } from "@/components/CookieConsent";
import { ConsentAnalytics } from "@/components/ConsentAnalytics";
import { InstallPrompt } from "@/components/InstallPrompt";
import SupportButtonWrapper from "@/components/SupportButtonWrapper";

export const metadata: Metadata = {
  title: {
    default: "Fable & Me — Picture books starring your family",
    template: "%s | Fable & Me",
  },
  description: "Turn your kids, grandparents and even the dog into the heroes of their own illustrated storybook. AI-powered personalized children's books in minutes.",
  keywords: ["children's books", "personalized books", "AI storybooks", "custom picture books", "family stories", "kids books", "fable and me"],
  authors: [{ name: "Fable & Me" }],
  creator: "Fable & Me",
  metadataBase: new URL("https://fableandme.com"),
  openGraph: {
    type: "website",
    locale: "en_AU",
    url: "https://fableandme.com",
    siteName: "Fable & Me",
    title: "Fable & Me — Picture books starring your family",
    description: "Turn your kids, grandparents and even the dog into the heroes of their own illustrated storybook.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Fable & Me — Picture books starring your family",
    description: "Turn your kids, grandparents and even the dog into the heroes of their own illustrated storybook.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-brand-dark text-text-light">
        {/* Skip to main content link for keyboard users */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
        {/* App-wide generation orchestrator - automatically resumes incomplete books */}
        <AuthenticatedOrchestrator />
        {/* Toast notifications */}
        <ToastContainer />
        {/* Debug console - add ?debug=true to any URL to enable */}
        <Suspense fallback={null}>
          <DebugConsole />
        </Suspense>
        {/* Cookie consent banner */}
        <CookieConsent />
        {/* PWA install prompt */}
        <InstallPrompt />
        {/* Floating support button */}
        <SupportButtonWrapper />
        {/* Vercel Analytics & Speed Insights - only loaded with consent */}
        <ConsentAnalytics />
      </body>
    </html>
  );
}
