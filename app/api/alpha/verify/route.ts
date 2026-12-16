import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ALPHA_CONFIG } from "@/lib/pricing-config";

/**
 * POST /api/alpha/verify
 * Verify and apply an alpha invite code to the current user
 */
export async function POST(request: NextRequest) {
  try {
    const { code } = await request.json();

    if (!code) {
      return NextResponse.json(
        { error: "Invite code is required" },
        { status: 400 }
      );
    }

    const normalizedCode = code.toUpperCase().trim();

    const supabase = await createClient();

    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Must be logged in to verify invite code" },
        { status: 401 }
      );
    }

    // Check if user is already verified
    const { data: profile } = await supabase
      .from("profiles")
      .select("alpha_verified, alpha_invite_code")
      .eq("id", user.id)
      .single();

    if (profile?.alpha_verified) {
      return NextResponse.json({
        success: true,
        message: "Already verified for alpha access",
        alreadyVerified: true,
      });
    }

    // First check hardcoded codes (from config)
    if (ALPHA_CONFIG.inviteCodes.includes(normalizedCode)) {
      // Update profile with alpha access
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          alpha_verified: true,
          alpha_invite_code: normalizedCode,
        })
        .eq("id", user.id);

      if (updateError) {
        console.error("Failed to update profile:", updateError);
        return NextResponse.json(
          { error: "Failed to apply invite code" },
          { status: 500 }
        );
      }

      // Give alpha tester bonus tokens
      const { error: tokenError } = await supabase.rpc("add_tokens", {
        user_id: user.id,
        amount: ALPHA_CONFIG.starterTokens - 15, // They already got 5 on signup
        source: "alpha_bonus",
        description: `Alpha tester bonus (${normalizedCode})`,
      });

      if (tokenError) {
        console.error("Failed to add bonus tokens:", tokenError);
        // Don't fail the request, just log
      }

      return NextResponse.json({
        success: true,
        message: `Welcome to the alpha! You've been given ${ALPHA_CONFIG.starterTokens} tokens to explore.`,
        bonusTokens: ALPHA_CONFIG.starterTokens - 15,
      });
    }

    // Check database invite codes
    const { data: invite, error: inviteError } = await supabase
      .from("alpha_invites")
      .select("*")
      .eq("code", normalizedCode)
      .eq("is_active", true)
      .single();

    if (inviteError || !invite) {
      return NextResponse.json(
        { error: "Invalid invite code" },
        { status: 400 }
      );
    }

    // Check if invite has uses remaining
    if (invite.max_uses && invite.uses >= invite.max_uses) {
      return NextResponse.json(
        { error: "This invite code has reached its limit" },
        { status: 400 }
      );
    }

    // Check expiration
    if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
      return NextResponse.json(
        { error: "This invite code has expired" },
        { status: 400 }
      );
    }

    // Track usage
    const { error: useError } = await supabase
      .from("alpha_invite_uses")
      .insert({
        invite_id: invite.id,
        user_id: user.id,
      });

    if (useError && useError.code !== "23505") { // Ignore duplicate key
      console.error("Failed to track invite usage:", useError);
    }

    // Increment use count
    await supabase
      .from("alpha_invites")
      .update({ uses: invite.uses + 1 })
      .eq("id", invite.id);

    // Update profile
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        alpha_verified: true,
        alpha_invite_code: normalizedCode,
      })
      .eq("id", user.id);

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to apply invite code" },
        { status: 500 }
      );
    }

    // Add bonus tokens
    const bonusTokens = ALPHA_CONFIG.starterTokens - 15;
    if (bonusTokens > 0) {
      await supabase.rpc("add_tokens", {
        user_id: user.id,
        amount: bonusTokens,
        source: "alpha_bonus",
        description: `Alpha tester bonus (${normalizedCode})`,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Welcome to the alpha! You've been given ${ALPHA_CONFIG.starterTokens} tokens to explore.`,
      bonusTokens,
    });
  } catch (error) {
    console.error("Alpha verify error:", error);
    return NextResponse.json(
      { error: "Failed to verify invite code" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/alpha/verify
 * Check if current user has alpha access
 */
export async function GET() {
  try {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ hasAccess: false, reason: "not_logged_in" });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("alpha_verified, alpha_invite_code, is_admin")
      .eq("id", user.id)
      .single();

    // Admins always have access
    if (profile?.is_admin) {
      return NextResponse.json({ hasAccess: true, isAdmin: true });
    }

    return NextResponse.json({
      hasAccess: profile?.alpha_verified || false,
      inviteCode: profile?.alpha_invite_code,
    });
  } catch (error) {
    console.error("Alpha check error:", error);
    return NextResponse.json({ hasAccess: false, error: "Failed to check" });
  }
}
