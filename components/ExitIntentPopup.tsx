"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function ExitIntentPopup() {
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Don't show on mobile (exit intent doesn't work well)
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      return;
    }

    // Check if already shown this session or dismissed recently
    const lastShown = localStorage.getItem("exitIntentShown");
    if (lastShown) {
      const shownTime = parseInt(lastShown, 10);
      // Don't show for 7 days after last show
      if (Date.now() - shownTime < 7 * 24 * 60 * 60 * 1000) {
        return;
      }
    }

    // Check if already registered
    const isRegistered = localStorage.getItem("userRegistered");
    if (isRegistered) {
      return;
    }

    // Track mouse leaving viewport
    const handleMouseLeave = (e: MouseEvent) => {
      // Only trigger when mouse leaves from the top
      if (e.clientY <= 0) {
        setVisible(true);
        localStorage.setItem("exitIntentShown", Date.now().toString());
        // Remove listener after showing once
        document.removeEventListener("mouseleave", handleMouseLeave);
      }
    };

    // Add listener after delay to avoid immediate triggers
    const timeout = setTimeout(() => {
      document.addEventListener("mouseleave", handleMouseLeave);
    }, 10000); // Wait 10 seconds before enabling

    return () => {
      clearTimeout(timeout);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || loading) return;

    setLoading(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        setSubmitted(true);
      }
    } catch {
      // Ignore errors
    } finally {
      setLoading(false);
    }
  }

  function handleClose() {
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative bg-brand-dark border border-brand-purple-muted rounded-3xl p-8 max-w-md w-full shadow-2xl">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-text-muted hover:text-white transition-colors"
          aria-label="Close"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        {submitted ? (
          <div className="text-center">
            <div className="text-5xl mb-4">🎉</div>
            <h2 className="text-2xl font-black text-white mb-2">
              Welcome to the family!
            </h2>
            <p className="text-text-muted mb-6">
              Check your inbox for your discount code. We can&apos;t wait to help you create magical stories!
            </p>
            <Link
              href="/register"
              onClick={handleClose}
              className="inline-block bg-accent-gold text-brand-dark font-bold px-8 py-3 rounded-full hover:bg-accent-gold-light transition-colors"
            >
              Start Creating Now
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <div className="text-5xl mb-4">🎁</div>
              <h2 className="text-2xl font-black text-white mb-2">
                Wait! Get 20% Off
              </h2>
              <p className="text-text-muted">
                Join our newsletter and get a special discount on your first storybook!
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
                className="w-full px-4 py-3 rounded-xl bg-brand-purple-light border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-accent-gold text-brand-dark font-extrabold py-4 rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50"
              >
                {loading ? "Sending..." : "Get My Discount"}
              </button>
            </form>

            <p className="text-center text-text-muted text-xs mt-4">
              No spam, ever. Unsubscribe anytime.
            </p>

            <div className="text-center mt-4">
              <button
                onClick={handleClose}
                className="text-text-muted hover:text-white text-sm"
              >
                No thanks, I&apos;ll pay full price
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
