"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Header from "@/components/ui/Header";

function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isValidSession, setIsValidSession] = useState<boolean | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const verified = searchParams.get("verified");

  // Check if user has a valid recovery session
  useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();

      // User should have a session from the recovery link
      if (session) {
        setIsValidSession(true);
      } else {
        setIsValidSession(false);
      }
    }

    checkSession();
  }, [supabase.auth]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);

    // Redirect to create page after 2 seconds
    setTimeout(() => {
      router.push("/create");
    }, 2000);
  }

  // Loading state while checking session
  if (isValidSession === null) {
    return (
      <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8">
        <div className="flex items-center justify-center py-8">
          <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  // No valid session - show error
  if (!isValidSession && !verified) {
    return (
      <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8">
        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#EF4444"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        </div>
        <h1 className="text-2xl font-black text-white text-center mb-2">
          Invalid or expired link
        </h1>
        <p className="text-text-muted text-center mb-6">
          This password reset link has expired or is invalid. Please request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="block w-full bg-accent-gold text-brand-dark font-extrabold py-4 rounded-full text-center hover:bg-accent-gold-light transition-colors"
        >
          Request new reset link
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8">
      {success ? (
        <>
          <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#22C55E"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h1 className="text-2xl font-black text-white text-center mb-2">
            Password updated!
          </h1>
          <p className="text-text-muted text-center mb-6">
            Your password has been successfully reset. Redirecting you now...
          </p>
          <Link
            href="/create"
            className="block w-full bg-accent-gold text-brand-dark font-extrabold py-4 rounded-full text-center hover:bg-accent-gold-light transition-colors"
          >
            Continue to app
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-black text-white text-center mb-2">
            Reset your password
          </h1>
          <p className="text-text-muted text-center mb-8">
            Enter your new password below
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-bold text-text-muted mb-2"
              >
                New password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-bold text-text-muted mb-2"
              >
                Confirm new password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                placeholder="••••••••"
              />
            </div>

            <p className="text-text-muted text-xs">
              Password must be at least 6 characters
            </p>

            {error && (
              <p className="text-accent-pink text-sm text-center">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-accent-gold text-brand-dark font-extrabold py-4 rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update password"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

function ResetPasswordFallback() {
  return (
    <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8">
      <h1 className="text-3xl font-black text-white text-center mb-2">
        Reset your password
      </h1>
      <p className="text-text-muted text-center mb-8">
        Enter your new password below
      </p>
      <div className="flex flex-col gap-4">
        <div className="h-[76px] bg-brand-dark rounded-xl animate-pulse" />
        <div className="h-[76px] bg-brand-dark rounded-xl animate-pulse" />
        <div className="h-[56px] bg-accent-gold/50 rounded-full animate-pulse" />
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Suspense fallback={<ResetPasswordFallback />}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
