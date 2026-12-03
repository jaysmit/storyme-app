"use client";

import Link from "next/link";
import Header from "@/components/ui/Header";

// LEVEL 2: Add Header component
export default function Books3Page() {
  return (
    <div style={{ background: "#1a1a2e", minHeight: "100vh" }}>
      <Header theme="dark" />
      <div style={{ padding: "40px" }}>
        <h1 style={{ color: "white", marginBottom: "20px" }}>Level 2: With Header</h1>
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
