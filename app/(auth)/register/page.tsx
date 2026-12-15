"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Header from "@/components/ui/Header";
import { signupEvents } from "@/lib/analytics";

function RegisterForm() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";
  const referralCode = searchParams.get("ref") || "";
  const redirectTo = searchParams.get("redirect") || "/books";

  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");

  // Track signup page view
  useEffect(() => {
    signupEvents.started();
  }, []);

  // Update email if URL param changes
  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  // Store referral code in localStorage so we can apply it after verification
  useEffect(() => {
    if (referralCode) {
      localStorage.setItem("referralCode", referralCode.toUpperCase());
    }
  }, [referralCode]);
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
        emailRedirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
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
      signupEvents.completed("email");
      setVerificationSent(true);
      setLoading(false);
    } else if (data.session) {
      // User logged in directly (email confirmation disabled)
      signupEvents.completed("email");
      window.location.href = redirectTo;
    }
  }

  // Resend verification email
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  async function handleGoogleSignIn() {
    setError("");
    setLoading(true);

    // Track signup method
    signupEvents.completed("google");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    setResending(true);
    setResendSuccess(false);

    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`,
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

      {/* Social login */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={loading}
        className="w-full flex items-center justify-center gap-3 bg-white text-gray-800 font-bold py-3 px-4 rounded-xl hover:bg-gray-100 transition-colors disabled:opacity-50 mb-4"
      >
        <svg width="20" height="20" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Continue with Google
      </button>

      <div className="relative mb-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-brand-purple-muted"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-4 bg-brand-purple-light text-text-muted">or</span>
        </div>
      </div>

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
          {/* Password strength indicator */}
          <div className="mt-2">
            <div className="flex gap-1">
              {[1, 2, 3, 4].map((level) => {
                const strength = password.length === 0 ? 0 :
                  password.length < 6 ? 1 :
                  password.length < 8 ? 2 :
                  (password.match(/[A-Z]/) && password.match(/[0-9]/)) ? 4 : 3;
                const colors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-green-500"];
                return (
                  <div
                    key={level}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      level <= strength ? colors[strength - 1] : "bg-brand-purple-muted"
                    }`}
                  />
                );
              })}
            </div>
            <p className="text-xs text-text-muted mt-1">
              {password.length === 0 ? "At least 6 characters" :
               password.length < 6 ? "Too short" :
               password.length < 8 ? "Could be stronger" :
               (password.match(/[A-Z]/) && password.match(/[0-9]/)) ? "Strong password" : "Good password"}
            </p>
          </div>
        </div>

        {/* Terms acceptance */}
        <p className="text-xs text-text-muted text-center">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="text-accent-gold hover:underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-accent-gold hover:underline">
            Privacy Policy
          </Link>
          .
        </p>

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
          href={redirectTo !== "/books" ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login"}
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
