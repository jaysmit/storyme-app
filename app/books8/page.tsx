"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";

// LEVEL 7: Add real API fetch
function Content() {
  const searchParams = useSearchParams();
  const [books, setBooks] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);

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
  }, []);

  return (
    <div style={{ padding: "40px" }}>
      <h1 style={{ color: "white", marginBottom: "20px" }}>Level 7: With API fetch</h1>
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
    </div>
  );
}

export default function Books8Page() {
  return (
    <div style={{ background: "#1a1a2e", minHeight: "100vh" }}>
      <Header theme="dark" />
      <Suspense fallback={<div style={{ color: "white", padding: "40px" }}>Loading...</div>}>
        <Content />
      </Suspense>
    </div>
  );
}
