"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to console for debugging
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-brand-dark flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="text-6xl mb-4">
          <svg
            className="w-20 h-20 mx-auto text-accent-gold"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
          </svg>
        </div>
        <h1 className="text-3xl font-bold text-white mb-4">
          Something went wrong
        </h1>
        <p className="text-text-muted mb-8">
          We hit a bump in the story. Don&apos;t worry, your progress is safe.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() => reset()}
            className="px-8 py-3 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold/90 transition-colors"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-8 py-3 border border-brand-purple-muted text-white font-bold rounded-full hover:bg-brand-purple-muted transition-colors no-underline"
          >
            Go Home
          </Link>
        </div>
        {error.message && (
          <div className="mt-8 p-4 bg-red-900/30 border border-red-500/30 rounded-lg text-left">
            <p className="text-xs text-red-400 font-mono break-all">
              {error.message}
            </p>
            {error.digest && (
              <p className="text-xs text-red-400/70 mt-2">
                Digest: {error.digest}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
