import { Suspense } from "react";
import { Metadata } from "next";
import BookDetailContent from "./BookDetailContent";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { createServiceClient } from "@/lib/supabase/server";

// Story titles for metadata
const storyTitles: Record<string, string> = {
  "dragon-castle-valley": "The Dragon of Castle Valley",
  "fairy-glade": "The Fairy Glade",
  "grand-final-day": "Grand Final Day",
  "cloud-ship": "Captain of the Cloud Ship",
  "super-squad": "The Super Squad and the Sorceress",
  "galaxy-road-trip": "The Great Galaxy Road Trip",
};

// Generate dynamic OG metadata for social sharing
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  // Skip for demo page
  if (id === "demo") {
    return {
      title: "Demo Book | Fable & Me",
      description: "A demo personalized storybook from Fable & Me",
    };
  }

  try {
    const supabase = createServiceClient();
    const { data: book } = await supabase
      .from("books")
      .select("preview_pages, metadata")
      .eq("id", id)
      .single();

    if (!book) {
      return {
        title: "Book Not Found | Fable & Me",
        description: "This book could not be found.",
      };
    }

    // Get story title from metadata
    const metadata = book.metadata as { storySlug?: string; bookTitle?: string; isCustomStory?: boolean } | null;
    const storyTitle = metadata?.bookTitle || storyTitles[metadata?.storySlug || ""] || "A Personalized Storybook";

    // Get cover image (page 0 or first page)
    const coverPage = (book.preview_pages || []).find((p: { page_number: number }) => p.page_number === 0)
      || (book.preview_pages || [])[0];
    const coverImage = coverPage?.url;

    return {
      title: `${storyTitle} | Fable & Me`,
      description: `Check out this personalized storybook created with Fable & Me! A magical adventure featuring custom illustrations.`,
      openGraph: {
        title: storyTitle,
        description: "A personalized storybook created with Fable & Me",
        type: "website",
        url: `https://fableandme.com/book/${id}`,
        siteName: "Fable & Me",
        images: coverImage ? [
          {
            url: coverImage,
            width: 1024,
            height: 1024,
            alt: storyTitle,
          },
        ] : [
          {
            url: "https://fableandme.com/images/hero.jpg",
            width: 1200,
            height: 630,
            alt: "Fable & Me - Personalized Storybooks",
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title: storyTitle,
        description: "A personalized storybook created with Fable & Me",
        images: coverImage ? [coverImage] : ["https://fableandme.com/images/hero.jpg"],
      },
    };
  } catch (error) {
    console.error("Error generating metadata:", error);
    return {
      title: "Fable & Me",
      description: "Create personalized storybooks featuring your loved ones",
    };
  }
}

// Return at least one param for Next.js 16 Cache Components validation
export async function generateStaticParams() {
  // Placeholder ID - actual books are user-specific
  return [{ id: "demo" }];
}

function LoadingState() {
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-muted">Loading your book...</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<LoadingState />}>
      <BookDetailContent bookId={id} />
    </Suspense>
  );
}
