"use client";

import { useState, useEffect } from "react";

interface RecentActivity {
  name: string;
  action: string;
  time: string;
  location: string;
}

// Sample activities - in production, these would come from an API
const sampleActivities: RecentActivity[] = [
  { name: "Sarah M.", action: "just created a storybook", time: "2 minutes ago", location: "Melbourne" },
  { name: "David K.", action: "ordered a printed book", time: "5 minutes ago", location: "Sydney" },
  { name: "Emma L.", action: "just created a storybook", time: "8 minutes ago", location: "Brisbane" },
  { name: "Michael T.", action: "added 3 characters", time: "12 minutes ago", location: "Perth" },
  { name: "Jessica R.", action: "just created a storybook", time: "15 minutes ago", location: "Adelaide" },
  { name: "James W.", action: "ordered a printed book", time: "18 minutes ago", location: "Auckland" },
  { name: "Sophie H.", action: "just created a storybook", time: "22 minutes ago", location: "Gold Coast" },
  { name: "Daniel C.", action: "added 2 characters", time: "25 minutes ago", location: "Canberra" },
];

export default function SocialProofNotification() {
  const [visible, setVisible] = useState(false);
  const [currentActivity, setCurrentActivity] = useState<RecentActivity | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Don't show on mobile
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      return;
    }

    // Check if user dismissed recently
    const lastDismissed = localStorage.getItem("socialProofDismissed");
    if (lastDismissed) {
      const dismissedTime = parseInt(lastDismissed, 10);
      // Don't show for 24 hours after dismissal
      if (Date.now() - dismissedTime < 24 * 60 * 60 * 1000) {
        return;
      }
    }

    // Show first notification after 5 seconds
    const initialTimeout = setTimeout(() => {
      showNextActivity();
    }, 5000);

    return () => clearTimeout(initialTimeout);
  }, []);

  useEffect(() => {
    if (!currentActivity || dismissed) return;

    // Hide after 6 seconds
    const hideTimeout = setTimeout(() => {
      setVisible(false);
    }, 6000);

    // Show next notification after 20-40 seconds
    const nextTimeout = setTimeout(() => {
      showNextActivity();
    }, 20000 + Math.random() * 20000);

    return () => {
      clearTimeout(hideTimeout);
      clearTimeout(nextTimeout);
    };
  }, [currentActivity, dismissed]);

  function showNextActivity() {
    if (dismissed) return;
    const randomIndex = Math.floor(Math.random() * sampleActivities.length);
    setCurrentActivity(sampleActivities[randomIndex]);
    setVisible(true);
  }

  function handleDismiss() {
    setVisible(false);
    setDismissed(true);
    localStorage.setItem("socialProofDismissed", Date.now().toString());
  }

  if (!visible || !currentActivity || dismissed) return null;

  return (
    <div
      className="fixed bottom-4 left-4 z-50 animate-slide-up"
      style={{
        animation: "slideUp 0.3s ease-out",
      }}
    >
      <style jsx>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
      <div className="bg-white rounded-xl shadow-lg p-4 max-w-xs border border-gray-100 flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-accent-gold/20 flex items-center justify-center shrink-0">
          <span className="text-lg">📖</span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-gray-900 text-sm font-medium">
            <span className="font-bold">{currentActivity.name}</span> from {currentActivity.location}
          </p>
          <p className="text-gray-600 text-sm">{currentActivity.action}</p>
          <p className="text-gray-400 text-xs mt-1">{currentActivity.time}</p>
        </div>
        <button
          onClick={handleDismiss}
          className="text-gray-400 hover:text-gray-600 p-1"
          aria-label="Dismiss notification"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
