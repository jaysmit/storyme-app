"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";

// LEVEL 9: Add useRef and intervals (like real books page)
function Content() {
  const searchParams = useSearchParams();
  const [books, setBooks] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    async function fetchBooks() {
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
    }
    fetchBooks();

    // Set up interval like real page
    intervalRef.current = setInterval(() => {
      console.log("Interval tick");
    }, 5000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <main style={{ padding: "40px", flex: 1 }}>
      <h1 style={{ color: "white", marginBottom: "20px" }}>Level 9: With intervals/refs</h1>
      <p style={{ color: "#888", marginBottom: "20px" }}>
        {loading ? "Loading..." : `Found ${books.length} books`}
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

export default function Books10Page() {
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
