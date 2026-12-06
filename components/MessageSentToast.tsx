"use client";

import { useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { showSuccess } from "@/components/ui/Toast";

export default function MessageSentToast() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const message = searchParams.get("message");

  useEffect(() => {
    if (message === "sent") {
      // Show success toast
      showSuccess("Message sent!", "We'll get back to you soon.");

      // Remove query param from URL without reload
      const url = new URL(window.location.href);
      url.searchParams.delete("message");
      router.replace(url.pathname, { scroll: false });
    }
  }, [message, router]);

  return null;
}
