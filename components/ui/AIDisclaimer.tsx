"use client";

interface AIDisclaimerProps {
  variant?: "inline" | "banner" | "compact";
  className?: string;
}

export default function AIDisclaimer({ variant = "inline", className = "" }: AIDisclaimerProps) {
  if (variant === "compact") {
    return (
      <p className={`text-[10px] text-text-muted/70 ${className}`}>
        AI-generated • Likeness may vary
      </p>
    );
  }

  if (variant === "banner") {
    return (
      <div className={`bg-brand-dark/30 border border-brand-purple-muted/50 rounded-lg p-3 ${className}`}>
        <div className="flex items-start gap-2">
          <svg
            className="w-4 h-4 text-accent-gold shrink-0 mt-0.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4M12 8h.01" />
          </svg>
          <div>
            <p className="text-xs text-text-muted leading-relaxed">
              <strong className="text-white">AI-Generated Content:</strong> Illustrations are artistic
              interpretations created by artificial intelligence. Character likeness may vary from
              the original photos.{" "}
              <a href="/guidelines" className="text-accent-gold hover:underline">
                Learn more
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Default "inline" variant
  return (
    <p className={`text-[11px] text-text-muted text-center leading-relaxed ${className}`}>
      AI-generated illustration is an artistic interpretation, not a photorealistic reproduction.
      Likeness may vary.{" "}
      <a href="/guidelines" target="_blank" className="text-accent-gold/80 hover:text-accent-gold">
        Learn more
      </a>
    </p>
  );
}
