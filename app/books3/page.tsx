"use client";

// STEP 2: + helper functions (categorizeBook, getStoryTitle, isCustomStoryBook)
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

function isCustomStoryBook(book: Book): boolean {
  return book.metadata?.isCustomStory === true;
}

function getStoryTitle(book: Book): string {
  if (book.metadata?.isCustomStory && book.metadata?.bookTitle) {
    return book.metadata.bookTitle;
  }
  return book.metadata?.bookId || "Custom Story";
}

function categorizeBook(book: Book): BookCategory {
  if (book.status === "completed") return "book";
  if (book.status === "generating_full" || book.status === "generating") return "generating";
  if (book.status === "incomplete") return "incomplete";
  return "cover";
}

function Content() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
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

  const covers = books.filter((b) => categorizeBook(b) === "cover");
  const completedBooks = books.filter((b) => categorizeBook(b) === "book");

  return (
    <main style={{ padding: "40px", flex: 1 }}>
      <h1 style={{ color: "white", marginBottom: "20px" }}>STEP2: +helper functions</h1>
      <p style={{ color: "#888", marginBottom: "20px" }}>
        {loading ? "Loading..." : `Found ${books.length} books (${covers.length} covers, ${completedBooks.length} complete)`}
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
          fontWeight: "bold"
        }}
      >
        Go to Create
      </Link>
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
