"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";

export default function SupportButton() {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Don't show on admin pages
  if (pathname?.startsWith("/admin")) return null;

  const handleReportBug = () => {
    // Gather device/browser info
    const deviceInfo = `
---
Device Info (auto-generated):
- URL: ${window.location.href}
- Browser: ${navigator.userAgent}
- Screen: ${window.innerWidth}x${window.innerHeight}
- Time: ${new Date().toISOString()}
---

Please describe the bug:
`;
    // Navigate to contact with pre-filled message
    const params = new URLSearchParams({
      subject: "bug",
      message: deviceInfo,
    });
    router.push(`/contact?${params.toString()}`);
    setIsOpen(false);
  };

  const handleGetHelp = () => {
    router.push("/faq");
    setIsOpen(false);
  };

  const handleContact = () => {
    router.push("/contact");
    setIsOpen(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Expanded menu */}
      {isOpen && (
        <div className="absolute bottom-16 right-0 bg-brand-purple border border-brand-purple-muted rounded-2xl shadow-2xl overflow-hidden min-w-[200px] mb-2">
          <button
            onClick={handleReportBug}
            className="w-full px-5 py-4 text-left hover:bg-brand-purple-light transition-colors flex items-center gap-3 text-white"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span className="font-bold">Report a Bug</span>
          </button>
          <button
            onClick={handleGetHelp}
            className="w-full px-5 py-4 text-left hover:bg-brand-purple-light transition-colors flex items-center gap-3 text-white border-t border-brand-purple-muted"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span className="font-bold">Help & FAQ</span>
          </button>
          <button
            onClick={handleContact}
            className="w-full px-5 py-4 text-left hover:bg-brand-purple-light transition-colors flex items-center gap-3 text-white border-t border-brand-purple-muted"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            <span className="font-bold">Contact Us</span>
          </button>
        </div>
      )}

      {/* Main button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all ${
          isOpen
            ? "bg-brand-purple-light rotate-45"
            : "bg-accent-gold hover:bg-accent-gold-light"
        }`}
        aria-label={isOpen ? "Close support menu" : "Open support menu"}
      >
        {isOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-dark">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        )}
      </button>
    </div>
  );
}
