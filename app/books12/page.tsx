"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import BookViewer from "@/components/BookViewer";

// LEVEL 11: Add BookViewer component
function Content() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [books, setBooks] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const [showViewer, setShowViewer] = useState(false);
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
      <h1 style={{ color: "white", marginBottom: "20px" }}>Level 11: With BookViewer</h1>
      <p style={{ color: "#888", marginBottom: "20px" }}>
        {loading ? "Loading..." : `Found ${books.length} books`}
      </p>
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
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
          Link: Go to Create
        </Link>
        <button
          onClick={() => router.push("/create")}
          style={{
            padding: "15px 30px",
            background: "#22c55e",
            color: "white",
            borderRadius: "8px",
            fontWeight: "bold",
            border: "none",
            cursor: "pointer"
          }}
        >
          Router: Go to Create
        </button>
        <button
          onClick={() => setShowViewer(true)}
          style={{
            padding: "15px 30px",
            background: "#3b82f6",
            color: "white",
            borderRadius: "8px",
            fontWeight: "bold",
            border: "none",
            cursor: "pointer"
          }}
        >
          Open BookViewer
        </button>
      </div>

      {showViewer && (
        <BookViewer
          title="Test Book"
          pages={[
            { page_number: 0, url: "/images/the-dragon-of-castle-valley.jpg", title: "Cover", story_text: "Test" }
          ]}
          onClose={() => setShowViewer(false)}
          bookCategory="book"
          purchased={true}
        />
      )}
    </main>
  );
}

export default function Books12Page() {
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
