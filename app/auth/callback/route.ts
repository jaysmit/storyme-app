import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendWelcomeEmail, isEmailConfigured } from "@/lib/email";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/create";
  const error = searchParams.get("error");
  const errorDescription = searchParams.get("error_description");
  const type = searchParams.get("type"); // recovery, signup, etc.

  // Handle error from Supabase
  if (error) {
    console.error("[AUTH CALLBACK] Error:", error, errorDescription);

    // If it's a password recovery error, redirect to forgot-password
    if (type === "recovery") {
      return NextResponse.redirect(
        `${origin}/forgot-password?error=${encodeURIComponent(errorDescription || error)}`
      );
    }

    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDescription || error)}`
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

      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent("Failed to verify email. Please try again.")}`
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
    return NextResponse.redirect(`${origin}${next}?verified=true`);
  }

  // No code provided
  return NextResponse.redirect(`${origin}/login`);
}
