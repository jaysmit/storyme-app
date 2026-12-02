/**
 * Stripe integration for token purchases
 */

import Stripe from "stripe";

// Lazy-load Stripe to avoid issues when API key not set
let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeClient) {
    const apiKey = process.env.STRIPE_SECRET_KEY;
    if (!apiKey) {
      throw new Error("STRIPE_SECRET_KEY environment variable not set");
    }
    stripeClient = new Stripe(apiKey);
  }
  return stripeClient;
}

// Token pack pricing - L4.1
export const TOKEN_PACKS = [
  {
    id: "pack_10",
    name: "Starter Pack",
    tokens: 10,
    price: 499, // cents
    priceDisplay: "$4.99",
    description: "Perfect for trying out StoryMe",
    popular: false,
  },
  {
    id: "pack_25",
    name: "Family Pack",
    tokens: 25,
    price: 999, // cents
    priceDisplay: "$9.99",
    description: "Create multiple books",
    popular: true,
  },
  {
    id: "pack_50",
    name: "Value Pack",
    tokens: 50,
    price: 1799, // cents
    priceDisplay: "$17.99",
    description: "Best value for avid creators",
    popular: false,
  },
] as const;

export type TokenPackId = typeof TOKEN_PACKS[number]["id"];

export function getTokenPack(packId: string) {
  return TOKEN_PACKS.find((p) => p.id === packId);
}

/**
 * Create a Stripe Checkout session for token purchase
 */
export async function createCheckoutSession({
  userId,
  packId,
  successUrl,
  cancelUrl,
}: {
  userId: string;
  packId: TokenPackId;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ sessionId: string; url: string }> {
  const stripe = getStripe();
  const pack = getTokenPack(packId);

  if (!pack) {
    throw new Error(`Invalid pack ID: ${packId}`);
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: `${pack.name} - ${pack.tokens} Tokens`,
            description: pack.description,
          },
          unit_amount: pack.price,
        },
        quantity: 1,
      },
    ],
    metadata: {
      userId,
      packId,
      tokens: pack.tokens.toString(),
    },
    success_url: successUrl,
    cancel_url: cancelUrl,
  });

  if (!session.url) {
    throw new Error("Failed to create checkout session URL");
  }

  return {
    sessionId: session.id,
    url: session.url,
  };
}

/**
 * Verify webhook signature
 */
export function constructWebhookEvent(
  payload: string | Buffer,
  signature: string
): Stripe.Event {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new Error("STRIPE_WEBHOOK_SECRET not configured");
  }

  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}

/**
 * Check if Stripe is configured
 */
export function isStripeConfigured(): boolean {
  return !!(
    process.env.STRIPE_SECRET_KEY &&
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  );
}
