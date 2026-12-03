import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { constructWebhookEvent, LOYALTY_THRESHOLD, LOYALTY_BONUS_PERCENT, TOKEN_PACKS } from "@/lib/stripe";
import { sendPurchaseConfirmationEmail, isEmailConfigured } from "@/lib/email";
import type Stripe from "stripe";

/**
 * POST /api/stripe/webhook
 * Handle Stripe webhook events (payment success, etc.)
 */
export async function POST(request: NextRequest) {
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature");

  if (!signature) {
    console.error("[WEBHOOK] Missing stripe-signature header");
    return NextResponse.json(
      { error: "Missing signature" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = constructWebhookEvent(body, signature);
  } catch (err) {
    console.error("[WEBHOOK] Signature verification failed:", err);
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  // Use service role client for webhook (no user session)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutComplete(supabase, session);
        break;
      }

      case "payment_intent.succeeded": {
        // Log for debugging, main logic is in checkout.session.completed
        console.log("[WEBHOOK] Payment intent succeeded:", event.data.object.id);
        break;
      }

      default:
        console.log(`[WEBHOOK] Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("[WEBHOOK] Error processing event:", error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}

/**
 * Handle successful checkout - credit tokens to user with loyalty bonus
 */
async function handleCheckoutComplete(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  session: Stripe.Checkout.Session
) {
  const { userId, packId, tokens } = session.metadata || {};

  if (!userId || !packId || !tokens) {
    console.error("[WEBHOOK] Missing metadata in checkout session:", session.id);
    return;
  }

  const tokenCount = parseInt(tokens, 10);

  console.log(`[WEBHOOK] Processing purchase: user=${userId}, pack=${packId}, tokens=${tokenCount}`);

  // Check for duplicate processing (idempotency)
  const { data: existingTx } = await supabase
    .from("token_transactions")
    .select("id")
    .eq("description", `stripe:${session.id}`)
    .single();

  if (existingTx) {
    console.log(`[WEBHOOK] Already processed session ${session.id}, skipping`);
    return;
  }

  // Get current purchase count for loyalty bonus calculation
  const { data: profile } = await supabase
    .from("profiles")
    .select("purchase_count")
    .eq("id", userId)
    .single();

  const currentPurchaseCount = profile?.purchase_count ?? 0;
  const newPurchaseCount = currentPurchaseCount + 1;

  // Check if user qualifies for loyalty bonus (after this purchase)
  const qualifiesForBonus = newPurchaseCount >= LOYALTY_THRESHOLD;
  const bonusTokens = qualifiesForBonus ? Math.floor(tokenCount * LOYALTY_BONUS_PERCENT / 100) : 0;
  const totalTokens = tokenCount + bonusTokens;

  console.log(`[WEBHOOK] Purchase count: ${currentPurchaseCount} -> ${newPurchaseCount}, ` +
    `Loyalty bonus: ${qualifiesForBonus ? `${bonusTokens} tokens (${LOYALTY_BONUS_PERCENT}%)` : "not yet eligible"}`);

  // Credit tokens using the add_tokens function
  const { data: result, error } = await supabase.rpc("add_tokens", {
    p_user_id: userId,
    p_amount: totalTokens,
    p_action: "purchase",
    p_description: `stripe:${session.id}${bonusTokens > 0 ? ` (+${bonusTokens} loyalty bonus)` : ""}`,
  });

  if (error) {
    console.error("[WEBHOOK] Failed to credit tokens:", error);
    throw error;
  }

  // Increment purchase count
  const { error: updateError } = await supabase
    .from("profiles")
    .update({ purchase_count: newPurchaseCount })
    .eq("id", userId);

  if (updateError) {
    console.error("[WEBHOOK] Failed to update purchase count:", updateError);
    // Don't throw - tokens were already credited, this is non-critical
  }

  const newBalance = Array.isArray(result) ? result[0]?.new_balance : result?.new_balance;
  console.log(
    `[WEBHOOK] Successfully credited ${totalTokens} tokens to user ${userId} ` +
    `(${tokenCount} base${bonusTokens > 0 ? ` + ${bonusTokens} loyalty bonus` : ""}). ` +
    `New balance: ${newBalance}`
  );

  // Send purchase confirmation email
  if (isEmailConfigured()) {
    try {
      // Get user email from auth.users table
      const { data: userData } = await supabase.auth.admin.getUserById(userId);
      const userEmail = userData?.user?.email;

      if (userEmail) {
        // Get user's display name
        const { data: userProfile } = await supabase
          .from("profiles")
          .select("name")
          .eq("id", userId)
          .maybeSingle();

        // Find the pack details
        const pack = TOKEN_PACKS.find(p => p.id === packId);
        const packName = pack?.name || "Token Pack";
        const amountPaid = pack?.priceDisplay || `$${(session.amount_total || 0) / 100} AUD`;

        await sendPurchaseConfirmationEmail({
          to: userEmail,
          userName: userProfile?.name || undefined,
          packName,
          tokensAdded: tokenCount,
          bonusTokens: bonusTokens > 0 ? bonusTokens : undefined,
          amountPaid: `${amountPaid} AUD`,
          newBalance: newBalance || totalTokens,
        });
      }
    } catch (emailError) {
      // Don't fail the webhook if email fails
      console.error("[WEBHOOK] Failed to send purchase confirmation email:", emailError);
    }
  }
}
