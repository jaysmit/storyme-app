import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendWelcomeEmail, isEmailConfigured } from "@/lib/email";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Support both "redirect" (from OAuth) and "next" (legacy) params, default to /books
  const next = searchParams.get("redirect") || searchParams.get("next") || "/books";
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");
  const type = searchParams.get("type"); // recovery, signup, etc.

  // Log all received params for debugging
  console.log("[AUTH CALLBACK] Received params:", {
    hasCode: !!code,
    next,
    error,
    errorDescription,
    type,
    allParams: Object.fromEntries(searchParams.entries()),
  });

  // Handle error from Supabase/OAuth provider
  if (error) {
    console.error("[AUTH CALLBACK] Error from provider:", error, errorDescription);

    // If it's a password recovery error, redirect to forgot-password
    if (type === "recovery") {
      return NextResponse.redirect(
        `${origin}/forgot-password?error=${encodeURIComponent(errorDescription || error)}`
      );
    }

    // Preserve the redirect destination when showing error
    const redirectParam = next !== "/books" ? `&redirect=${encodeURIComponent(next)}` : "";
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDescription || error)}${redirectParam}`
    );
  }

  if (code) {
    const supabase = await createClient();
    const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    if (exchangeError) {
      console.error("[AUTH CALLBACK] Exchange error:", exchangeError);

      // If it's a password recovery error, redirect to forgot-password
      if (next === "/reset-password") {
        return NextResponse.redirect(
          `${origin}/forgot-password?error=${encodeURIComponent("Reset link expired. Please request a new one.")}`
        );
      }

      // Preserve the redirect destination when showing error
      const redirectParam = next !== "/books" ? `&redirect=${encodeURIComponent(next)}` : "";
      const errorMessage = exchangeError.message || "Sign in failed. Please try again.";
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(errorMessage)}${redirectParam}`
      );
    }

    // Send welcome email for new signups (not password recovery)
    if (type === "signup" || (!type && next !== "/reset-password")) {
      const user = data?.user;
      if (user?.email && isEmailConfigured()) {
        // Get user's display name from profile if available
        const { data: profile } = await supabase
          .from("profiles")
          .select("name")
          .eq("id", user.id)
          .maybeSingle();

        // Send welcome email (don't await - fire and forget)
        sendWelcomeEmail({
          to: user.email,
          userName: profile?.name || undefined,
        }).catch((err) => {
          console.error("[AUTH CALLBACK] Failed to send welcome email:", err);
        });
      }
    }

    // Successfully verified - redirect to the appropriate page
    // Handle URLs that already have query parameters
    const separator = next.includes("?") ? "&" : "?";
    return NextResponse.redirect(`${origin}${next}${separator}verified=true`);
  }

  // No code provided - this shouldn't happen normally
  console.error("[AUTH CALLBACK] No code provided - auth flow incomplete");
  const redirectParam = next !== "/books" ? `&redirect=${encodeURIComponent(next)}` : "";
  return NextResponse.redirect(
    `${origin}/login?error=${encodeURIComponent("Sign in was cancelled or failed. Please try again.")}${redirectParam}`
  );
}
