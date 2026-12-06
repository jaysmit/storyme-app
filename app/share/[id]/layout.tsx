import type { Metadata } from "next";
import { createServiceClient } from "@/lib/supabase/server";

interface Props {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = createServiceClient();

  // Get book data
  const { data: book } = await supabase
    .from("books")
    .select(`
      id,
      title,
      status,
      preview_pages,
      profiles!books_user_id_fkey (
        name
      )
    `)
    .eq("id", id)
    .single();

  if (!book || book.status !== "completed") {
    return {
      title: "Book Not Found | Fable & Me",
      description: "This book may have been removed or is no longer available.",
    };
  }

  // Extract cover URL
  const previewPages = book.preview_pages as Array<{ page_number: number; url: string }> | null;
  const coverPage = previewPages?.find(p => p.page_number === 0);
  const cover_url = coverPage?.url || "/images/hero.jpg";

  const profiles = book.profiles as { name?: string } | null;
  const owner_name = profiles?.name || "A Fable & Me Creator";

  const title = `${book.title} | A Personalized Storybook`;
  const description = `Check out "${book.title}" - a personalized picture book created by ${owner_name} with Fable & Me. Create your own magical storybook starring your family!`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: [
        {
          url: cover_url,
          width: 1024,
          height: 1024,
          alt: book.title,
        },
      ],
      siteName: "Fable & Me",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [cover_url],
    },
  };
}

export default function ShareLayout({ children }: Props) {
  return children;
}
