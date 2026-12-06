"use client";

import { useState, useEffect } from "react";
import { showSuccess } from "@/components/ui/Toast";

interface BookFeedbackProps {
  bookId: string;
  onClose?: () => void;
}

export default function BookFeedback({ bookId, onClose }: BookFeedbackProps) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [existingFeedback, setExistingFeedback] = useState<{ rating: number; comment?: string } | null>(null);
  const [loading, setLoading] = useState(true);

  // Check for existing feedback
  useEffect(() => {
    async function checkFeedback() {
      try {
        const res = await fetch(`/api/books/${bookId}/feedback`);
        if (res.ok) {
          const data = await res.json();
          if (data.feedback) {
            setExistingFeedback(data.feedback);
            setRating(data.feedback.rating);
            setComment(data.feedback.comment || "");
          }
        }
      } catch (error) {
        console.error("Failed to check feedback:", error);
      } finally {
        setLoading(false);
      }
    }
    checkFeedback();
  }, [bookId]);

  const handleSubmit = async () => {
    if (rating === 0) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/books/${bookId}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment: comment.trim() || null }),
      });

      if (res.ok) {
        setSubmitted(true);
        showSuccess("Thank you!", "Your feedback helps us improve.");
        setTimeout(() => {
          onClose?.();
        }, 2000);
      }
    } catch (error) {
      console.error("Failed to submit feedback:", error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 animate-pulse">
        <div className="h-4 bg-brand-purple-muted rounded w-1/2 mx-auto mb-2" />
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="w-8 h-8 bg-brand-purple-muted rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  if (submitted || existingFeedback) {
    return (
      <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 text-center">
        <div className="text-2xl mb-2">🌟</div>
        <p className="text-white font-medium">
          {submitted ? "Thanks for your feedback!" : "You rated this book"}
        </p>
        <div className="flex justify-center gap-1 mt-2">
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              className={`text-xl ${
                star <= (existingFeedback?.rating || rating)
                  ? "text-accent-gold"
                  : "text-brand-purple-muted"
              }`}
            >
              ★
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
      <p className="text-white font-medium text-center mb-3">
        How was your book?
      </p>

      {/* Star rating */}
      <div className="flex justify-center gap-2 mb-4">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onClick={() => setRating(star)}
            onMouseEnter={() => setHoveredRating(star)}
            onMouseLeave={() => setHoveredRating(0)}
            className="w-10 h-10 text-2xl transition-transform hover:scale-110 focus:outline-none"
            aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
          >
            <span
              className={
                star <= (hoveredRating || rating)
                  ? "text-accent-gold"
                  : "text-brand-purple-muted"
              }
            >
              ★
            </span>
          </button>
        ))}
      </div>

      {/* Optional comment */}
      {rating > 0 && (
        <div className="mb-4">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Any comments? (optional)"
            rows={2}
            className="w-full px-3 py-2 rounded-lg bg-brand-dark border border-brand-purple-muted text-white placeholder-text-muted text-sm resize-none focus:outline-none focus:ring-1 focus:ring-accent-gold"
          />
        </div>
      )}

      {/* Submit button */}
      <div className="flex justify-center gap-2">
        {onClose && (
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-text-muted hover:text-white transition-colors"
          >
            Skip
          </button>
        )}
        <button
          onClick={handleSubmit}
          disabled={rating === 0 || submitting}
          className="px-6 py-2 bg-accent-gold text-brand-dark text-sm font-bold rounded-full hover:bg-accent-gold/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {submitting ? "Sending..." : "Submit"}
        </button>
      </div>
    </div>
  );
}
