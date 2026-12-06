import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Account Settings",
  description: "Manage your Fable & Me account. Update your profile, change password, view transactions, and manage your data.",
  openGraph: {
    title: "Account Settings | Fable & Me",
    description: "Manage your Fable & Me account settings.",
  },
};

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
