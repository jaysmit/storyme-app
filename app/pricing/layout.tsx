import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Fable & Me pricing for digital and printed books. Digital tokens start at $9.99 AUD. Printed hardcover and softcover options coming soon.",
  openGraph: {
    title: "Pricing | Fable & Me",
    description: "Digital tokens and printed book pricing for personalized storybooks.",
  },
};

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
