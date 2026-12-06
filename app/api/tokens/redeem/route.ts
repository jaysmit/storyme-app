import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { addTokens } from "@/lib/tokens";
import { checkRateLimit, getClientIP, rateLimits } from "@/lib/rate-limit";

// Valid coupon codes (in production, these would be in a database)
const VALID_COUPONS: Record<string, { tokens: number; description: string; maxUses?: number }> = {
  // Development
  "JAKESFRIEND": { tokens: 100, description: "Development coupon - 100 tokens" },
  // Beta testers
  "BETA2026": { tokens: 50, description: "Beta tester coupon - 50 tokens" },
  "FAMILYFUN": { tokens: 25, description: "Family beta coupon - 25 tokens" },
  "STORYTIME": { tokens: 25, description: "Friend beta coupon - 25 tokens" },
  "BOOKWORM": { tokens: 25, description: "Beta coupon - 25 tokens" },
};

// Track coupon usage per user (in production, this would be in a database)
// For now, we'll store in a simple table

export async function POST(request: NextRequest) {
  // Rate limiting
  const clientIP = getClientIP(request);
  const rateLimit = checkRateLimit(`coupon:${clientIP}`, rateLimits.coupon);

  if (!rateLimit.success) {
    return NextResponse.json(
      { error: `Too many attempts. Please try again in ${Math.ceil(rateLimit.resetIn / 60)} minutes.` },
      { status: 429 }
    );
  }

  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { code } = body;

    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });
    }

    // Normalize code (uppercase, trim)
    const normalizedCode = code.trim().toUpperCase();

    // Check if coupon is valid
    const coupon = VALID_COUPONS[normalizedCode];
    if (!coupon) {
      return NextResponse.json({ error: "Invalid coupon code" }, { status: 400 });
    }

    // Check if user has already used this coupon
    // For now, we'll check the token_transactions table
    const { data: existingRedemption } = await supabase
      .from("token_transactions")
      .select("id")
      .eq("user_id", user.id)
      .eq("action", "coupon")
      .eq("description", normalizedCode)
      .single();

    if (existingRedemption) {
      return NextResponse.json({
        error: "You have already used this coupon code",
        alreadyUsed: true
      }, { status: 400 });
    }

    // Add tokens
    const result = await addTokens(
      supabase,
      user.id,
      coupon.tokens,
      "coupon",
      normalizedCode // Store the coupon code in description for tracking
    );

    if (!result.success) {
      return NextResponse.json({ error: "Failed to add tokens" }, { status: 500 });
    }

    // Log the transaction manually if addTokens didn't do it
    try {
      await supabase.from("token_transactions").insert({
        user_id: user.id,
        amount: coupon.tokens,
        balance_after: result.newBalance,
        action: "coupon",
        description: normalizedCode,
      });
    } catch {
      // Ignore if already logged
    }

    console.log(`[tokens/redeem] User ${user.id.substring(0, 8)}... redeemed coupon ${normalizedCode} for ${coupon.tokens} tokens. New balance: ${result.newBalance}`);

    return NextResponse.json({
      success: true,
      tokensAdded: coupon.tokens,
      newBalance: result.newBalance,
      message: `Successfully added ${coupon.tokens} tokens!`,
    });
  } catch (error) {
    console.error("[tokens/redeem] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to redeem coupon" },
      { status: 500 }
    );
  }
}
