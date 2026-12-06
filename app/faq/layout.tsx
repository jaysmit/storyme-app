import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions about Fable & Me. Learn about tokens, creating books, privacy, printed books, and more.",
  openGraph: {
    title: "FAQ | Fable & Me",
    description: "Frequently asked questions about creating personalized storybooks.",
  },
};

export default function FAQLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
