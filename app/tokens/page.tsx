"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { createClient } from "@/lib/supabase/client";
import { showSuccess, showError } from "@/components/ui/Toast";

// Token packs (must match lib/stripe.ts) - AUD with Beta pricing
const TOKEN_PACKS = [
  {
    id: "pack_60",
    name: "Starter",
    tokens: 60,
    price: 999,
    regularPrice: 1499,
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
    price: 1699,
    regularPrice: 2499,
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
    price: 2699,
    regularPrice: 3999,
    priceDisplay: "$26.99",
    regularPriceDisplay: "$39.99",
    description: "~7 full books - best value",
    popular: false,
    isBeta: true,
    discount: 33,
  },
];

// Loyalty program constants
const LOYALTY_THRESHOLD = 3;
const LOYALTY_BONUS_PERCENT = 15;

function TokensContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [purchaseCount, setPurchaseCount] = useState(0);

  // Coupon redemption state
  const [couponCode, setCouponCode] = useState("");
  const [isRedeemingCoupon, setIsRedeemingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  // Check if user has loyalty bonus
  const hasLoyaltyBonus = purchaseCount >= LOYALTY_THRESHOLD;
  const purchasesUntilLoyalty = Math.max(0, LOYALTY_THRESHOLD - purchaseCount);

  // Check for success/cancel URL params
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      showSuccess("Purchase Complete!", "Your tokens have been added to your account.");
      // Clean URL
      router.replace("/tokens");
    } else if (searchParams.get("canceled") === "true") {
      showError("Purchase Canceled", "Your purchase was canceled.");
      router.replace("/tokens");
    }
  }, [searchParams, router]);

  // Fetch user and balance
  useEffect(() => {
    async function fetchData() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login?redirect=/tokens");
        return;
      }

      setUser(user);

      const { data: profile } = await supabase
        .from("profiles")
        .select("tokens, purchase_count")
        .eq("id", user.id)
        .single();

      setBalance(profile?.tokens ?? 0);
      setPurchaseCount(profile?.purchase_count ?? 0);
      setLoading(false);
    }

    fetchData();
  }, [router]);

  const handlePurchase = async (packId: string) => {
    if (!user) {
      router.push("/login?redirect=/tokens");
      return;
    }

    setPurchasing(packId);

    try {
      // Get return URL from search params (if user was redirected from another page)
      const returnUrl = searchParams.get("return") || "/tokens";

      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId, returnUrl }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || "Failed to start checkout");
      }

      const { url } = await res.json();

      // Redirect to Stripe Checkout
      window.location.href = url;
    } catch (error) {
      console.error("Checkout error:", error);
      showError("Purchase Failed", error instanceof Error ? error.message : "Please try again.");
      setPurchasing(null);
    }
  };

  const handleRedeemCoupon = async () => {
    if (!couponCode.trim()) return;

    setIsRedeemingCoupon(true);
    setCouponError(null);
    setCouponSuccess(null);

    try {
      const response = await fetch("/api/tokens/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setCouponError(data.error || "Invalid coupon code");
        return;
      }

      setCouponSuccess(`Added ${data.tokensAdded} tokens!`);
      setBalance(data.newBalance);
      setCouponCode("");
      showSuccess("Coupon Redeemed!", `${data.tokensAdded} tokens added to your account.`);
    } catch {
      setCouponError("Failed to redeem coupon");
    } finally {
      setIsRedeemingCoupon(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark">
        <Header />
        <main className="container mx-auto px-4 py-12">
          <div className="animate-pulse text-center text-text-muted">Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark">
      <Header />
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Get More Tokens
            </h1>
            <p className="text-text-muted text-lg">
              Tokens are used to generate character illustrations and book pages.
            </p>

            {/* Current balance */}
            <div className="mt-6 inline-flex items-center gap-2 bg-brand-purple-dark/50 px-6 py-3 rounded-full">
              <span className="text-text-muted">Current balance:</span>
              <span className="text-2xl font-bold text-brand-gold">{balance}</span>
              <span className="text-text-muted">tokens</span>
            </div>
          </div>

          {/* Beta Banner */}
          <div className="bg-gradient-to-r from-accent-pink/20 to-accent-gold/20 border border-accent-gold/30 rounded-2xl p-4 mb-8 text-center">
            <span className="text-accent-gold font-bold">🎉 BETA PRICING</span>
            <span className="text-white ml-2">Up to 35% off while we&apos;re in beta!</span>
          </div>

          {/* Loyalty Progress */}
          {!hasLoyaltyBonus && (
            <div className="bg-brand-purple-dark/50 border border-brand-purple-muted rounded-2xl p-4 mb-8">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-white font-bold">Loyalty Bonus</span>
                  <p className="text-text-muted text-sm">
                    {purchasesUntilLoyalty} more purchase{purchasesUntilLoyalty !== 1 ? "s" : ""} to unlock {LOYALTY_BONUS_PERCENT}% bonus tokens!
                  </p>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        i <= purchaseCount
                          ? "bg-accent-gold text-brand-dark"
                          : "bg-brand-purple-muted text-text-muted"
                      }`}
                    >
                      {i <= purchaseCount ? "✓" : i}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {hasLoyaltyBonus && (
            <div className="bg-gradient-to-r from-accent-gold/20 to-green-500/20 border border-accent-gold rounded-2xl p-4 mb-8 text-center">
              <span className="text-accent-gold font-bold">🎁 LOYALTY BONUS ACTIVE</span>
              <span className="text-white ml-2">You get {LOYALTY_BONUS_PERCENT}% extra tokens on all purchases!</span>
            </div>
          )}

          {/* Token packs */}
          <div className="grid md:grid-cols-3 gap-6">
            {TOKEN_PACKS.map((pack) => {
              const bonusTokens = hasLoyaltyBonus ? Math.floor(pack.tokens * LOYALTY_BONUS_PERCENT / 100) : 0;
              const totalTokens = pack.tokens + bonusTokens;

              return (
                <div
                  key={pack.id}
                  className={`relative bg-brand-purple-dark rounded-2xl p-6 pt-8 border transition-all ${
                    pack.popular
                      ? "border-brand-gold ring-2 ring-brand-gold/20"
                      : "border-brand-purple-muted hover:border-brand-gold/50"
                  }`}
                >
                  {/* Badges - positioned above card */}
                  {pack.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent-gold text-brand-purple text-xs font-bold px-3 py-1 rounded-full z-20 whitespace-nowrap shadow-lg">
                      MOST POPULAR
                    </div>
                  )}
                  {pack.isBeta && !pack.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent-pink text-white text-xs font-bold px-2 py-1 rounded-full z-20 whitespace-nowrap shadow-lg">
                      {pack.discount}% OFF
                    </div>
                  )}

                  <div className="text-center">
                    <h3 className="text-xl font-bold text-white mb-2">{pack.name}</h3>
                    <div className="text-4xl font-bold text-brand-gold mb-1">
                      {totalTokens}
                      {bonusTokens > 0 && (
                        <span className="text-lg text-green-400 ml-1">+{bonusTokens}</span>
                      )}
                    </div>
                    <div className="text-text-muted mb-4">tokens</div>

                    {/* Price with strikethrough */}
                    <div className="mb-2">
                      {pack.isBeta && (
                        <span className="text-text-muted line-through text-lg mr-2">
                          {pack.regularPriceDisplay}
                        </span>
                      )}
                      <span className="text-2xl font-bold text-white">
                        {pack.priceDisplay}
                      </span>
                      <span className="text-text-muted text-sm ml-1">AUD</span>
                    </div>
                    <div className="text-sm text-text-muted mb-6">
                      {pack.description}
                    </div>

                    <button
                      onClick={() => handlePurchase(pack.id)}
                      disabled={!!purchasing}
                      className={`w-full py-3 rounded-lg font-bold transition-colors ${
                        pack.popular
                          ? "bg-accent-gold text-brand-purple hover:bg-accent-gold/90"
                          : "bg-brand-purple-muted text-white hover:bg-brand-purple-muted/80"
                      } ${purchasing ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      {purchasing === pack.id ? "Processing..." : "Buy Now"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Coupon redemption */}
          <div className="mt-12 bg-brand-purple-dark rounded-2xl p-6 border border-brand-purple-muted">
            <h3 className="text-lg font-bold text-white mb-4">Have a coupon code?</h3>
            <div className="flex gap-3">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => {
                  setCouponCode(e.target.value.toUpperCase());
                  setCouponError(null);
                  setCouponSuccess(null);
                }}
                placeholder="Enter code"
                className="flex-1 px-4 py-3 rounded-lg bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand-gold"
                disabled={isRedeemingCoupon}
              />
              <button
                onClick={handleRedeemCoupon}
                disabled={isRedeemingCoupon || !couponCode.trim()}
                className="px-6 py-3 bg-brand-gold text-brand-dark font-bold rounded-lg hover:bg-brand-gold/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRedeemingCoupon ? "..." : "Redeem"}
              </button>
            </div>
            {couponError && (
              <p className="mt-2 text-red-400 text-sm">{couponError}</p>
            )}
            {couponSuccess && (
              <p className="mt-2 text-green-400 text-sm">{couponSuccess}</p>
            )}
          </div>

          {/* Token usage guide */}
          <div className="mt-8 bg-brand-purple-dark/50 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">How tokens work</h3>
            <ul className="space-y-2 text-text-muted">
              <li className="flex items-start gap-2">
                <span className="text-brand-gold">•</span>
                <span>1 token = 1 character illustration or 1 book page</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-gold">•</span>
                <span>A 20-page book with 5 characters uses ~26 tokens</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-gold">•</span>
                <span>A 10-page book with 3 characters uses ~14 tokens</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-gold">•</span>
                <span>Character illustrations are reusable across multiple books</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-gold">•</span>
                <span>Tokens never expire</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-gold">•</span>
                <span>All prices are in Australian Dollars (AUD)</span>
              </li>
            </ul>
          </div>

          {/* AI Disclaimer */}
          <div className="mt-6 bg-brand-dark/30 border border-brand-purple-muted/50 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-accent-gold shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4M12 8h.01" />
              </svg>
              <p className="text-sm text-text-muted">
                <strong className="text-white">AI-Generated Content:</strong> Fable & Me uses AI to create
                artistic character illustrations and book pages. Results are artistic interpretations
                and character likeness may vary.{" "}
                <Link href="/guidelines" className="text-accent-gold hover:underline">
                  Content Guidelines
                </Link>
              </p>
            </div>
          </div>

          {/* Back link */}
          <div className="mt-8 text-center">
            <Link href="/books" className="text-brand-gold hover:underline">
              ← Back to My Books
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function TokensPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-brand-dark">
        <Header />
        <main className="container mx-auto px-4 py-12">
          <div className="animate-pulse text-center text-text-muted">Loading...</div>
        </main>
        <Footer />
      </div>
    }>
      <TokensContent />
    </Suspense>
  );
}
