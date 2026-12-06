import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Content Guidelines",
  description: "Photo requirements, story content guidelines, and consent requirements for creating personalized storybooks on Fable & Me.",
  openGraph: {
    title: "Content Guidelines | Fable & Me",
    description: "Guidelines for creating appropriate content on Fable & Me.",
  },
};

export default function GuidelinesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
