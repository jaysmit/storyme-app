"use client";

import { Suspense } from "react";
import Link from "next/link";
import Header from "@/components/ui/Header";

// LEVEL 5: Add Suspense boundary
function Content() {
  return (
    <div style={{ padding: "40px" }}>
      <h1 style={{ color: "white", marginBottom: "20px" }}>Level 5: With Suspense</h1>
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

export default function Books6Page() {
  return (
    <div style={{ background: "#1a1a2e", minHeight: "100vh" }}>
      <Header theme="dark" />
      <Suspense fallback={<div style={{ color: "white", padding: "40px" }}>Loading...</div>}>
        <Content />
      </Suspense>
    </div>
  );
}
