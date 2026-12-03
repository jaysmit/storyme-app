"use client";

import { useState, useEffect } from "react";

interface GenerationCountdownProps {
  /** Unique key for localStorage (e.g., "character-123" or "book-edit-456-page-0") */
  storageKey: string;
  /** Estimated duration in seconds */
  estimatedSeconds?: number;
  /** Whether generation is currently active */
  isGenerating: boolean;
  /** Callback when generation starts (to set start time) */
  onStart?: () => void;
  /** Text to show (e.g., "Creating illustration..." or "Regenerating image...") */
  label?: string;
  /** Subtext to show */
  sublabel?: string;
}

const STORAGE_PREFIX = "fableandme-gen-";

export function GenerationCountdown({
  storageKey,
  estimatedSeconds = 45,
  isGenerating,
  label = "Generating...",
  sublabel = "This may take a moment",
}: GenerationCountdownProps) {
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const [isOvertime, setIsOvertime] = useState(false);

  const fullKey = STORAGE_PREFIX + storageKey;

  useEffect(() => {
    if (isGenerating) {
      // Check if we have a stored start time
      let startTime = localStorage.getItem(fullKey);

      if (!startTime) {
        // Start new timer
        startTime = Date.now().toString();
        localStorage.setItem(fullKey, startTime);
      }

      const start = parseInt(startTime, 10);
      const elapsed = Math.floor((Date.now() - start) / 1000);
      const remaining = Math.max(0, estimatedSeconds - elapsed);

      setSecondsRemaining(remaining);
      setIsOvertime(remaining === 0);

      // Update every second
      const interval = setInterval(() => {
        const newElapsed = Math.floor((Date.now() - start) / 1000);
        const newRemaining = Math.max(0, estimatedSeconds - newElapsed);

        setSecondsRemaining(newRemaining);
        setIsOvertime(newRemaining === 0);
      }, 1000);

      return () => clearInterval(interval);
    } else {
      // Clear storage when generation stops
      localStorage.removeItem(fullKey);
      setSecondsRemaining(null);
      setIsOvertime(false);
    }
  }, [isGenerating, fullKey, estimatedSeconds]);

  if (!isGenerating || secondsRemaining === null) {
    return null;
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
      return `${mins}:${secs.toString().padStart(2, "0")}`;
    }
    return `${secs}s`;
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center">
      {/* Spinning loader */}
      <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mb-3" />

      {/* Label */}
      <p className="text-white font-bold">{label}</p>

      {/* Countdown or overtime message */}
      {isOvertime ? (
        <p className="text-text-muted text-sm mt-1">Almost there...</p>
      ) : (
        <p className="text-accent-gold text-lg font-bold mt-2">
          ~{formatTime(secondsRemaining)}
        </p>
      )}

      {/* Sublabel */}
      {!isOvertime && <p className="text-text-muted text-sm mt-1">{sublabel}</p>}
    </div>
  );
}

/**
 * Start tracking generation time for a given key.
 * Call this when generation begins.
 */
export function startGenerationTimer(storageKey: string) {
  const fullKey = STORAGE_PREFIX + storageKey;
  localStorage.setItem(fullKey, Date.now().toString());
}

/**
 * Clear generation timer for a given key.
 * Call this when generation completes or fails.
 */
export function clearGenerationTimer(storageKey: string) {
  const fullKey = STORAGE_PREFIX + storageKey;
  localStorage.removeItem(fullKey);
}

/**
 * Check if a generation is in progress (has a stored start time).
 */
export function isGenerationInProgress(storageKey: string): boolean {
  const fullKey = STORAGE_PREFIX + storageKey;
  return localStorage.getItem(fullKey) !== null;
}
