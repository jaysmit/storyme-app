import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Books",
  description: "View and manage your personalized storybooks. Continue creating, edit completed books, or order printed copies.",
  openGraph: {
    title: "My Books | Fable & Me",
    description: "View and manage your personalized storybooks.",
  },
};

export default function BooksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
