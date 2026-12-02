"use client";

import { useState, useEffect } from "react";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import BookViewer from "@/components/BookViewer";

interface Book {
  id: string;
  status: string;
  created_at: string;
  user_email: string;
  preview_pages: { page_number: number; url: string; title?: string }[];
  personalized_pages?: { page_number: number; title: string; story_text: string }[];
  text_overlays?: Array<{
    pageNumber: number;
    text: string;
    position: { x: number; y: number };
    fontSize: number;
    fontColor: string;
    backgroundColor: string;
    textAlign: "left" | "center" | "right";
    visible: boolean;
  }>;
  characters_snapshot?: { id: string; name: string; generated_image_url?: string }[];
  metadata?: {
    storySlug?: string;
    bookId?: string;
    isCustomStory?: boolean;
    bookTitle?: string;
    script?: { pageNumber: number; title: string; storyText: string }[];
  };
}

const storyTitles: Record<string, string> = {
  "dragon-castle-valley": "The Dragon of Castle Valley",
  "the-dragon-of-castle-valley": "The Dragon of Castle Valley",
  "fairy-glade": "The Fairy Glade",
  "grand-final-day": "Grand Final Day",
  "essendon-five": "Essendon Five",
  "cloud-ship": "Captain of the Cloud Ship",
  "super-squad": "The Super Squad and the Sorceress",
  "galaxy-road-trip": "The Great Galaxy Road Trip",
};

function getStoryTitle(book: Book): string {
  if (book.metadata?.isCustomStory && book.metadata?.bookTitle) {
    return book.metadata.bookTitle;
  }
  const slug = book.metadata?.bookId || book.metadata?.storySlug || "";
  return storyTitles[slug] || "Custom Story";
}

export default function AllBooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewBook, setPreviewBook] = useState<Book | null>(null);
  const [previewPages, setPreviewPages] = useState<{ page_number: number; url: string; title: string; story_text?: string }[]>([]);

  useEffect(() => {
    async function fetchAllBooks() {
      try {
        const res = await fetch("/api/admin/all-books");
        if (res.status === 401) {
          setError("Unauthorized - Admin access required");
          setLoading(false);
          return;
        }
        if (res.status === 403) {
          setError("Forbidden - You are not an admin");
          setLoading(false);
          return;
        }
        if (!res.ok) {
          throw new Error("Failed to fetch books");
        }
        const data = await res.json();
        setBooks(data.books || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      }
      setLoading(false);
    }
    fetchAllBooks();
  }, []);

  function openPreview(book: Book) {
    setPreviewBook(book);

    // Build pages array
    const pages = (book.preview_pages || []).map((p) => ({
      page_number: p.page_number,
      url: p.url,
      title: p.title || `Page ${p.page_number}`,
      story_text: undefined as string | undefined,
    }));

    // For custom stories, get story text from metadata.script
    if (book.metadata?.isCustomStory && book.metadata?.script) {
      for (const page of pages) {
        const scriptPage = book.metadata.script.find((sp) => sp.pageNumber === page.page_number);
        if (scriptPage) {
          page.title = scriptPage.title;
          page.story_text = scriptPage.storyText;
        }
      }
    }

    // If book has personalized pages, merge the story text
    if (book.personalized_pages && book.personalized_pages.length > 0) {
      for (const page of pages) {
        const personalizedPage = book.personalized_pages.find((pp) => pp.page_number === page.page_number);
        if (personalizedPage) {
          page.title = personalizedPage.title;
          page.story_text = personalizedPage.story_text;
        }
      }
    }

    setPreviewPages(pages);
  }

  function closePreview() {
    setPreviewBook(null);
    setPreviewPages([]);
  }

  // Group books by user
  const booksByUser = books.reduce((acc, book) => {
    const email = book.user_email || "Unknown";
    if (!acc[email]) acc[email] = [];
    acc[email].push(book);
    return acc;
  }, {} as Record<string, Book[]>);

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">📚</span>
              <h1 className="text-4xl font-black text-white">All Books</h1>
              <span className="px-3 py-1 bg-accent-gold/20 text-accent-gold rounded-full text-sm font-bold">
                Admin
              </span>
            </div>
            <p className="text-lg text-text-muted">
              View all generated books across all users.
            </p>
          </div>

          {loading ? (
            <div className="text-center py-20">
              <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-text-muted">Loading all books...</p>
            </div>
          ) : error ? (
            <div className="text-center py-20 bg-red-500/10 border border-red-500/30 rounded-3xl">
              <div className="text-6xl mb-4">🔒</div>
              <h2 className="text-2xl font-black text-white mb-2">Access Denied</h2>
              <p className="text-red-400">{error}</p>
            </div>
          ) : books.length === 0 ? (
            <div className="text-center py-20 bg-brand-purple-light border border-brand-purple-muted rounded-3xl">
              <div className="text-6xl mb-4">📭</div>
              <h2 className="text-2xl font-black text-white mb-2">No books yet</h2>
              <p className="text-text-muted">No books have been generated by any user.</p>
            </div>
          ) : (
            <div className="space-y-12">
              {Object.entries(booksByUser).map(([email, userBooks]) => (
                <section key={email}>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-full bg-accent-gold/20 flex items-center justify-center text-accent-gold font-bold">
                      {email.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-white">{email}</h2>
                      <p className="text-sm text-text-muted">{userBooks.length} book{userBooks.length !== 1 ? "s" : ""}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {userBooks.map((book) => {
                      const coverUrl = book.preview_pages?.find((p) => p.page_number === 0)?.url;
                      const title = getStoryTitle(book);
                      const pageCount = book.preview_pages?.length || 0;
                      const isCustom = book.metadata?.isCustomStory;

                      return (
                        <button
                          key={book.id}
                          onClick={() => openPreview(book)}
                          className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl overflow-hidden text-left hover:border-accent-gold/50 transition-colors group"
                        >
                          {/* Cover */}
                          <div className="aspect-[4/3] bg-gradient-to-br from-[#6B5BB0] to-[#1E1B4B] relative overflow-hidden">
                            {coverUrl ? (
                              <img
                                src={coverUrl}
                                alt={title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-6xl">📚</span>
                              </div>
                            )}

                            {/* Status badge */}
                            <div className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-bold ${
                              book.status === "completed"
                                ? "bg-green-500/20 text-green-400"
                                : book.status === "generating_full"
                                ? "bg-amber-500/20 text-amber-400"
                                : "bg-brand-purple-muted text-text-muted"
                            }`}>
                              {book.status}
                            </div>

                            {/* Type badge */}
                            <div className="absolute top-3 left-3 px-2 py-1 rounded-full text-xs font-bold bg-black/50 text-white">
                              {isCustom ? "Custom" : "Template"}
                            </div>

                            {/* Play overlay */}
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
                                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E1B4B" strokeWidth="2">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                </div>
                              </div>
                            </div>

                            {/* Character avatars */}
                            {book.characters_snapshot && book.characters_snapshot.length > 0 && (
                              <div className="absolute bottom-3 left-3 flex -space-x-2">
                                {book.characters_snapshot.slice(0, 4).map((char, i) => (
                                  <div
                                    key={char.id}
                                    className="w-8 h-8 rounded-full border-2 border-brand-dark overflow-hidden bg-brand-purple"
                                    style={{ zIndex: 4 - i }}
                                  >
                                    {char.generated_image_url ? (
                                      <img
                                        src={char.generated_image_url}
                                        alt={char.name}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-xs">
                                        {char.name.charAt(0)}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Info */}
                          <div className="p-4">
                            <h3 className="text-lg font-black text-white mb-1 truncate">{title}</h3>
                            <p className="text-sm text-text-muted">
                              {pageCount} page{pageCount !== 1 ? "s" : ""}
                              {" • "}
                              {new Date(book.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* Preview Modal */}
      {previewBook && (
        <div className="fixed inset-0 z-50 bg-black/80 overflow-auto p-4">
          <div className="max-w-5xl mx-auto">
            <BookViewer
              pages={previewPages}
              title={getStoryTitle(previewBook)}
              onClose={closePreview}
              textOverlays={previewBook.text_overlays || []}
              bookId={previewBook.id}
              showActions={false}
              bookCategory="book"
              pageStatuses={[]}
              purchased={true}
            />
          </div>
        </div>
      )}
    </div>
  );
}
