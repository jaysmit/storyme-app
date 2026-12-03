"use client";

// STEP 4: + more state variables (countdown, preview state)
import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { GENERATION_CONFIG, type PageStatus } from "@/lib/types";

interface Book {
  id: string;
  status: string;
  preview_pages: { page_number: number; url: string; title?: string }[];
  page_statuses?: PageStatus[];
  metadata?: { isCustomStory?: boolean; bookTitle?: string; bookId?: string; script?: unknown[] };
  generation_config?: { expectedPageCount?: number };
  created_at: string;
}

type BookCategory = "cover" | "book" | "generating" | "incomplete";

function categorizeBook(book: Book): BookCategory {
  if (book.status === "completed") return "book";
  if (book.status === "generating_full" || book.status === "generating") return "generating";
  if (book.status === "incomplete") return "incomplete";
  return "cover";
}

function BookCard({ book, category }: { book: Book; category: BookCategory }) {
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
      </div>
    </div>
  );
}

function Content() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  // Preview state
  const [previewBook, setPreviewBook] = useState<Book | null>(null);
  const [previewCategory, setPreviewCategory] = useState<BookCategory>("cover");

  // Countdown state
  const [showCountdownModal, setShowCountdownModal] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(120);
  const [countdownBookTitle, setCountdownBookTitle] = useState("");
  const [countdownDismissed, setCountdownDismissed] = useState<string[]>([]);

  // Regeneration state
  const [regenerating, setRegenerating] = useState<Set<string>>(new Set());
  const [regenerationErrors, setRegenerationErrors] = useState<Record<string, string>>({});

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchBooks = useCallback(async () => {
    try {
      const res = await fetch("/api/books");
      if (res.ok) {
        const data = await res.json();
        setBooks(data.books || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBooks();
    intervalRef.current = setInterval(() => {
      console.log("Interval tick");
    }, 5000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchBooks]);

  return (
    <main style={{ padding: "40px", flex: 1 }}>
      <h1 style={{ color: "white", marginBottom: "20px" }}>STEP4: +more state vars</h1>
      <p style={{ color: "#888", marginBottom: "10px" }}>
        Preview: {previewBook ? previewBook.id.slice(0,8) : "none"} |
        Countdown: {showCountdownModal ? "shown" : "hidden"} ({countdownSeconds}s) |
        Regenerating: {regenerating.size}
      </p>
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
            <BookCard key={book.id} book={book} category={categorizeBook(book)} />
          ))
        )}
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <div style={{ background: "#1a1a2e", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Header theme="dark" />
      <Suspense fallback={<div style={{ color: "white", padding: "40px" }}>Loading...</div>}>
        <Content />
      </Suspense>
      <Footer />
    </div>
  );
}
