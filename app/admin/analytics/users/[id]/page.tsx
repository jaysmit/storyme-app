"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

interface TimelineEvent {
  id: string;
  type: "generation" | "book_created" | "book_completed" | "character_created" | "token_purchase";
  timestamp: string;
  title: string;
  description: string;
  status: "completed" | "failed" | "pending";
  cost?: number;
  metadata?: Record<string, unknown>;
}

interface UserData {
  id: string;
  email: string | null;
  name: string | null;
  createdAt: string;
  tokensRemaining: number;
  isAdmin: boolean;
}

interface Stats {
  totalGenerations: number;
  successfulGenerations: number;
  failedGenerations: number;
  successRate: number;
  totalCost: number;
  totalBooks: number;
  completedBooks: number;
  totalCharacters: number;
}

interface Book {
  id: string;
  title: string;
  status: string;
  created_at: string;
  expected_page_count: number;
}

interface Character {
  id: string;
  name: string;
  created_at: string;
  generated_image_url: string | null;
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(value: number): string {
  if (value >= 1) {
    return `$${value.toFixed(2)}`;
  }
  return `$${value.toFixed(4)}`;
}

function getEventIcon(type: string, status: string) {
  if (status === "failed") {
    return (
      <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </div>
    );
  }

  switch (type) {
    case "generation":
      return (
        <div className="w-8 h-8 rounded-full bg-accent-gold/20 flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F4C95D" strokeWidth="2">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
        </div>
      );
    case "book_created":
      return (
        <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </div>
      );
    case "book_completed":
      return (
        <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
      );
    case "character_created":
      return (
        <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#A855F7" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
      );
    default:
      return (
        <div className="w-8 h-8 rounded-full bg-brand-purple-muted flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
          </svg>
        </div>
      );
  }
}

export default function UserDetailPage() {
  const params = useParams();
  const userId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<UserData | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [activeTab, setActiveTab] = useState<"timeline" | "books" | "characters">("timeline");

  useEffect(() => {
    async function fetchUserData() {
      try {
        const response = await fetch(`/api/admin/analytics/users/${userId}`);
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to fetch user data");
        }

        const data = await response.json();
        setUser(data.user);
        setStats(data.stats);
        setTimeline(data.timeline);
        setBooks(data.books);
        setCharacters(data.characters);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load user data");
      } finally {
        setLoading(false);
      }
    }

    fetchUserData();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-48 bg-brand-purple-muted rounded" />
            <div className="h-32 bg-brand-purple-muted rounded-xl" />
            <div className="h-96 bg-brand-purple-muted rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-brand-dark p-6">
        <div className="max-w-6xl mx-auto">
          <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-6 text-center">
            <p className="text-red-400 font-bold">{error || "User not found"}</p>
            <Link
              href="/admin/analytics"
              className="mt-4 inline-block text-accent-gold hover:underline"
            >
              Back to Analytics
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/admin/analytics"
            className="text-text-muted hover:text-white transition-colors inline-flex items-center gap-2 mb-4"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Back to Analytics
          </Link>
          <h1 className="text-3xl font-black text-white">{user.name || user.email || "Unknown User"}</h1>
          <p className="text-text-muted">{user.email}</p>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
              <p className="text-xs text-text-muted uppercase">Total Cost</p>
              <p className="text-2xl font-black text-accent-gold">{formatCurrency(stats.totalCost)}</p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
              <p className="text-xs text-text-muted uppercase">Generations</p>
              <p className="text-2xl font-black text-white">{stats.totalGenerations}</p>
              <p className="text-xs text-text-muted">
                {stats.successRate}% success
              </p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
              <p className="text-xs text-text-muted uppercase">Books</p>
              <p className="text-2xl font-black text-white">{stats.totalBooks}</p>
              <p className="text-xs text-text-muted">
                {stats.completedBooks} completed
              </p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4">
              <p className="text-xs text-text-muted uppercase">Tokens Left</p>
              <p className={`text-2xl font-black ${user.tokensRemaining > 5 ? "text-accent-gold" : user.tokensRemaining > 0 ? "text-yellow-400" : "text-red-400"}`}>
                {user.tokensRemaining}
              </p>
            </div>
          </div>
        )}

        {/* User Info */}
        <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl p-4 mb-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-text-muted">User ID</p>
              <p className="text-white font-mono text-xs truncate">{user.id}</p>
            </div>
            <div>
              <p className="text-text-muted">Joined</p>
              <p className="text-white">{formatDate(user.createdAt)}</p>
            </div>
            <div>
              <p className="text-text-muted">Characters</p>
              <p className="text-white">{stats?.totalCharacters || 0}</p>
            </div>
            <div>
              <p className="text-text-muted">Admin</p>
              <p className={user.isAdmin ? "text-accent-gold font-bold" : "text-text-muted"}>
                {user.isAdmin ? "Yes" : "No"}
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          {(["timeline", "books", "characters"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${
                activeTab === tab
                  ? "bg-accent-gold text-brand-dark"
                  : "bg-brand-purple-muted text-text-muted hover:text-white"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === "timeline" && ` (${timeline.length})`}
              {tab === "books" && ` (${books.length})`}
              {tab === "characters" && ` (${characters.length})`}
            </button>
          ))}
        </div>

        {/* Timeline Tab */}
        {activeTab === "timeline" && (
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl overflow-hidden">
            <div className="p-4 border-b border-brand-purple-muted">
              <h3 className="text-lg font-bold text-white">Activity Timeline</h3>
            </div>
            <div className="divide-y divide-brand-purple-muted max-h-[600px] overflow-y-auto">
              {timeline.length === 0 ? (
                <div className="p-8 text-center text-text-muted">No activity recorded</div>
              ) : (
                timeline.map((event) => (
                  <div key={event.id} className="p-4 flex gap-4 hover:bg-brand-purple-muted/30 transition-colors">
                    {getEventIcon(event.type, event.status)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-white font-medium">{event.title}</p>
                          <p className="text-sm text-text-muted">{event.description}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-xs text-text-muted">{formatDate(event.timestamp)}</p>
                          {event.cost !== undefined && event.cost > 0 && (
                            <p className="text-xs text-accent-gold font-bold">{formatCurrency(event.cost)}</p>
                          )}
                        </div>
                      </div>
                      {event.status === "failed" && (
                        <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded bg-red-500/20 text-red-400">
                          Failed
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Books Tab */}
        {activeTab === "books" && (
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl overflow-hidden">
            <div className="p-4 border-b border-brand-purple-muted">
              <h3 className="text-lg font-bold text-white">Books</h3>
            </div>
            <div className="divide-y divide-brand-purple-muted">
              {books.length === 0 ? (
                <div className="p-8 text-center text-text-muted">No books created</div>
              ) : (
                books.map((book) => (
                  <div key={book.id} className="p-4 flex items-center justify-between hover:bg-brand-purple-muted/30 transition-colors">
                    <div>
                      <p className="text-white font-medium">{book.title || "Untitled"}</p>
                      <p className="text-sm text-text-muted">
                        {book.expected_page_count} pages - Created {formatDate(book.created_at)}
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      book.status === "completed" ? "bg-green-500/20 text-green-400" :
                      book.status === "generating_full" ? "bg-amber-500/20 text-amber-400" :
                      book.status === "failed" ? "bg-red-500/20 text-red-400" :
                      "bg-brand-purple-muted text-text-muted"
                    }`}>
                      {book.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Characters Tab */}
        {activeTab === "characters" && (
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-xl overflow-hidden">
            <div className="p-4 border-b border-brand-purple-muted">
              <h3 className="text-lg font-bold text-white">Characters</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
              {characters.length === 0 ? (
                <div className="col-span-full p-8 text-center text-text-muted">No characters created</div>
              ) : (
                characters.map((char) => (
                  <div key={char.id} className="bg-brand-dark rounded-xl p-3">
                    <div className="aspect-square rounded-lg overflow-hidden bg-brand-purple-muted mb-2">
                      {char.generated_image_url ? (
                        <img
                          src={char.generated_image_url}
                          alt={char.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl text-text-muted">
                          {char.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <p className="text-white font-medium text-sm truncate">{char.name}</p>
                    <p className="text-xs text-text-muted">{formatDate(char.created_at)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
