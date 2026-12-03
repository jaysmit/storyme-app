"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";

// LEVEL 10: Add useRouter and useCallback
function Content() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [books, setBooks] = useState<unknown[]>([]);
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

  return (
    <main style={{ padding: "40px", flex: 1 }}>
      <h1 style={{ color: "white", marginBottom: "20px" }}>Level 10: With useRouter/useCallback</h1>
      <p style={{ color: "#888", marginBottom: "20px" }}>
        {loading ? "Loading..." : `Found ${books.length} books`}
      </p>
      <div style={{ display: "flex", gap: "10px" }}>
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
      </div>
    </main>
  );
}

export default function Books11Page() {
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
