"use client";

import dynamic from "next/dynamic";

const SupportButton = dynamic(() => import("./SupportButton"), {
  ssr: false,
});

export default function SupportButtonWrapper() {
  return <SupportButton />;
}
