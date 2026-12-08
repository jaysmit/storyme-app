"use client";

/**
 * AuthenticatedOrchestrator
 *
 * Wrapper that only renders the GenerationOrchestrator for authenticated users.
 * Checks authentication state before rendering to avoid unnecessary API calls.
 * Also handles browser notifications when books complete.
 */

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { GenerationOrchestrator } from "./GenerationOrchestrator";

export function AuthenticatedOrchestrator() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const notificationPermissionRef = useRef<NotificationPermission | null>(null);

  useEffect(() => {
    const supabase = createClient();

    // Check initial auth state
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session);
      setIsLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAuthenticated(!!session);
    });

    // Request notification permission when user is authenticated
    if (typeof window !== "undefined" && "Notification" in window) {
      notificationPermissionRef.current = Notification.permission;
      if (Notification.permission === "default") {
        // Request permission after a short delay (better UX)
        const timer = setTimeout(() => {
          Notification.requestPermission().then((permission) => {
            notificationPermissionRef.current = permission;
          });
        }, 5000);
        return () => {
          clearTimeout(timer);
          subscription.unsubscribe();
        };
      }
    }

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Handle book completion - show browser notification
  const handleBookComplete = useCallback((bookId: string) => {
    console.log(`[AUTH_ORCHESTRATOR] Book completed: ${bookId}`);

    // Show browser notification if permitted
    if (
      typeof window !== "undefined" &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        const notification = new Notification("Your book is ready! 📚", {
          body: "Your storybook has finished generating. Click to view it.",
          icon: "/images/logo-icon.png",
          tag: `book-complete-${bookId}`,
          requireInteraction: false,
        });

        notification.onclick = () => {
          window.focus();
          window.location.href = `/books?preview=${bookId}`;
          notification.close();
        };

        // Auto-close after 10 seconds
        setTimeout(() => notification.close(), 10000);
      } catch (err) {
        console.error("[AUTH_ORCHESTRATOR] Notification error:", err);
      }
    }

    // Also play a subtle sound if page is in background
    if (document.hidden) {
      try {
        // Create a simple beep using Web Audio API
        const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        oscillator.frequency.value = 800;
        oscillator.type = "sine";
        gainNode.gain.value = 0.1;

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.15);
      } catch {
        // Audio not available, ignore
      }
    }
  }, []);

  // Don't render anything while loading or if not authenticated
  if (isLoading || !isAuthenticated) {
    return null;
  }

  return <GenerationOrchestrator onBookComplete={handleBookComplete} />;
}
