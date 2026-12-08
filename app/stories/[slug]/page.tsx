import { connection } from "next/server";
import { Suspense } from "react";

// Generate static params for known story slugs
export async function generateStaticParams() {
  return [
    { slug: "dragon-castle-valley" },
    { slug: "fairy-glade" },
    { slug: "grand-final-day" },
    { slug: "cloud-ship" },
    { slug: "super-squad" },
    { slug: "galaxy-road-trip" },
    { slug: "essendon-five" },
  ];
}

// Marker component for dynamic rendering
async function DynamicMarker() {
  await connection();
  return null;
}

// This page redirects via next.config.ts redirects
export default function StoryDetailPage() {
  return (
    <Suspense fallback={null}>
      <DynamicMarker />
    </Suspense>
  );
}
