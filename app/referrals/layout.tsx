import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Invite Friends",
  description: "Invite friends to Fable & Me and earn free tokens! Share your unique referral link and get 5 tokens for every friend who signs up.",
  openGraph: {
    title: "Invite Friends & Earn Tokens | Fable & Me",
    description: "Share the magic of personalized storybooks. Get 5 free tokens for every friend who joins.",
  },
};

export default function ReferralsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
