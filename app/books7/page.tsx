"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";

// LEVEL 6: Add useSearchParams (requires Suspense)
function Content() {
  const searchParams = useSearchParams();
  const param = searchParams.get("test") || "none";

  return (
    <div style={{ padding: "40px" }}>
      <h1 style={{ color: "white", marginBottom: "20px" }}>Level 6: With useSearchParams</h1>
      <p style={{ color: "#888", marginBottom: "20px" }}>Param: {param}</p>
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

export default function Books7Page() {
  return (
    <div style={{ background: "#1a1a2e", minHeight: "100vh" }}>
      <Header theme="dark" />
      <Suspense fallback={<div style={{ color: "white", padding: "40px" }}>Loading...</div>}>
        <Content />
      </Suspense>
    </div>
  );
}
