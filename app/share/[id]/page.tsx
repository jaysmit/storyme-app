"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";

interface SharedBook {
  id: string;
  title: string;
  cover_url: string | null;
  page_count: number;
  created_at: string;
  owner_name: string;
  story_title?: string;
}

export default function ShareBookPage() {
  const params = useParams();
  const router = useRouter();
  const [book, setBook] = useState<SharedBook | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchBook() {
      try {
        const res = await fetch(`/api/share/${params.id}`);
        if (res.status === 404) {
          setError("Book not found");
        } else if (res.ok) {
          const data = await res.json();
          setBook(data);
        } else {
          setError("Failed to load book");
        }
      } catch {
        setError("Failed to load book");
      } finally {
        setLoading(false);
      }
    }
    if (params.id) {
      fetchBook();
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="text-center">
            <div className="text-6xl mb-4">📚</div>
            <h1 className="text-2xl font-black text-white mb-2">Book Not Found</h1>
            <p className="text-text-muted mb-6">
              This book may have been removed or is no longer available.
            </p>
            <Link
              href="/stories"
              className="inline-block bg-accent-gold text-brand-dark font-bold px-6 py-3 rounded-full hover:bg-accent-gold-light transition-colors"
            >
              Create Your Own Book
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-12 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Book Preview */}
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 md:p-8 mb-8">
            <div className="flex flex-col md:flex-row gap-8 items-center">
              {/* Cover Image */}
              <div className="w-full md:w-1/2 aspect-[3/4] relative rounded-2xl overflow-hidden shadow-2xl">
                {book.cover_url ? (
                  <Image
                    src={book.cover_url}
                    alt={book.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                ) : (
                  <div className="w-full h-full bg-brand-purple flex items-center justify-center">
                    <span className="text-6xl">📖</span>
                  </div>
                )}
                {/* Made with Fable & Me badge */}
                <div className="absolute bottom-3 left-3 right-3 bg-brand-dark/80 backdrop-blur-sm rounded-xl px-3 py-2 flex items-center gap-2">
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 40 40"
                    fill="none"
                    stroke="#F4C95D"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 11c5-2 10-2 15 2v20c-5-4-10-4-15-2z" />
                    <path d="M35 11c-5-2-10-2-15 2v20c5-4 10-4 15-2z" />
                    <path d="M28 2l1.2 3 3 1.2-3 1.2L28 10.4l-1.2-3-3-1.2 3-1.2z" fill="#E0AE2C" stroke="#E0AE2C" />
                  </svg>
                  <span className="text-xs font-bold text-white">Made with Fable & Me</span>
                </div>
              </div>

              {/* Book Info */}
              <div className="w-full md:w-1/2 text-center md:text-left">
                <h1 className="text-3xl md:text-4xl font-black text-white mb-3">
                  {book.title}
                </h1>
                {book.story_title && (
                  <p className="text-accent-gold font-bold mb-4">
                    Based on &quot;{book.story_title}&quot;
                  </p>
                )}
                <p className="text-text-muted mb-2">
                  Created by <span className="text-white font-bold">{book.owner_name}</span>
                </p>
                <p className="text-text-muted text-sm mb-6">
                  {book.page_count} pages
                </p>

                {/* CTA */}
                <div className="space-y-4">
                  <Link
                    href="/register"
                    className="block w-full md:w-auto md:inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors text-center"
                  >
                    Create Your Own Book
                  </Link>
                  <p className="text-text-muted text-sm">
                    Turn your family into storybook characters!
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Features Section */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 text-center">
              <div className="text-4xl mb-3">📸</div>
              <h3 className="text-white font-bold mb-2">Upload Photos</h3>
              <p className="text-text-muted text-sm">
                Turn your family photos into illustrated characters
              </p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 text-center">
              <div className="text-4xl mb-3">📖</div>
              <h3 className="text-white font-bold mb-2">Choose a Story</h3>
              <p className="text-text-muted text-sm">
                Pick from our magical story templates or write your own
              </p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 text-center">
              <div className="text-4xl mb-3">🎁</div>
              <h3 className="text-white font-bold mb-2">Order a Print</h3>
              <p className="text-text-muted text-sm">
                Get a beautiful hardcover book delivered to your door
              </p>
            </div>
          </div>

          {/* Social Proof */}
          <div className="text-center">
            <p className="text-text-muted">
              Join thousands of families creating magical memories
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
