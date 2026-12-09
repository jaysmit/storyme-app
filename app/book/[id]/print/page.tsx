"use client";

import { Suspense, useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { showSuccess, showError } from "@/components/ui/Toast";

interface BookData {
  id: string;
  status: string;
  preview_pages?: { page_number: number; url: string; title?: string }[];
  metadata?: {
    bookTitle?: string;
    storySlug?: string;
    isCustomStory?: boolean;
  };
  generation_config?: {
    story?: {
      title?: string;
    };
  };
}

function PrintBookContent() {
  const params = useParams();
  const bookId = params.id as string;

  const [book, setBook] = useState<BookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState<"hardcover" | "softcover">("hardcover");
  const [selectedSize, setSelectedSize] = useState<"standard" | "large">("standard");

  // Fetch book data
  useEffect(() => {
    async function fetchBook() {
      try {
        const res = await fetch(`/api/books/${bookId}`);
        if (res.ok) {
          const data = await res.json();
          setBook(data.book);
        }
      } catch (error) {
        console.error("Failed to fetch book:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchBook();
  }, [bookId]);

  // Get book title
  const bookTitle =
    book?.metadata?.bookTitle ||
    book?.generation_config?.story?.title ||
    "Your Storybook";

  // Get cover image
  const coverPage = book?.preview_pages?.find((p) => p.page_number === 0);
  const coverUrl = coverPage?.url;

  // Format pricing (AUD, placeholder)
  const pricing = {
    hardcover: {
      standard: { price: 39.99, shipping: 9.99 },
      large: { price: 49.99, shipping: 12.99 },
    },
    softcover: {
      standard: { price: 24.99, shipping: 7.99 },
      large: { price: 29.99, shipping: 9.99 },
    },
  };

  const currentPrice = pricing[selectedFormat][selectedSize];

  // Handle waitlist signup
  const handleWaitlistSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          subject: "Print Waitlist Signup",
          message: `User wants to be notified when printing is available.\n\nBook ID: ${bookId}\nBook Title: ${bookTitle}\nPreferred Format: ${selectedFormat}\nPreferred Size: ${selectedSize}`,
        }),
      });

      if (res.ok) {
        setSubmitted(true);
        showSuccess("You're on the waitlist!", "We'll notify you when printing launches.");
      } else {
        showError("Failed to join waitlist", "Please try again.");
      }
    } catch {
      showError("Failed to join waitlist", "Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-8 md:py-12 px-4 md:px-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8 md:mb-12">
            <h1 className="text-3xl md:text-4xl font-black text-white mb-3">
              Print Your Book
            </h1>
            <p className="text-text-muted text-lg">
              Turn your digital storybook into a beautiful keepsake
            </p>
          </div>

          {/* Book Preview & Options */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            {/* Book Mockup */}
            <div className="flex justify-center">
              <div className="relative">
                {/* Book shadow */}
                <div className="absolute inset-0 bg-black/30 blur-xl transform translate-y-4 rounded-lg" />

                {/* Book container with 3D effect */}
                <div
                  className={`relative transform perspective-1000 ${
                    selectedFormat === "hardcover" ? "rotate-y-[-5deg]" : ""
                  }`}
                  style={{
                    transformStyle: "preserve-3d",
                    transform: selectedFormat === "hardcover" ? "rotateY(-5deg)" : "none",
                  }}
                >
                  {/* Book spine (hardcover only) */}
                  {selectedFormat === "hardcover" && (
                    <div
                      className="absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-amber-800 to-amber-700 rounded-l-sm"
                      style={{
                        transform: "rotateY(-90deg) translateX(-8px)",
                        transformOrigin: "left",
                      }}
                    />
                  )}

                  {/* Book cover */}
                  <div
                    className={`relative overflow-hidden ${
                      selectedFormat === "hardcover"
                        ? "rounded-r-lg rounded-l-sm shadow-2xl"
                        : "rounded-lg shadow-xl"
                    } ${selectedSize === "large" ? "w-72 h-96" : "w-56 h-72"}`}
                  >
                    {coverUrl ? (
                      <Image
                        src={coverUrl}
                        alt={bookTitle}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-purple to-brand-purple-dark flex items-center justify-center">
                        <span className="text-4xl">📚</span>
                      </div>
                    )}

                    {/* Glossy overlay for hardcover */}
                    {selectedFormat === "hardcover" && (
                      <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent pointer-events-none" />
                    )}
                  </div>

                  {/* Page edges */}
                  <div
                    className={`absolute right-0 top-2 bottom-2 w-2 bg-gradient-to-r from-gray-200 to-gray-100 ${
                      selectedFormat === "hardcover" ? "rounded-r" : "rounded-r-sm"
                    }`}
                    style={{ transform: "translateX(100%)" }}
                  />
                </div>

                {/* Coming Soon badge */}
                <div className="absolute -top-3 -right-3 bg-accent-gold text-brand-dark text-xs font-bold px-3 py-1 rounded-full shadow-lg">
                  Coming Soon
                </div>
              </div>
            </div>

            {/* Options */}
            <div className="space-y-6">
              {/* Book Title */}
              <div>
                <h2 className="text-xl font-bold text-white mb-1">{bookTitle}</h2>
                <p className="text-text-muted text-sm">
                  {book?.preview_pages?.length || 0} pages
                </p>
              </div>

              {/* Format Selection */}
              <div>
                <label className="block text-sm font-medium text-text-muted mb-3">
                  Book Format
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setSelectedFormat("hardcover")}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      selectedFormat === "hardcover"
                        ? "border-accent-gold bg-accent-gold/10"
                        : "border-brand-purple-muted hover:border-brand-purple"
                    }`}
                  >
                    <div className="text-2xl mb-2">📕</div>
                    <div className="font-semibold text-white">Hardcover</div>
                    <div className="text-xs text-text-muted">Premium quality</div>
                  </button>
                  <button
                    onClick={() => setSelectedFormat("softcover")}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      selectedFormat === "softcover"
                        ? "border-accent-gold bg-accent-gold/10"
                        : "border-brand-purple-muted hover:border-brand-purple"
                    }`}
                  >
                    <div className="text-2xl mb-2">📖</div>
                    <div className="font-semibold text-white">Softcover</div>
                    <div className="text-xs text-text-muted">Flexible binding</div>
                  </button>
                </div>
              </div>

              {/* Size Selection */}
              <div>
                <label className="block text-sm font-medium text-text-muted mb-3">
                  Book Size
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setSelectedSize("standard")}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      selectedSize === "standard"
                        ? "border-accent-gold bg-accent-gold/10"
                        : "border-brand-purple-muted hover:border-brand-purple"
                    }`}
                  >
                    <div className="font-semibold text-white">Standard</div>
                    <div className="text-xs text-text-muted">8" × 10" (20 × 25 cm)</div>
                  </button>
                  <button
                    onClick={() => setSelectedSize("large")}
                    className={`p-4 rounded-xl border-2 transition-all text-left ${
                      selectedSize === "large"
                        ? "border-accent-gold bg-accent-gold/10"
                        : "border-brand-purple-muted hover:border-brand-purple"
                    }`}
                  >
                    <div className="font-semibold text-white">Large</div>
                    <div className="text-xs text-text-muted">10" × 12" (25 × 30 cm)</div>
                  </button>
                </div>
              </div>

              {/* Price Preview */}
              <div className="bg-brand-purple-light rounded-xl p-4 border border-brand-purple-muted">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-text-muted">Book price</span>
                  <span className="text-white font-semibold">
                    ${currentPrice.price.toFixed(2)} AUD
                  </span>
                </div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-text-muted">Shipping (est.)</span>
                  <span className="text-white font-semibold">
                    ${currentPrice.shipping.toFixed(2)} AUD
                  </span>
                </div>
                <div className="border-t border-brand-purple-muted pt-3 flex justify-between items-center">
                  <span className="text-white font-semibold">Total</span>
                  <span className="text-accent-gold font-bold text-xl">
                    ${(currentPrice.price + currentPrice.shipping).toFixed(2)} AUD
                  </span>
                </div>
                <p className="text-xs text-text-muted mt-3">
                  * Estimated pricing. Final price may vary based on location.
                </p>
              </div>
            </div>
          </div>

          {/* Free PDF Download - prominent position */}
          <div className="bg-gradient-to-r from-accent-teal/20 to-accent-teal/10 rounded-2xl p-6 border border-accent-teal/30 mb-8">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white mb-1">
                  📄 Download Free PDF
                </h3>
                <p className="text-text-muted text-sm">
                  Get a digital copy now - print at home or view on any device
                </p>
              </div>
              <Link
                href={`/book/${bookId}/pdf`}
                className="inline-flex items-center gap-2 px-6 py-3 bg-accent-teal text-white font-semibold rounded-full hover:bg-accent-teal/80 transition-colors whitespace-nowrap"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download PDF
              </Link>
            </div>
          </div>

          {/* Features */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
            <div className="bg-brand-purple-light rounded-xl p-4 text-center">
              <div className="text-2xl mb-2">🎨</div>
              <div className="text-sm font-medium text-white">Vibrant Colors</div>
              <div className="text-xs text-text-muted">Premium printing</div>
            </div>
            <div className="bg-brand-purple-light rounded-xl p-4 text-center">
              <div className="text-2xl mb-2">📄</div>
              <div className="text-sm font-medium text-white">Thick Pages</div>
              <div className="text-xs text-text-muted">Durable for kids</div>
            </div>
            <div className="bg-brand-purple-light rounded-xl p-4 text-center">
              <div className="text-2xl mb-2">🌍</div>
              <div className="text-sm font-medium text-white">Ships Worldwide</div>
              <div className="text-xs text-text-muted">To your door</div>
            </div>
            <div className="bg-brand-purple-light rounded-xl p-4 text-center">
              <div className="text-2xl mb-2">🎁</div>
              <div className="text-sm font-medium text-white">Gift Ready</div>
              <div className="text-xs text-text-muted">Beautiful packaging</div>
            </div>
          </div>

          {/* Waitlist Signup */}
          <div className="bg-gradient-to-br from-brand-purple to-brand-purple-dark rounded-2xl p-6 md:p-8 border border-brand-purple-muted text-center">
            {submitted ? (
              <div>
                <div className="text-4xl mb-4">✅</div>
                <h3 className="text-xl font-bold text-white mb-2">
                  You&apos;re on the list!
                </h3>
                <p className="text-text-muted">
                  We&apos;ll email you as soon as printing is available.
                </p>
              </div>
            ) : (
              <>
                <h3 className="text-xl md:text-2xl font-bold text-white mb-2">
                  Be the first to know
                </h3>
                <p className="text-text-muted mb-6">
                  Join the waitlist and we&apos;ll notify you when printing launches
                </p>
                <form
                  onSubmit={handleWaitlistSignup}
                  className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
                >
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    className="flex-1 px-4 py-3 rounded-full bg-brand-dark border border-brand-purple-muted text-white placeholder-text-muted focus:outline-none focus:border-accent-gold"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50"
                  >
                    {submitting ? "Joining..." : "Notify Me"}
                  </button>
                </form>
              </>
            )}
          </div>

          {/* Back links */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            <Link
              href={`/book/${bookId}`}
              className="px-6 py-3 bg-brand-purple-light text-white font-semibold rounded-full hover:bg-brand-purple transition-colors text-center"
            >
              View Digital Book
            </Link>
            <Link
              href="/books"
              className="px-6 py-3 border border-brand-purple-muted text-white font-semibold rounded-full hover:border-accent-gold hover:text-accent-gold transition-colors text-center"
            >
              Back to My Books
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function PrintBookPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-dark flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PrintBookContent />
    </Suspense>
  );
}
