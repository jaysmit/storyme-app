import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Browse Stories",
  description: "Explore our collection of magical story templates. Fantasy adventures, sports tales, space odysseys and more - all ready to star your family.",
  openGraph: {
    title: "Browse Stories | Fable & Me",
    description: "Explore our collection of magical story templates ready to star your family.",
  },
};

export default function StoriesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
