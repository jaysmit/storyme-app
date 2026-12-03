"use client";

export default function Books2Page() {
  return (
    <div style={{ padding: "20px", backgroundColor: "#1a1a2e", minHeight: "100vh" }}>
      <h1 style={{ color: "white" }}>Books 2 - Test Page</h1>
      <p style={{ color: "#888" }}>This is a minimal test page.</p>

      <a
        href="/create"
        style={{
          display: "inline-block",
          marginTop: "20px",
          padding: "15px 30px",
          backgroundColor: "#F4C95D",
          color: "#1a1a2e",
          borderRadius: "30px",
          textDecoration: "none",
          fontWeight: "bold"
        }}
      >
        Go to Create
      </a>
    </div>
  );
}
