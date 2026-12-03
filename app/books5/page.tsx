"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/ui/Header";

// LEVEL 4: Add useEffect with fetch
export default function Books5Page() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<string | null>(null);

  useEffect(() => {
    // Simulate fetch
    setTimeout(() => {
      setData("Data loaded!");
      setLoading(false);
    }, 500);
  }, []);

  return (
    <div style={{ background: "#1a1a2e", minHeight: "100vh" }}>
      <Header theme="dark" />
      <div style={{ padding: "40px" }}>
        <h1 style={{ color: "white", marginBottom: "20px" }}>Level 4: With useEffect</h1>
        <p style={{ color: "#888", marginBottom: "20px" }}>
          {loading ? "Loading..." : data}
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
    </div>
  );
}
