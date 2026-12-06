"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { showSuccess, showError } from "@/components/ui/Toast";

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
    placeholder: "Describe what happened, what you expected, and any error messages...",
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
  const subject = searchParams.get("subject");
  const prefillMessage = searchParams.get("message");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [category, setCategory] = useState<Category>(
    subject === "bug" ? "bug" : subject === "feedback" ? "feedback" : "general"
  );

  const config = categoryConfig[category];

  // Pre-fill message from URL params
  useEffect(() => {
    if (prefillMessage) {
      setMessage(decodeURIComponent(prefillMessage));
    }
  }, [prefillMessage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !message.trim()) {
      showError("Missing fields", "Please fill in all fields");
      return;
    }

    setSending(true);

    try {
      // Add category prefix to message for support team
      const categoryPrefix = category !== "general" ? `[${category.toUpperCase()}] ` : "";

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: categoryPrefix + message.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to send message");
      }

      showSuccess("Message sent!", "We'll get back to you soon.");
      setName("");
      setEmail("");
      setMessage("");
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
                  {category === "bug" ? "What went wrong?" : "Message"}
                </label>
                <textarea
                  rows={category === "bug" ? 8 : 5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold resize-none font-mono text-sm"
                  placeholder={config.placeholder}
                  disabled={sending}
                />
              </div>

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
