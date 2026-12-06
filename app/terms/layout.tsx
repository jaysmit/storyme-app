import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Fable & Me terms of service. Understand your rights and responsibilities when using our personalized storybook service.",
  openGraph: {
    title: "Terms of Service | Fable & Me",
    description: "Terms and conditions for using Fable & Me.",
  },
};

export default function TermsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
