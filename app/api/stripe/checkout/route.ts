import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createCheckoutSession, getTokenPack, isStripeConfigured } from "@/lib/stripe";

/**
 * POST /api/stripe/checkout
 * Create a Stripe Checkout session for token purchase
 */
export async function POST(request: NextRequest) {
  if (!isStripeConfigured()) {
    return NextResponse.json(
      { error: "Payments not configured" },
      { status: 503 }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { packId } = body;

    if (!packId) {
      return NextResponse.json(
        { error: "Missing packId" },
        { status: 400 }
      );
    }

    const pack = getTokenPack(packId);
    if (!pack) {
      return NextResponse.json(
        { error: "Invalid pack ID" },
        { status: 400 }
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://storyme-app-roan.vercel.app";

    // Get return URL from request body (for preserving user's location)
    const returnUrl = body.returnUrl || "/tokens";

    const { sessionId, url } = await createCheckoutSession({
      userId: user.id,
      packId,
      customerEmail: user.email || undefined, // Pre-fill email from logged-in user
      successUrl: `${baseUrl}${returnUrl}${returnUrl.includes("?") ? "&" : "?"}success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${baseUrl}${returnUrl}${returnUrl.includes("?") ? "&" : "?"}canceled=true`,
    });

    return NextResponse.json({ sessionId, url });
  } catch (error) {
    console.error("[STRIPE] Checkout error:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
