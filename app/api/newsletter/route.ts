import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit, getClientIP, rateLimits } from "@/lib/rate-limit";
import { sendNewsletterConfirmationEmail, isEmailConfigured } from "@/lib/email";

/**
 * POST /api/newsletter
 * Subscribe to newsletter
 */
export async function POST(request: NextRequest) {
  // Rate limiting
  const clientIP = getClientIP(request);
  const rateLimit = checkRateLimit(`newsletter:${clientIP}`, rateLimits.contact);

  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const { email } = await request.json();

    // Validate email
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "Valid email is required" },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Store in Supabase (create table if needed)
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Try to insert (upsert to handle duplicates gracefully)
    const { error } = await supabase
      .from("newsletter_subscribers")
      .upsert(
        { email: normalizedEmail, subscribed_at: new Date().toISOString() },
        { onConflict: "email" }
      );

    if (error) {
      // Table might not exist yet - log and return success anyway
      console.log("[NEWSLETTER] Database error (table may not exist):", error.message);
      console.log("[NEWSLETTER] New subscriber:", normalizedEmail);
    } else {
      console.log("[NEWSLETTER] Subscribed:", normalizedEmail);
    }

    // Send confirmation email (non-blocking)
    if (isEmailConfigured()) {
      sendNewsletterConfirmationEmail({ to: normalizedEmail }).catch((err) => {
        console.error("[NEWSLETTER] Failed to send confirmation email:", err);
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[NEWSLETTER] Error:", error);
    return NextResponse.json(
      { error: "Failed to subscribe" },
      { status: 500 }
    );
  }
}
