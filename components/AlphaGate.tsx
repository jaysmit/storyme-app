"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { showSuccess, showError } from "@/components/ui/Toast";
import Link from "next/link";

interface AlphaGateProps {
  children: React.ReactNode;
}

/**
 * Alpha Gate Component
 *
 * Wraps protected content and shows invite code form for unverified users.
 * Admins and verified alpha users pass through automatically.
 */
export default function AlphaGate({ children }: AlphaGateProps) {
  const [isChecking, setIsChecking] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setIsLoggedIn(false);
        setHasAccess(false);
        setIsChecking(false);
        return;
      }

      setIsLoggedIn(true);

      const response = await fetch("/api/alpha/verify");
      const data = await response.json();

      setHasAccess(data.hasAccess || false);
    } catch (error) {
      console.error("Failed to check alpha access:", error);
      setHasAccess(false);
    } finally {
      setIsChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/alpha/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: inviteCode.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        showError("Invalid Code", data.error || "Please check your invite code and try again.");
        return;
      }

      showSuccess("Welcome to the Alpha!", data.message);
      setHasAccess(true);
    } catch (error) {
      console.error("Failed to verify invite:", error);
      showError("Error", "Failed to verify invite code. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state
  if (isChecking) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-muted">Checking access...</p>
        </div>
      </div>
    );
  }

  // Has access - show content
  if (hasAccess) {
    return <>{children}</>;
  }

  // Not logged in
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center">
          <div className="mb-8">
            <div className="w-20 h-20 bg-accent-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#F4C95D" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Alpha Access Required</h1>
            <p className="text-text-muted">
              Fable & Me is in private alpha. Please sign in and enter your invite code to continue.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              href="/login"
              className="bg-accent-gold text-brand-dark font-bold py-3 px-6 rounded-lg hover:bg-accent-gold-light transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="border border-brand-purple-muted text-white font-bold py-3 px-6 rounded-lg hover:border-white/30 transition-colors"
            >
              Create Account
            </Link>
          </div>

          <p className="mt-8 text-sm text-text-muted">
            Don&apos;t have an invite code?{" "}
            <a href="mailto:hello@fableandme.com" className="text-accent-gold hover:underline">
              Request access
            </a>
          </p>
        </div>
      </div>
    );
  }

  // Logged in but no access - show invite code form
  return (
    <div className="min-h-screen bg-brand-dark flex items-center justify-center p-6">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-accent-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#F4C95D" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Enter Your Invite Code</h1>
          <p className="text-text-muted">
            Fable & Me is in private alpha. Enter the invite code you received to get started.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="INVITE CODE"
              className="w-full px-4 py-3 bg-brand-purple-light border border-brand-purple-muted rounded-lg text-white text-center text-lg tracking-widest font-bold placeholder-text-muted focus:outline-none focus:border-accent-gold"
              autoComplete="off"
              autoCapitalize="characters"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !inviteCode.trim()}
            className="w-full bg-accent-gold text-brand-dark font-bold py-3 rounded-lg hover:bg-accent-gold-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Verifying..." : "Unlock Alpha Access"}
          </button>
        </form>

        <div className="mt-8 text-center text-sm text-text-muted">
          <p>
            Don&apos;t have an invite code?{" "}
            <a href="mailto:hello@fableandme.com" className="text-accent-gold hover:underline">
              Request access
            </a>
          </p>
          <p className="mt-2">
            Or{" "}
            <Link href="/" className="text-accent-gold hover:underline">
              explore the landing page
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
