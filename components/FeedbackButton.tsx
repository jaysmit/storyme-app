"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { showSuccess, showError } from "@/components/ui/Toast";

interface FeedbackButtonProps {
  className?: string;
}

type FeedbackType = "bug" | "idea" | "praise" | "question";

const FEEDBACK_TYPES: { value: FeedbackType; label: string; emoji: string }[] = [
  { value: "bug", label: "Bug Report", emoji: "🐛" },
  { value: "idea", label: "Idea / Suggestion", emoji: "💡" },
  { value: "praise", label: "Something I Love", emoji: "❤️" },
  { value: "question", label: "Question", emoji: "❓" },
];

export default function FeedbackButton({ className = "" }: FeedbackButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackType, setFeedbackType] = useState<FeedbackType>("idea");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Get user email on mount
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email || null);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsSubmitting(true);

    try {
      // Auto-capture context
      const context = {
        page: window.location.pathname,
        url: window.location.href,
        userAgent: navigator.userAgent,
        screenSize: `${window.innerWidth}x${window.innerHeight}`,
        timestamp: new Date().toISOString(),
      };

      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: feedbackType,
          message: message.trim(),
          rating,
          email: userEmail,
          context,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit feedback");
      }

      showSuccess("Thanks for your feedback!", "We really appreciate you helping us improve.");
      setIsOpen(false);
      setMessage("");
      setRating(null);
      setFeedbackType("idea");
    } catch (error) {
      console.error("Feedback submission error:", error);
      showError("Couldn't send feedback", "Please try again or email us at hello@fableandme.com");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Button - small and unobtrusive */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-3 right-3 z-40 bg-accent-gold/90 text-brand-dark text-xs font-semibold px-2.5 py-1.5 rounded-full shadow-md hover:bg-accent-gold transition-all hover:scale-105 flex items-center gap-1.5 ${className}`}
        aria-label="Give feedback"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span>Feedback</span>
      </button>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />

          {/* Modal Content */}
          <div className="relative bg-brand-dark border border-brand-purple-muted rounded-2xl w-full max-w-md p-6 shadow-2xl">
            {/* Close button */}
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 text-text-muted hover:text-white"
              aria-label="Close"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            <h2 className="text-xl font-bold text-white mb-1">Share Your Feedback</h2>
            <p className="text-text-muted text-sm mb-4">
              This is early alpha - your feedback shapes the product!
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Feedback Type */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  What type of feedback?
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {FEEDBACK_TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFeedbackType(type.value)}
                      className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        feedbackType === type.value
                          ? "bg-accent-gold/20 border-accent-gold text-white"
                          : "border-brand-purple-muted text-text-muted hover:border-white/30"
                      }`}
                    >
                      {type.emoji} {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="feedback-message" className="block text-sm font-medium text-white mb-2">
                  Your message
                </label>
                <textarea
                  id="feedback-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    feedbackType === "bug"
                      ? "What happened? What did you expect to happen?"
                      : feedbackType === "idea"
                      ? "What would make Fable & Me even better?"
                      : feedbackType === "praise"
                      ? "What's working well for you?"
                      : "What would you like to know?"
                  }
                  rows={4}
                  className="w-full px-3 py-2 bg-brand-purple-light border border-brand-purple-muted rounded-lg text-white placeholder-text-muted focus:outline-none focus:border-accent-gold"
                  required
                />
              </div>

              {/* Rating (optional) */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  How&apos;s your experience so far? <span className="text-text-muted">(optional)</span>
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(rating === star ? null : star)}
                      className={`w-10 h-10 rounded-lg border transition-colors ${
                        rating && rating >= star
                          ? "bg-accent-gold border-accent-gold text-brand-dark"
                          : "border-brand-purple-muted text-text-muted hover:border-white/30"
                      }`}
                    >
                      {star}
                    </button>
                  ))}
                </div>
              </div>

              {/* Context info */}
              <p className="text-xs text-text-muted">
                We&apos;ll automatically include which page you&apos;re on and your browser info to help us fix issues.
                {userEmail && (
                  <span> Sending as <strong className="text-white">{userEmail}</strong></span>
                )}
              </p>

              {/* Submit */}
              <button
                type="submit"
                disabled={isSubmitting || !message.trim()}
                className="w-full bg-accent-gold text-brand-dark font-bold py-3 rounded-lg hover:bg-accent-gold-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Sending..." : "Send Feedback"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
