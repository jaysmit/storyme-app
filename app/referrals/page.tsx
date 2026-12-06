"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { showSuccess } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";

interface ReferralInfo {
  referralCode: string;
  referralCount: number;
  tokensEarned: number;
  shareUrl: string;
  rewardPerReferral: number;
}

export default function ReferralsPage() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [referralInfo, setReferralInfo] = useState<ReferralInfo | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function checkAuth() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login?redirect=/referrals");
        return;
      }
      fetchReferralInfo();
    }
    checkAuth();
  }, [supabase.auth, router]);

  async function fetchReferralInfo() {
    try {
      const res = await fetch("/api/referral");
      if (res.ok) {
        const data = await res.json();
        setReferralInfo(data);
      }
    } catch (error) {
      console.error("Failed to fetch referral info:", error);
    } finally {
      setLoading(false);
    }
  }

  const copyLink = async () => {
    if (!referralInfo) return;
    try {
      await navigator.clipboard.writeText(referralInfo.shareUrl);
      setCopied(true);
      showSuccess("Copied!", "Share link copied to clipboard");
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback for older browsers
      const input = document.createElement("input");
      input.value = referralInfo.shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const shareToSocial = (platform: string) => {
    if (!referralInfo) return;

    const text = "Create magical personalized storybooks starring your family! Use my link to get bonus tokens:";
    const url = referralInfo.shareUrl;

    const urls: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(text + " " + url)}`,
      email: `mailto:?subject=${encodeURIComponent("Create magical storybooks for your family!")}&body=${encodeURIComponent(text + "\n\n" + url)}`,
    };

    window.open(urls[platform], "_blank", "width=600,height=400");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-12 px-6">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="text-6xl mb-4">🎁</div>
            <h1 className="text-4xl font-black text-white mb-3">
              Invite Friends, Earn Tokens
            </h1>
            <p className="text-lg text-text-muted">
              Share the magic! You get <span className="text-accent-gold font-bold">{referralInfo?.rewardPerReferral || 5} free tokens</span> for every friend who signs up.
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 text-center">
              <div className="text-4xl font-black text-accent-gold mb-1">
                {referralInfo?.referralCount || 0}
              </div>
              <div className="text-text-muted text-sm">Friends Invited</div>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 text-center">
              <div className="text-4xl font-black text-accent-teal mb-1">
                {referralInfo?.tokensEarned || 0}
              </div>
              <div className="text-text-muted text-sm">Tokens Earned</div>
            </div>
          </div>

          {/* Share Link */}
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 mb-8">
            <label className="block text-sm font-medium text-text-muted mb-3">
              Your unique referral link
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={referralInfo?.shareUrl || ""}
                readOnly
                className="flex-1 px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white text-sm"
              />
              <button
                onClick={copyLink}
                className={`px-6 py-3 rounded-xl font-bold transition-colors ${
                  copied
                    ? "bg-green-500 text-white"
                    : "bg-accent-gold text-brand-dark hover:bg-accent-gold-light"
                }`}
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          {/* Social Share */}
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 mb-8">
            <label className="block text-sm font-medium text-text-muted mb-4">
              Share on social media
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => shareToSocial("facebook")}
                className="flex items-center gap-2 px-5 py-3 bg-[#1877F2] text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                Facebook
              </button>
              <button
                onClick={() => shareToSocial("twitter")}
                className="flex items-center gap-2 px-5 py-3 bg-[#1DA1F2] text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                </svg>
                Twitter
              </button>
              <button
                onClick={() => shareToSocial("whatsapp")}
                className="flex items-center gap-2 px-5 py-3 bg-[#25D366] text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                WhatsApp
              </button>
              <button
                onClick={() => shareToSocial("email")}
                className="flex items-center gap-2 px-5 py-3 bg-brand-purple text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                Email
              </button>
            </div>
          </div>

          {/* How it works */}
          <div className="bg-gradient-to-br from-accent-gold/10 to-accent-teal/10 border border-accent-gold/20 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">How it works</h3>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-accent-gold text-brand-dark font-bold flex items-center justify-center shrink-0">
                  1
                </div>
                <div>
                  <p className="text-white font-medium">Share your unique link</p>
                  <p className="text-text-muted text-sm">Send it to friends & family who would love personalized storybooks</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-accent-gold text-brand-dark font-bold flex items-center justify-center shrink-0">
                  2
                </div>
                <div>
                  <p className="text-white font-medium">They sign up</p>
                  <p className="text-text-muted text-sm">Your friend creates an account using your link</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-accent-gold text-brand-dark font-bold flex items-center justify-center shrink-0">
                  3
                </div>
                <div>
                  <p className="text-white font-medium">You both get tokens!</p>
                  <p className="text-text-muted text-sm">You get {referralInfo?.rewardPerReferral || 5} tokens, they get 2 bonus tokens</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
