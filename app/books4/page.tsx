"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/ui/Header";

// LEVEL 3: Add useState
export default function Books4Page() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ background: "#1a1a2e", minHeight: "100vh" }}>
      <Header theme="dark" />
      <div style={{ padding: "40px" }}>
        <h1 style={{ color: "white", marginBottom: "20px" }}>Level 3: With useState (count: {count})</h1>
        <button
          onClick={() => setCount(c => c + 1)}
          style={{ marginRight: "10px", padding: "10px 20px" }}
        >
          Increment
        </button>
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
