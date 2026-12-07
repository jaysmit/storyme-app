"use client";

import { useState } from "react";

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: {
    bookId?: string;
    bookTitle?: string;
    pageNumber?: number;
    errorMessage?: string;
    errorType?: "generation_failed" | "page_stuck" | "other";
  };
}

export default function BugReportModal({ isOpen, onClose, context }: BugReportModalProps) {
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/bug-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...context,
          description,
          contactEmail: email || undefined,
          userAgent: navigator.userAgent,
          url: window.location.href,
          timestamp: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to submit report");
      }

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setDescription("");
    setEmail("");
    setSubmitted(false);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70" onClick={handleClose} />

      {/* Modal */}
      <div className="relative bg-brand-dark border border-brand-purple-muted rounded-2xl w-full max-w-md p-6 shadow-2xl">
        {submitted ? (
          // Success state
          <div className="text-center py-4">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2.5">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Report Submitted</h3>
            <p className="text-text-muted mb-6">
              Thank you for letting us know. We&apos;ll look into this and get back to you if needed.
            </p>
            <button
              onClick={handleClose}
              className="px-6 py-2.5 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          // Form state
          <>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Report an Issue</h3>
              <button
                onClick={handleClose}
                className="p-1.5 rounded-lg hover:bg-brand-purple-muted text-text-muted hover:text-white transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Context info */}
            {(context.bookTitle || context.pageNumber !== undefined || context.errorMessage) && (
              <div className="bg-brand-purple/30 border border-brand-purple-muted rounded-xl p-3 mb-4 text-sm">
                <p className="text-text-muted mb-1">Issue details (auto-filled):</p>
                {context.bookTitle && (
                  <p className="text-white"><span className="text-text-muted">Book:</span> {context.bookTitle}</p>
                )}
                {context.pageNumber !== undefined && (
                  <p className="text-white"><span className="text-text-muted">Page:</span> {context.pageNumber === 0 ? "Cover" : context.pageNumber}</p>
                )}
                {context.errorMessage && (
                  <p className="text-red-400 text-xs mt-1">{context.errorMessage}</p>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-1.5">
                  What happened? <span className="text-text-muted">(optional)</span>
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what you were doing and what went wrong..."
                  rows={3}
                  className="w-full px-4 py-3 bg-brand-purple-light border border-brand-purple-muted rounded-xl text-white placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-1.5">
                  Your email <span className="text-text-muted">(optional, for follow-up)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-4 py-3 bg-brand-purple-light border border-brand-purple-muted rounded-xl text-white placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                />
              </div>

              {error && (
                <p className="text-red-400 text-sm">{error}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-2.5 border border-brand-purple-muted text-white font-medium rounded-full hover:bg-brand-purple-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-brand-dark border-t-transparent rounded-full animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send Report"
                  )}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
