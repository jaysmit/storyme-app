"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Header from "@/components/ui/Header";

function RegisterForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");

  // Update email if URL param changes
  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // Check if email confirmation is required
    if (data.user && !data.session) {
      // User created but not logged in = email confirmation required
      setVerificationSent(true);
      setLoading(false);
    } else if (data.session) {
      // User logged in directly (email confirmation disabled)
      window.location.href = "/create";
    }
  }

  // Resend verification email
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  async function handleResendVerification() {
    setResending(true);
    setResendSuccess(false);

    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setResending(false);

    if (error) {
      setError(error.message);
    } else {
      setResendSuccess(true);
      // Reset success message after 5 seconds
      setTimeout(() => setResendSuccess(false), 5000);
    }
  }

  // Show verification sent message
  if (verificationSent) {
    return (
      <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8 text-center">
        <div className="text-5xl mb-4">📧</div>
        <h1 className="text-2xl font-black text-white mb-2">
          Check your email
        </h1>
        <p className="text-text-muted mb-6">
          We&apos;ve sent a verification link to<br />
          <span className="text-white font-bold">{email}</span>
        </p>
        <p className="text-text-muted text-sm mb-6">
          Click the link in the email to verify your account and start creating storybooks.
        </p>
        <div className="space-y-3">
          <button
            onClick={() => setVerificationSent(false)}
            className="w-full border border-brand-purple-muted text-text-muted py-3 rounded-full hover:border-accent-gold hover:text-white transition-colors"
          >
            Use a different email
          </button>

          {resendSuccess ? (
            <p className="text-green-400 text-sm">
              ✓ Verification email sent! Check your inbox.
            </p>
          ) : (
            <button
              onClick={handleResendVerification}
              disabled={resending}
              className="text-accent-gold hover:text-accent-gold-light text-sm font-medium disabled:opacity-50"
            >
              {resending ? "Sending..." : "Resend verification email"}
            </button>
          )}

          <p className="text-text-muted text-xs">
            Didn&apos;t receive the email? Check your spam folder.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8">
      <h1 className="text-3xl font-black text-white text-center mb-2">
        Start your story
      </h1>
      <p className="text-text-muted text-center mb-8">
        Create an account to begin your adventure
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-bold text-text-muted mb-2"
          >
            Your name
          </label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
            placeholder="Jane Smith"
          />
        </div>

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

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-bold text-text-muted mb-2"
          >
            Password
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
          <p className="text-xs text-text-muted mt-1">
            At least 6 characters
          </p>
        </div>

        {error && (
          <p className="text-accent-pink text-sm text-center">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-accent-gold text-brand-dark font-extrabold py-4 rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="text-text-muted text-center mt-6">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-accent-gold hover:text-accent-gold-light font-bold"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

function RegisterFormFallback() {
  return (
    <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8">
      <h1 className="text-3xl font-black text-white text-center mb-2">
        Start your story
      </h1>
      <p className="text-text-muted text-center mb-8">
        Create an account to begin your adventure
      </p>
      <div className="flex flex-col gap-4">
        <div className="h-[76px] bg-brand-dark rounded-xl animate-pulse" />
        <div className="h-[76px] bg-brand-dark rounded-xl animate-pulse" />
        <div className="h-[76px] bg-brand-dark rounded-xl animate-pulse" />
        <div className="h-[56px] bg-accent-gold/50 rounded-full animate-pulse" />
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Suspense fallback={<RegisterFormFallback />}>
            <RegisterForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
