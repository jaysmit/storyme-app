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

// Token pack pricing - AUD with Beta discount (35% off regular price)
// Regular prices: Starter $14.99, Family $24.99, Value $39.99
export const TOKEN_PACKS = [
  {
    id: "pack_60",
    name: "Starter",
    tokens: 60,
    price: 999, // cents AUD (beta price)
    regularPrice: 1499, // cents AUD (regular price)
    priceDisplay: "$9.99",
    regularPriceDisplay: "$14.99",
    description: "~2 full books (20 pages each)",
    popular: false,
    isBeta: true,
    discount: 35,
  },
  {
    id: "pack_120",
    name: "Family",
    tokens: 120,
    price: 1699, // cents AUD (beta price)
    regularPrice: 2499, // cents AUD (regular price)
    priceDisplay: "$16.99",
    regularPriceDisplay: "$24.99",
    description: "~4 full books - great for families",
    popular: true,
    isBeta: true,
    discount: 32,
  },
  {
    id: "pack_220",
    name: "Value",
    tokens: 220,
    price: 2699, // cents AUD (beta price)
    regularPrice: 3999, // cents AUD (regular price)
    priceDisplay: "$26.99",
    regularPriceDisplay: "$39.99",
    description: "~7 full books - best value",
    popular: false,
    isBeta: true,
    discount: 33,
  },
] as const;

// Loyalty program: 15% bonus tokens after 3 purchases
export const LOYALTY_THRESHOLD = 3;
export const LOYALTY_BONUS_PERCENT = 15;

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
  customerEmail,
  successUrl,
  cancelUrl,
}: {
  userId: string;
  packId: TokenPackId;
  customerEmail?: string;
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
    customer_email: customerEmail, // Pre-fill email field
    line_items: [
      {
        price_data: {
          currency: "aud", // Australian Dollars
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
