import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with Fable & Me. Send us feedback, report bugs, or ask questions about personalized storybooks.",
  openGraph: {
    title: "Contact Us | Fable & Me",
    description: "Get in touch with the Fable & Me team.",
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
