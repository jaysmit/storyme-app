"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html>
      <body style={{
        margin: 0,
        minHeight: "100vh",
        backgroundColor: "#1a1625",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "system-ui, sans-serif"
      }}>
        <div style={{ textAlign: "center", padding: "24px" }}>
          <div style={{ fontSize: "64px", marginBottom: "16px" }}>
            <svg
              width="80"
              height="80"
              viewBox="0 0 24 24"
              fill="#F4C95D"
              style={{ margin: "0 auto" }}
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
          </div>
          <h1 style={{
            color: "#ffffff",
            fontSize: "28px",
            fontWeight: "bold",
            marginBottom: "16px"
          }}>
            Something went wrong
          </h1>
          <p style={{
            color: "#a0a0a0",
            marginBottom: "32px"
          }}>
            We encountered an unexpected error. Please try again.
          </p>
          <button
            onClick={() => reset()}
            style={{
              padding: "12px 32px",
              backgroundColor: "#F4C95D",
              color: "#1a1625",
              fontWeight: "bold",
              border: "none",
              borderRadius: "9999px",
              cursor: "pointer",
              fontSize: "16px"
            }}
          >
            Try Again
          </button>
        </div>
      </body>
    </html>
  );
}
