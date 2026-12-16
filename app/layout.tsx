import type { Metadata } from "next";
import "./globals.css";

// Critical components - load immediately
import { ToastContainer } from "@/components/ui/Toast";
import { CookieConsent } from "@/components/CookieConsent";
import { DeferredComponents } from "@/components/DeferredComponents";
import FeedbackButton from "@/components/FeedbackButton";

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
    images: [
      {
        url: "/images/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: "Fable & Me - Personalized children's picture books",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fable & Me — Picture books starring your family",
    description: "Turn your kids, grandparents and even the dog into the heroes of their own illustrated storybook.",
    images: ["/images/brand/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Structured data for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Fable & Me",
    "description": "AI-powered personalized children's picture books starring your family",
    "url": "https://fableandme.com",
    "applicationCategory": "EntertainmentApplication",
    "operatingSystem": "Web",
    "offers": {
      "@type": "Offer",
      "price": "9.99",
      "priceCurrency": "AUD"
    },
    "creator": {
      "@type": "Organization",
      "name": "Fable & Me",
      "url": "https://fableandme.com"
    }
  };

  return (
    <html lang="en" className="h-full">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-brand-dark text-text-light">
        {/* Skip to main content link for keyboard users */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
        {/* Toast notifications */}
        <ToastContainer />
        {/* Floating feedback button for alpha testers */}
        <FeedbackButton />
        {/* Cookie consent banner */}
        <CookieConsent />
        {/* Deferred components - load after initial render (non-blocking) */}
        <DeferredComponents />
      </body>
    </html>
  );
}
