"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { createClient } from "@/lib/supabase/client";

interface Transaction {
  id: string;
  amount: number;
  balance_after: number;
  action: string;
  description: string | null;
  created_at: string;
}

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  signup_bonus: { label: "Welcome Bonus", color: "text-green-400" },
  purchase: { label: "Token Purchase", color: "text-green-400" },
  coupon: { label: "Coupon Redeemed", color: "text-green-400" },
  refund: { label: "Refund", color: "text-green-400" },
  character_generation: { label: "Character Created", color: "text-orange-400" },
  book_preview: { label: "Book Preview", color: "text-orange-400" },
  book_page: { label: "Book Page", color: "text-orange-400" },
  custom_book: { label: "Custom Book", color: "text-orange-400" },
};

export default function TransactionsPage() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    async function fetchData() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login?redirect=/account/transactions");
        return;
      }

      // Fetch transactions
      const { data: txData } = await supabase
        .from("token_transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      setTransactions(txData || []);

      // Fetch current balance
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-AU", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getActionInfo = (action: string) => {
    return ACTION_LABELS[action] || { label: action, color: "text-text-muted" };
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
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header />

      <main className="flex-1 py-12 px-4 md:px-6">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-black text-white">Transaction History</h1>
              <p className="text-text-muted mt-1">Your token purchases and usage</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl px-4 py-3">
                <span className="text-text-muted text-sm">Current Balance</span>
                <div className="text-2xl font-bold text-accent-gold">{balance} tokens</div>
              </div>
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex gap-3 mb-8">
            <Link
              href="/tokens"
              className="px-4 py-2 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors text-sm"
            >
              Buy More Tokens
            </Link>
            <Link
              href="/account"
              className="px-4 py-2 border border-brand-purple-muted text-white font-bold rounded-full hover:bg-brand-purple-light transition-colors text-sm"
            >
              Account Settings
            </Link>
          </div>

          {/* Transactions list */}
          {transactions.length === 0 ? (
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-8 text-center">
              <p className="text-text-muted mb-4">No transactions yet</p>
              <Link
                href="/tokens"
                className="inline-block px-6 py-3 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors"
              >
                Get Your First Tokens
              </Link>
            </div>
          ) : (
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl overflow-hidden">
              <div className="divide-y divide-brand-purple-muted">
                {transactions.map((tx) => {
                  const actionInfo = getActionInfo(tx.action);
                  const isCredit = tx.amount > 0;

                  return (
                    <div
                      key={tx.id}
                      className="px-4 md:px-6 py-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`font-bold ${actionInfo.color}`}>
                            {actionInfo.label}
                          </span>
                          {tx.description && tx.description.includes("stripe:") && (
                            <span className="text-xs bg-brand-purple-muted text-text-muted px-2 py-0.5 rounded">
                              Stripe
                            </span>
                          )}
                          {tx.description && tx.description.includes("loyalty bonus") && (
                            <span className="text-xs bg-accent-gold/20 text-accent-gold px-2 py-0.5 rounded">
                              +Loyalty Bonus
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-text-muted mt-1">
                          {formatDate(tx.created_at)}
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`text-lg font-bold ${
                            isCredit ? "text-green-400" : "text-orange-400"
                          }`}
                        >
                          {isCredit ? "+" : ""}{tx.amount}
                        </div>
                        <div className="text-xs text-text-muted">
                          Balance: {tx.balance_after}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Summary stats */}
          {transactions.length > 0 && (
            <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-green-400">
                  +{transactions.filter(t => t.amount > 0).reduce((sum, t) => sum + t.amount, 0)}
                </div>
                <div className="text-xs text-text-muted mt-1">Total Earned</div>
              </div>
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-orange-400">
                  {Math.abs(transactions.filter(t => t.amount < 0).reduce((sum, t) => sum + t.amount, 0))}
                </div>
                <div className="text-xs text-text-muted mt-1">Total Used</div>
              </div>
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-white">
                  {transactions.filter(t => t.action === "purchase").length}
                </div>
                <div className="text-xs text-text-muted mt-1">Purchases</div>
              </div>
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-white">
                  {transactions.length}
                </div>
                <div className="text-xs text-text-muted mt-1">Transactions</div>
              </div>
            </div>
          )}

          {/* Back link */}
          <div className="mt-8 text-center">
            <Link href="/account" className="text-accent-gold hover:underline">
              ← Back to Account
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
