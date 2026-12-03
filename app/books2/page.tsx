"use client";

import Link from "next/link";

// LEVEL 1: Bare minimum - just a Link
export default function Books2Page() {
  return (
    <div style={{ padding: "40px", background: "#1a1a2e", minHeight: "100vh" }}>
      <h1 style={{ color: "white", marginBottom: "20px" }}>Level 1: Basic Link</h1>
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
