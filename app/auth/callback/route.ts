import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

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
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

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

    // Successfully verified - redirect to the appropriate page
    return NextResponse.redirect(`${origin}${next}?verified=true`);
  }

  // No code provided
  return NextResponse.redirect(`${origin}/login`);
}
