import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Fable & Me privacy policy. Learn how we protect your data, handle photos, and comply with Australian privacy laws.",
  openGraph: {
    title: "Privacy Policy | Fable & Me",
    description: "How Fable & Me protects your privacy and data.",
  },
};

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
