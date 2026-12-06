"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { showSuccess, showError } from "@/components/ui/Toast";
import { createClient } from "@/lib/supabase/client";
import {
  startLogCapture,
  stopLogCapture,
  collectDebugInfo,
  formatDebugInfo,
  clearCapturedLogs,
} from "@/lib/debug-capture";

type Category = "general" | "bug" | "feedback";

const categoryConfig = {
  general: {
    title: "Contact Us",
    subtitle: "We'd love to hear from you. Reach out with any questions.",
    placeholder: "Tell us what's on your mind...",
    buttonText: "Send message",
  },
  bug: {
    title: "Report a Bug",
    subtitle: "Found something not working? Let us know and we'll fix it.",
    placeholder: "Describe what happened, what you expected, and any steps to reproduce...",
    buttonText: "Submit bug report",
  },
  feedback: {
    title: "Share Feedback",
    subtitle: "Your feedback helps us make Fable & Me even better.",
    placeholder: "What do you love? What could be improved?",
    buttonText: "Send feedback",
  },
};

function ContactForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const subject = searchParams.get("subject");
  const prefillMessage = searchParams.get("message");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [category, setCategory] = useState<Category>(
    subject === "bug" ? "bug" : subject === "feedback" ? "feedback" : "general"
  );
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userLoaded, setUserLoaded] = useState(false);

  // Privacy consent states
  const [consentDebugInfo, setConsentDebugInfo] = useState(false);
  const [consentConsoleLogs, setConsentConsoleLogs] = useState(false);

  const config = categoryConfig[category];
  const isBugReport = category === "bug";

  // Load user info if logged in
  useEffect(() => {
    async function loadUser() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        setIsLoggedIn(true);
        setEmail(user.email || "");

        // Try to get profile name from various possible columns
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, name, display_name")
          .eq("id", user.id)
          .single();

        // Try different name fields
        const profileName = profile?.full_name || profile?.name || profile?.display_name;
        if (profileName) {
          setName(profileName);
        } else if (user.user_metadata?.full_name) {
          // Fall back to user metadata
          setName(user.user_metadata.full_name);
        } else if (user.user_metadata?.name) {
          setName(user.user_metadata.name);
        } else if (user.email) {
          // Last resort: use email prefix
          setName(user.email.split("@")[0]);
        }
      }
      setUserLoaded(true);
    }

    loadUser();
  }, []);

  // Pre-fill message from URL params
  useEffect(() => {
    if (prefillMessage) {
      setMessage(decodeURIComponent(prefillMessage));
    }
  }, [prefillMessage]);

  // Start log capture immediately for bug reports (capture happens before consent)
  // Logs are only INCLUDED in report if user consents
  useEffect(() => {
    if (isBugReport) {
      startLogCapture();
    } else {
      stopLogCapture();
      clearCapturedLogs();
    }

    return () => {
      stopLogCapture();
    };
  }, [isBugReport]);

  // Reset consents when changing away from bug report
  useEffect(() => {
    if (!isBugReport) {
      setConsentDebugInfo(false);
      setConsentConsoleLogs(false);
      stopLogCapture();
      clearCapturedLogs();
    }
  }, [isBugReport]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !message.trim()) {
      showError("Missing fields", "Please fill in all fields");
      return;
    }

    setSending(true);

    try {
      // Build the message with optional debug info
      let fullMessage = message.trim();

      // Add category prefix
      if (category !== "general") {
        fullMessage = `[${category.toUpperCase()}]\n\n${fullMessage}`;
      }

      // Add debug info if consented (for bug reports)
      if (isBugReport && consentDebugInfo) {
        const debugInfo = collectDebugInfo({
          includeConsoleLogs: consentConsoleLogs,
          includeStorageKeys: consentDebugInfo,
        });
        fullMessage += "\n\n" + formatDebugInfo(debugInfo);
      }

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: fullMessage,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to send message");
      }

      // Clear captured logs
      clearCapturedLogs();

      // Redirect to home with success message
      router.push("/?message=sent");
    } catch (error) {
      showError("Failed to send", error instanceof Error ? error.message : "Please try again");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-16 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-black text-white mb-4">{config.title}</h1>
            <p className="text-lg md:text-xl text-text-muted">
              {config.subtitle}
            </p>
          </div>

          {/* Category tabs */}
          <div className="flex justify-center gap-2 mb-8">
            {(["general", "bug", "feedback"] as Category[]).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-full font-bold text-sm transition-colors ${
                  category === cat
                    ? "bg-accent-gold text-brand-dark"
                    : "bg-brand-purple-light text-text-muted hover:text-white"
                }`}
              >
                {cat === "general" && "General"}
                {cat === "bug" && "Report Bug"}
                {cat === "feedback" && "Feedback"}
              </button>
            ))}
          </div>

          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Show logged in indicator */}
              {isLoggedIn && userLoaded && (
                <div className="flex items-center gap-2 text-sm text-accent-teal">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  Logged in - your details have been pre-filled
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-white mb-2">
                  Your name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                  placeholder="Jane Smith"
                  disabled={sending}
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-white mb-2">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                  placeholder="jane@example.com"
                  disabled={sending}
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-white mb-2">
                  {isBugReport ? "What went wrong?" : "Message"}
                </label>
                <textarea
                  rows={isBugReport ? 8 : 5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold resize-none ${
                    isBugReport ? "font-mono text-sm" : ""
                  }`}
                  placeholder={config.placeholder}
                  disabled={sending}
                />
              </div>

              {/* Privacy consent checkboxes for bug reports */}
              {isBugReport && (
                <div className="space-y-4 p-4 bg-brand-dark/50 rounded-xl border border-brand-purple-muted">
                  <p className="text-sm font-bold text-white">
                    Help us debug faster (optional)
                  </p>
                  <p className="text-xs text-text-muted">
                    You can optionally share technical information to help us identify and fix the issue.
                    This data is only used for debugging and is not shared with third parties.
                  </p>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentDebugInfo}
                      onChange={(e) => setConsentDebugInfo(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-brand-purple-muted bg-brand-dark text-accent-gold focus:ring-accent-gold focus:ring-offset-0"
                    />
                    <div>
                      <span className="text-sm text-white font-medium">
                        Include device & browser info
                      </span>
                      <p className="text-xs text-text-muted mt-0.5">
                        Browser type, screen size, page URL, timezone
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentConsoleLogs}
                      onChange={(e) => setConsentConsoleLogs(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-brand-purple-muted bg-brand-dark text-accent-gold focus:ring-accent-gold focus:ring-offset-0"
                    />
                    <div>
                      <span className="text-sm text-white font-medium">
                        Include recent error logs
                      </span>
                      <p className="text-xs text-text-muted mt-0.5">
                        Console errors and warnings from this session (no personal data)
                      </p>
                    </div>
                  </label>

                  {(consentDebugInfo || consentConsoleLogs) && (
                    <p className="text-xs text-accent-teal flex items-center gap-1.5">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
                      Debug info will be securely attached to your report
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={sending}
                className="w-full bg-accent-gold text-brand-dark font-extrabold py-4 rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sending ? "Sending..." : config.buttonText}
              </button>
            </form>
          </div>

          <div className="mt-8 text-center text-text-muted">
            <p>
              Or email us directly at{" "}
              <a href="mailto:hello@fableandme.com" className="text-accent-gold hover:underline">
                hello@fableandme.com
              </a>
            </p>
          </div>

          {/* Privacy note */}
          <div className="mt-6 text-center">
            <a href="/privacy" className="text-xs text-text-muted hover:text-white underline">
              Privacy Policy
            </a>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-dark flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ContactForm />
    </Suspense>
  );
}
