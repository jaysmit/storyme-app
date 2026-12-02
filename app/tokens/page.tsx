"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { createClient } from "@/lib/supabase/client";
import { showSuccess, showError } from "@/components/ui/Toast";

// Token packs (must match lib/stripe.ts)
const TOKEN_PACKS = [
  {
    id: "pack_10",
    name: "Starter Pack",
    tokens: 10,
    price: 499,
    priceDisplay: "$4.99",
    description: "Perfect for trying out StoryMe",
    popular: false,
  },
  {
    id: "pack_25",
    name: "Family Pack",
    tokens: 25,
    price: 999,
    priceDisplay: "$9.99",
    description: "Create multiple books",
    popular: true,
  },
  {
    id: "pack_50",
    name: "Value Pack",
    tokens: 50,
    price: 1799,
    priceDisplay: "$17.99",
    description: "Best value for avid creators",
    popular: false,
  },
];

function TokensContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: string } | null>(null);

  // Coupon redemption state
  const [couponCode, setCouponCode] = useState("");
  const [isRedeemingCoupon, setIsRedeemingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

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
        .select("tokens")
        .eq("id", user.id)
        .single();

      setBalance(profile?.tokens ?? 0);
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
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId }),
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

          {/* Token packs */}
          <div className="grid md:grid-cols-3 gap-6">
            {TOKEN_PACKS.map((pack) => (
              <div
                key={pack.id}
                className={`relative bg-brand-purple-dark rounded-2xl p-6 border transition-all ${
                  pack.popular
                    ? "border-brand-gold ring-2 ring-brand-gold/20"
                    : "border-brand-purple-muted hover:border-brand-gold/50"
                }`}
              >
                {pack.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-gold text-brand-dark text-xs font-bold px-3 py-1 rounded-full">
                    MOST POPULAR
                  </div>
                )}

                <div className="text-center">
                  <h3 className="text-xl font-bold text-white mb-2">{pack.name}</h3>
                  <div className="text-4xl font-bold text-brand-gold mb-1">
                    {pack.tokens}
                  </div>
                  <div className="text-text-muted mb-4">tokens</div>

                  <div className="text-2xl font-bold text-white mb-2">
                    {pack.priceDisplay}
                  </div>
                  <div className="text-sm text-text-muted mb-6">
                    {pack.description}
                  </div>

                  <button
                    onClick={() => handlePurchase(pack.id)}
                    disabled={!!purchasing}
                    className={`w-full py-3 rounded-lg font-bold transition-colors ${
                      pack.popular
                        ? "bg-brand-gold text-brand-dark hover:bg-brand-gold/90"
                        : "bg-brand-purple-muted text-white hover:bg-brand-purple-muted/80"
                    } ${purchasing ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    {purchasing === pack.id ? "Processing..." : "Buy Now"}
                  </button>
                </div>
              </div>
            ))}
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
                <span>A typical 10-page book uses ~11 tokens (cover + 10 pages)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-gold">•</span>
                <span>Character illustrations are reusable across multiple books</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-brand-gold">•</span>
                <span>Tokens never expire</span>
              </li>
            </ul>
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
