"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import Header from "@/components/ui/Header";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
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
                  Check your email
                </h1>
                <p className="text-text-muted text-center mb-6">
                  We&apos;ve sent a password reset link to{" "}
                  <span className="text-white font-semibold">{email}</span>
                </p>
                <p className="text-text-muted text-sm text-center mb-6">
                  Click the link in the email to reset your password. The link will expire in 1 hour.
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => {
                      setSuccess(false);
                      setEmail("");
                    }}
                    className="w-full bg-brand-purple-muted text-white font-bold py-3 rounded-full hover:bg-brand-purple transition-colors"
                  >
                    Try a different email
                  </button>
                  <Link
                    href="/login"
                    className="w-full bg-accent-gold text-brand-dark font-extrabold py-3 rounded-full text-center hover:bg-accent-gold-light transition-colors"
                  >
                    Back to sign in
                  </Link>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-3xl font-black text-white text-center mb-2">
                  Forgot password?
                </h1>
                <p className="text-text-muted text-center mb-8">
                  Enter your email and we&apos;ll send you a reset link
                </p>

                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-bold text-text-muted mb-2"
                    >
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                      placeholder="you@example.com"
                    />
                  </div>

                  {error && (
                    <p className="text-accent-pink text-sm text-center">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-accent-gold text-brand-dark font-extrabold py-4 rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50"
                  >
                    {loading ? "Sending..." : "Send reset link"}
                  </button>
                </form>

                <p className="text-text-muted text-center mt-6">
                  Remember your password?{" "}
                  <Link
                    href="/login"
                    className="text-accent-gold hover:text-accent-gold-light font-bold"
                  >
                    Sign in
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
