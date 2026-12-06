import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/server";

const REFERRAL_REWARD_TOKENS = 5; // Tokens given to referrer when friend signs up
const REFERRED_BONUS_TOKENS = 2; // Extra tokens given to new user who was referred

/**
 * GET /api/referral
 * Get current user's referral info
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Get user's referral info
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("referral_code, referral_count, referral_tokens_earned")
      .eq("id", user.id)
      .single();

    if (error) {
      console.error("[REFERRAL] Error fetching profile:", error);
      return NextResponse.json({ error: "Failed to get referral info" }, { status: 500 });
    }

    // Generate share URL
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";
    const shareUrl = `${appUrl}/register?ref=${profile.referral_code}`;

    return NextResponse.json({
      referralCode: profile.referral_code,
      referralCount: profile.referral_count || 0,
      tokensEarned: profile.referral_tokens_earned || 0,
      shareUrl,
      rewardPerReferral: REFERRAL_REWARD_TOKENS,
    });
  } catch (error) {
    console.error("[REFERRAL] Error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

/**
 * POST /api/referral/apply
 * Apply a referral code to current user (called after signup)
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { referralCode } = await request.json();

    if (!referralCode || typeof referralCode !== "string") {
      return NextResponse.json({ error: "Referral code required" }, { status: 400 });
    }

    const serviceClient = createServiceClient();

    // Check if user already has a referrer
    const { data: currentProfile } = await serviceClient
      .from("profiles")
      .select("referred_by")
      .eq("id", user.id)
      .single();

    if (currentProfile?.referred_by) {
      return NextResponse.json({ error: "Already referred" }, { status: 400 });
    }

    // Find referrer by code
    const { data: referrer, error: referrerError } = await serviceClient
      .from("profiles")
      .select("id, referral_count, referral_tokens_earned")
      .eq("referral_code", referralCode.toUpperCase())
      .single();

    if (referrerError || !referrer) {
      return NextResponse.json({ error: "Invalid referral code" }, { status: 400 });
    }

    // Can't refer yourself
    if (referrer.id === user.id) {
      return NextResponse.json({ error: "Cannot refer yourself" }, { status: 400 });
    }

    // Update referred user
    await serviceClient
      .from("profiles")
      .update({ referred_by: referrer.id })
      .eq("id", user.id);

    // Update referrer stats
    await serviceClient
      .from("profiles")
      .update({
        referral_count: (referrer.referral_count || 0) + 1,
        referral_tokens_earned: (referrer.referral_tokens_earned || 0) + REFERRAL_REWARD_TOKENS,
      })
      .eq("id", referrer.id);

    // Award tokens to referrer
    await serviceClient.from("token_transactions").insert({
      user_id: referrer.id,
      amount: REFERRAL_REWARD_TOKENS,
      action: "referral",
      description: "Referral bonus - friend signed up",
    });

    // Update referrer's token balance
    await serviceClient.rpc("add_tokens", {
      user_id_param: referrer.id,
      amount_param: REFERRAL_REWARD_TOKENS,
    });

    // Award bonus tokens to referred user
    await serviceClient.from("token_transactions").insert({
      user_id: user.id,
      amount: REFERRED_BONUS_TOKENS,
      action: "referral_bonus",
      description: "Welcome bonus - signed up with referral",
    });

    await serviceClient.rpc("add_tokens", {
      user_id_param: user.id,
      amount_param: REFERRED_BONUS_TOKENS,
    });

    // Log referral event
    await serviceClient.from("referral_events").insert({
      referrer_id: referrer.id,
      referred_id: user.id,
      tokens_awarded: REFERRAL_REWARD_TOKENS,
    });

    console.log(`[REFERRAL] ${user.id} referred by ${referrer.id}, awarded ${REFERRAL_REWARD_TOKENS} tokens`);

    return NextResponse.json({
      success: true,
      bonusTokens: REFERRED_BONUS_TOKENS,
      message: `You received ${REFERRED_BONUS_TOKENS} bonus tokens!`,
    });
  } catch (error) {
    console.error("[REFERRAL] Error applying code:", error);
    return NextResponse.json({ error: "Failed to apply referral" }, { status: 500 });
  }
}
