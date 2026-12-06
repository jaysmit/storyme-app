import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create a Book",
  description: "Create a personalized picture book starring your family. Choose from magical stories or write your own custom adventure.",
  openGraph: {
    title: "Create a Book | Fable & Me",
    description: "Create a personalized picture book starring your family.",
  },
};

export default function CreateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
