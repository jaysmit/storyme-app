import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Get Tokens",
  description: "Purchase tokens to create personalized storybooks. Beta pricing with up to 35% off. Tokens never expire.",
  openGraph: {
    title: "Get Tokens | Fable & Me",
    description: "Purchase tokens to create personalized storybooks. Beta pricing available.",
  },
};

export default function TokensLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
