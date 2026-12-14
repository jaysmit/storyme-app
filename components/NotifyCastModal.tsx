"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

interface CastMember {
  characterName: string;
  characterIndex: number;
  characterImageUrl: string | null;
  shareCode: string | null;
  shareUrl: string | null;
  discountCode: string | null;
}

interface NotifyCastModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookId: string;
  bookTitle: string;
}

export default function NotifyCastModal({
  isOpen,
  onClose,
  bookId,
  bookTitle,
}: NotifyCastModalProps) {
  const [castMembers, setCastMembers] = useState<CastMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [sharedIndex, setSharedIndex] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (isOpen && bookId) {
      fetchCastLinks();
    }
  }, [isOpen, bookId]);

  async function fetchCastLinks() {
    setLoading(true);
    try {
      const res = await fetch(`/api/books/${bookId}/cast-links`);
      if (res.ok) {
        const data = await res.json();
        setCastMembers(data.characters || []);
      }
    } catch (error) {
      console.error("Failed to fetch cast links:", error);
    } finally {
      setLoading(false);
    }
  }

  async function copyLink(member: CastMember, index: number) {
    if (!member.shareUrl) return;
    try {
      await navigator.clipboard.writeText(member.shareUrl);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
      setSharedIndex((prev) => new Set(prev).add(index));
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  }

  function shareWhatsApp(member: CastMember, index: number) {
    if (!member.shareUrl) return;
    const text = `Hey ${member.characterName}! You're a character in my new storybook "${bookTitle}"! Check it out: ${member.shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank"
    );
    setSharedIndex((prev) => new Set(prev).add(index));
  }

  function shareMessenger(member: CastMember, index: number) {
    if (!member.shareUrl) return;
    // Facebook Messenger share (mobile deep link or web)
    window.open(
      `https://www.facebook.com/dialog/send?link=${encodeURIComponent(member.shareUrl)}&app_id=YOUR_FB_APP_ID&redirect_uri=${encodeURIComponent(window.location.href)}`,
      "_blank"
    );
    setSharedIndex((prev) => new Set(prev).add(index));
  }

  async function downloadShareCard(member: CastMember, index: number) {
    if (!member.characterImageUrl) return;

    try {
      // Generate share card via API
      const url = `/api/characters/${encodeURIComponent(castMembers[index].characterIndex)}/share-card?bookId=${bookId}&shareCode=${member.shareCode || ""}`;

      // For now, just open in new tab since downloading requires more setup
      window.open(url, "_blank");
      setSharedIndex((prev) => new Set(prev).add(index));
    } catch (error) {
      console.error("Failed to download share card:", error);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-brand-purple-light border border-brand-purple-muted rounded-3xl max-w-lg w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-brand-purple-muted">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-4xl mb-2">🎉</div>
              <h2 className="text-2xl font-black text-white">
                Share the magic!
              </h2>
              <p className="text-text-muted mt-1">
                Let everyone in your story know they&apos;re famous!
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-brand-purple-muted text-text-muted hover:text-white transition-colors"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-8 h-8 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
            </div>
          ) : castMembers.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-text-muted">No characters found in this book.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {castMembers.map((member, index) => (
                <div
                  key={index}
                  className={`bg-brand-dark rounded-2xl p-4 border transition-colors ${
                    sharedIndex.has(index)
                      ? "border-green-500/50"
                      : "border-brand-purple-muted"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {/* Character image */}
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-brand-purple flex-shrink-0 relative">
                      {member.characterImageUrl ? (
                        <Image
                          src={member.characterImageUrl}
                          alt={member.characterName}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl">
                          👤
                        </div>
                      )}
                      {sharedIndex.has(index) && (
                        <div className="absolute inset-0 bg-green-500/30 flex items-center justify-center">
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#22C55E"
                            strokeWidth="3"
                          >
                            <path d="M20 6L9 17l-5-5" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {/* Name and actions */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-white font-bold truncate">
                        {member.characterName}
                      </h3>
                      <p className="text-text-muted text-sm">
                        {sharedIndex.has(index) ? "Shared!" : "Ready to share"}
                      </p>
                    </div>

                    {/* Share buttons */}
                    <div className="flex items-center gap-2">
                      {/* WhatsApp */}
                      <button
                        onClick={() => shareWhatsApp(member, index)}
                        className="p-2 rounded-full bg-[#25D366] hover:bg-[#20BD5A] transition-colors"
                        title="Share via WhatsApp"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                        </svg>
                      </button>

                      {/* Copy link */}
                      <button
                        onClick={() => copyLink(member, index)}
                        className={`p-2 rounded-full transition-colors ${
                          copiedIndex === index
                            ? "bg-green-500"
                            : "bg-brand-purple-muted hover:bg-brand-purple"
                        }`}
                        title="Copy link"
                      >
                        {copiedIndex === index ? (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="white"
                            strokeWidth="2"
                          >
                            <path d="M20 6L9 17l-5-5" />
                          </svg>
                        ) : (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="white"
                            strokeWidth="2"
                          >
                            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                          </svg>
                        )}
                      </button>

                      {/* Download share card */}
                      {member.characterImageUrl && (
                        <button
                          onClick={() => downloadShareCard(member, index)}
                          className="p-2 rounded-full bg-accent-gold/20 hover:bg-accent-gold/30 transition-colors"
                          title="Download share card"
                        >
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#F4C95D"
                            strokeWidth="2"
                          >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Discount code hint */}
                  {member.discountCode && (
                    <p className="text-xs text-accent-gold mt-2 pl-20">
                      They&apos;ll get 30% off their first book!
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-brand-purple-muted bg-brand-dark/50">
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-full border border-white/30 text-white font-bold hover:bg-white/10 transition-colors"
            >
              Maybe later
            </button>
            <button
              onClick={() => {
                // Share all via WhatsApp (share to self to forward)
                const shareUrls = castMembers
                  .filter((m) => m.shareUrl)
                  .map((m) => `${m.characterName}: ${m.shareUrl}`)
                  .join("\n");
                const text = `Check out "${bookTitle}"!\n\n${shareUrls}`;
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(text)}`,
                  "_blank"
                );
              }}
              className="flex-1 py-3 px-4 rounded-full bg-accent-gold text-brand-dark font-bold hover:bg-accent-gold-light transition-colors flex items-center justify-center gap-2"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" />
              </svg>
              Share all
            </button>
          </div>

          <p className="text-center text-text-muted text-xs mt-3">
            When they sign up, you both earn tokens!
          </p>
        </div>
      </div>
    </div>
  );
}
