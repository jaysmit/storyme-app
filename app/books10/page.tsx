"use client";

// STEP 9: + BookViewer component
import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import BookViewer from "@/components/BookViewer";
import { GENERATION_CONFIG, type PageStatus } from "@/lib/types";

interface Book {
  id: string;
  status: string;
  preview_pages: { page_number: number; url: string; title?: string }[];
  page_statuses?: PageStatus[];
  metadata?: { isCustomStory?: boolean; bookTitle?: string; bookId?: string; script?: unknown[] };
  generation_config?: { expectedPageCount?: number };
  created_at: string;
  purchased?: boolean;
}

type BookCategory = "cover" | "book" | "generating" | "incomplete";

function categorizeBook(book: Book): BookCategory {
  if (book.status === "completed") return "book";
  if (book.status === "generating_full" || book.status === "generating") return "generating";
  if (book.status === "incomplete") return "incomplete";
  return "cover";
}

function BookCard({ book, category, onPreview }: { book: Book; category: BookCategory; onPreview: (book: Book) => void }) {
  return (
    <div style={{ background: "#2a2a4e", padding: "20px", borderRadius: "12px", marginBottom: "10px" }}>
      <p style={{ color: "white", marginBottom: "10px" }}>Book: {book.id.slice(0, 8)}... ({category})</p>
      <div style={{ display: "flex", gap: "10px" }}>
        {category === "cover" && (
          <Link
            href={`/create?book=${book.id}`}
            style={{
              padding: "10px 20px",
              background: "#F4C95D",
              color: "#1a1a2e",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "bold"
            }}
          >
            Generate Book
          </Link>
        )}
        {category === "book" && (
          <Link
            href={`/book/${book.id}/print`}
            style={{
              padding: "10px 20px",
              background: "#F4C95D",
              color: "#1a1a2e",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "bold"
            }}
          >
            Print Book
          </Link>
        )}
        <button
          onClick={() => onPreview(book)}
          style={{
            padding: "10px 20px",
            background: "#6E67B8",
            color: "white",
            borderRadius: "8px",
            border: "none",
            cursor: "pointer"
          }}
        >
          Preview
        </button>
      </div>
    </div>
  );
}

function Content() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewBook, setPreviewBook] = useState<Book | null>(null);
  const [previewPages, setPreviewPages] = useState<{ page_number: number; url: string; title: string; story_text?: string }[]>([]);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const hasGeneratingBooks = useCallback(() => {
    return books.some((book) => categorizeBook(book) === "generating");
  }, [books]);

  const fetchBooks = useCallback(async (isAutoRefresh = false) => {
    if (!isAutoRefresh) setLoading(true);
    try {
      const res = await fetch("/api/books");
      if (res.ok) {
        const data = await res.json();
        setBooks(data.books || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (!isAutoRefresh) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  useEffect(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (hasGeneratingBooks() && !loading) {
      pollIntervalRef.current = setInterval(() => {
        fetchBooks(true);
      }, GENERATION_CONFIG.POLL_INTERVAL_MS);
    }
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [hasGeneratingBooks, loading, fetchBooks]);

  function openPreview(book: Book) {
    setPreviewBook(book);
    const pages = (book.preview_pages || []).map((p) => ({
      page_number: p.page_number,
      url: p.url,
      title: p.title || `Page ${p.page_number}`,
      story_text: undefined,
    }));
    setPreviewPages(pages);
  }

  function closePreview() {
    setPreviewBook(null);
    setPreviewPages([]);
  }

  return (
    <div style={{ minHeight: "100vh", background: "#1a1a2e", display: "flex", flexDirection: "column" }}>
      <Header theme="dark" />
      <main style={{ padding: "40px", flex: 1 }}>
        <h1 style={{ color: "white", marginBottom: "20px" }}>STEP9: +BookViewer component</h1>
        <Link
          href="/create"
          style={{
            display: "inline-block",
            padding: "15px 30px",
            background: "#F4C95D",
            color: "#1a1a2e",
            borderRadius: "8px",
            textDecoration: "none",
            fontWeight: "bold",
            marginBottom: "20px"
          }}
        >
          New Book
        </Link>
        <div style={{ marginTop: "20px" }}>
          {loading ? (
            <p style={{ color: "#888" }}>Loading...</p>
          ) : books.length === 0 ? (
            <p style={{ color: "#888" }}>No books</p>
          ) : (
            books.map((book) => (
              <BookCard key={book.id} book={book} category={categorizeBook(book)} onPreview={openPreview} />
            ))
          )}
        </div>
      </main>
      <Footer />

      {/* Preview Modal with BookViewer */}
      {previewBook && (
        <div className="fixed inset-0 z-50 bg-black/80 overflow-auto p-4">
          <div className="max-w-5xl mx-auto">
            <BookViewer
              pages={previewPages}
              title={previewBook.metadata?.bookTitle || "Book Preview"}
              onClose={closePreview}
              bookCategory={categorizeBook(previewBook)}
              purchased={previewBook.purchased ?? false}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div style={{ color: "white", padding: "40px", background: "#1a1a2e", minHeight: "100vh" }}>Loading...</div>}>
      <Content />
    </Suspense>
  );
}
