import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My Crew",
  description: "Manage your family characters for personalized storybooks. Upload photos and create illustrated versions ready for any adventure.",
  openGraph: {
    title: "My Crew | Fable & Me",
    description: "Manage your family characters for personalized storybooks.",
  },
};

export default function CharactersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
