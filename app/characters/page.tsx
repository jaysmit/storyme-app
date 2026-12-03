"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import CharacterFormModal, { type PendingCharacter } from "@/components/ui/CharacterFormModal";
import CaricatureResultModal from "@/components/ui/CaricatureResultModal";
import { GenerationCountdown, startGenerationTimer, clearGenerationTimer } from "@/components/GenerationCountdown";
import type { Character, IdentityProfile } from "@/lib/types";
import { showError } from "@/components/ui/Toast";

export default function CharactersPage() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [pendingCharacters, setPendingCharacters] = useState<PendingCharacter[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [showMobileImagePicker, setShowMobileImagePicker] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile device
  useEffect(() => {
    const checkMobile = () => {
      const isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
      const isSmallScreen = window.innerWidth < 768;
      setIsMobile(isTouchDevice && isSmallScreen);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Flip state - tracks which cards show the original photo
  const [flippedCards, setFlippedCards] = useState<Set<string>>(new Set());

  // Token state
  const [tokenBalance, setTokenBalance] = useState<number>(0);

  // Caricature result modal state
  const [showCaricatureResult, setShowCaricatureResult] = useState(false);
  const [caricatureResultCharacter, setCaricatureResultCharacter] = useState<Character | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);

  useEffect(() => {
    fetchCharacters();
    fetchTokens();
  }, []);

  async function fetchTokens() {
    try {
      const res = await fetch("/api/tokens");
      if (res.ok) {
        const data = await res.json();
        setTokenBalance(data.tokens || 0);
      }
    } catch {
      // Ignore errors
    }
  }

  async function fetchCharacters() {
    setLoading(true);
    try {
      const res = await fetch("/api/characters");
      if (res.ok) {
        const data = await res.json();
        setCharacters(data.characters || []);
      } else {
        showError("Failed to Load", "Could not load your characters. Please refresh the page.");
      }
    } catch (error) {
      console.error("Failed to fetch characters:", error);
      showError("Connection Error", "Could not connect to server. Please check your internet connection.");
    }
    setLoading(false);
  }

  // Toggle flip state for a card
  function toggleFlip(charId: string) {
    setFlippedCards((prev) => {
      const next = new Set(prev);
      if (next.has(charId)) {
        next.delete(charId);
      } else {
        next.add(charId);
      }
      return next;
    });
  }

  // Add photos to pending state (not saved yet)
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        const pendingId = `pending-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        setPendingCharacters((prev) => [
          {
            id: pendingId,
            name: "",
            photoBase64: base64,
            characterType: "person",
            petType: "",
            customType: "",
            sex: null,
            age: null,
            height_cm: null,
            saving: false,
            consentGiven: false,
            consentType: null,
          },
          ...prev,
        ]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  // Update pending character fields
  function updatePending(id: string, updates: Partial<PendingCharacter>) {
    setPendingCharacters((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
  }

  // Remove pending character (cancel)
  function removePending(id: string) {
    setPendingCharacters((prev) => prev.filter((p) => p.id !== id));
  }

  // Get the first pending character for the modal
  const currentPendingCharacter = pendingCharacters.length > 0 ? pendingCharacters[0] : null;
  const remainingPendingCount = pendingCharacters.length > 1 ? pendingCharacters.length - 1 : 0;

  // Save pending character and immediately start generation
  async function savePendingCharacter(pending: PendingCharacter) {
    // Mark as saving
    setPendingCharacters((prev) =>
      prev.map((p) => (p.id === pending.id ? { ...p, saving: true } : p))
    );

    let petTypeToSave: string | undefined;

    if (pending.characterType === "pet") {
      petTypeToSave = pending.petType;
    } else if (pending.characterType === "other") {
      petTypeToSave = pending.customType.trim();
    }

    try {
      const res = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: pending.name.trim(),
          photoBase64: pending.photoBase64,
          characterType: pending.characterType,
          petType: petTypeToSave,
          age: pending.age,
          height_cm: pending.height_cm,
          sex: pending.sex,
          consentGiven: pending.consentGiven,
          consentType: pending.consentType,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const newChar = data.character;
        setCharacters((prev) => [newChar, ...prev]);
        setPendingCharacters((prev) => prev.filter((p) => p.id !== pending.id));

        // Immediately start generation (no analysis step)
        generateIllustration(newChar);
      } else {
        setPendingCharacters((prev) =>
          prev.map((p) => (p.id === pending.id ? { ...p, saving: false } : p))
        );
      }
    } catch (error) {
      console.error("Failed to save character:", error);
      showError("Save Failed", "Could not save character. Please try again.");
      setPendingCharacters((prev) =>
        prev.map((p) => (p.id === pending.id ? { ...p, saving: false } : p))
      );
    }
  }

  async function deleteCharacter(id: string) {
    if (!confirm("Delete this character? They will be removed from all crews.")) return;

    try {
      const res = await fetch(`/api/characters/${id}`, { method: "DELETE" });
      if (res.ok) {
        setCharacters((prev) => prev.filter((c) => c.id !== id));
      } else {
        showError("Delete Failed", "Could not delete character. Please try again.");
      }
    } catch (error) {
      console.error("Failed to delete character:", error);
      showError("Delete Failed", "Could not delete character. Please try again.");
    }
  }

  async function updateCharacterName(id: string) {
    if (!editName.trim()) return;

    try {
      const res = await fetch(`/api/characters/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName }),
      });

      if (res.ok) {
        setCharacters((prev) =>
          prev.map((c) => (c.id === id ? { ...c, name: editName } : c))
        );
      } else {
        showError("Update Failed", "Could not update character name. Please try again.");
      }
    } catch (error) {
      console.error("Failed to update character:", error);
      showError("Update Failed", "Could not update character name. Please try again.");
    }

    setEditingId(null);
    setEditName("");
  }

  // Generate illustration (called immediately after save, or for regeneration)
  async function generateIllustration(char: Character, profile?: IdentityProfile, feedback?: string) {
    setGeneratingId(char.id);
    startGenerationTimer(`character-${char.id}`);

    console.log("[generateIllustration] Starting generation for:", char.name);
    console.log("[generateIllustration] Profile:", profile ? JSON.stringify(profile) : "none");
    console.log("[generateIllustration] Feedback:", feedback || "none");

    setCharacters((prev) =>
      prev.map((c) => (c.id === char.id ? { ...c, generation_status: "generating" } : c))
    );

    try {
      // If we have a profile, save it to the database
      if (profile) {
        console.log("[generateIllustration] Saving profile to database...");
        const patchRes = await fetch(`/api/characters/${char.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identity_profile: profile,
            identity_confirmed: true,
          }),
        });
        if (!patchRes.ok) {
          console.error("[generateIllustration] Failed to save identity profile");
        } else {
          console.log("[generateIllustration] Profile saved successfully");
        }
      }

      // Pass profile and feedback directly to generate endpoint
      console.log("[generateIllustration] Calling generate API...");
      const res = await fetch(`/api/characters/${char.id}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artStyle: "glow",
          identityProfile: profile, // Pass directly to avoid race condition
          feedback, // Custom feedback from user
        }),
      });

      if (res.ok) {
        const { character: updatedChar, tokensRemaining } = await res.json();
        setCharacters((prev) =>
          prev.map((c) => (c.id === char.id ? updatedChar : c))
        );
        setTokenBalance(tokensRemaining);

        // Show result modal
        setCaricatureResultCharacter(updatedChar);
        setShowCaricatureResult(true);
      } else {
        const errorData = await res.json();
        const errorMsg = errorData.error || errorData.message || "Unknown error";
        showError("Generation Failed", errorMsg);
        setCharacters((prev) =>
          prev.map((c) => (c.id === char.id ? { ...c, generation_status: "failed" } : c))
        );
      }
    } catch (error) {
      console.error("Failed to generate illustration:", error);
      showError("Generation Failed", "Please try again.");
      setCharacters((prev) =>
        prev.map((c) => (c.id === char.id ? { ...c, generation_status: "failed" } : c))
      );
    }

    clearGenerationTimer(`character-${char.id}`);
    setGeneratingId(null);
    setIsRegenerating(false);
  }

  // Handle confirm from caricature result modal (no changes)
  function handleCaricatureConfirm() {
    setShowCaricatureResult(false);
    setCaricatureResultCharacter(null);
  }

  // Handle regenerate from caricature result modal (with changes)
  async function handleCaricatureRegenerate(profile: IdentityProfile, feedback?: string) {
    if (!caricatureResultCharacter) return;

    // Close modal immediately - card will show loading state
    const charToRegenerate = caricatureResultCharacter;
    setShowCaricatureResult(false);
    setIsRegenerating(true);

    // Generate in background - will reopen modal when done
    await generateIllustration(charToRegenerate, profile, feedback);
  }

  // Handle close of caricature result modal
  function handleCaricatureClose() {
    if (isRegenerating) return; // Don't close while regenerating
    setShowCaricatureResult(false);
    setCaricatureResultCharacter(null);
  }

  // Open caricature result modal for an existing character
  function openCaricatureResult(char: Character) {
    if (generatingId || !char.generated_image_url) return;
    setCaricatureResultCharacter(char);
    setShowCaricatureResult(true);
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-12 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-start gap-4 mb-8">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-4xl font-black text-white mb-1 sm:mb-2">
                Your characters
              </h1>
              <p className="text-sm sm:text-lg text-text-muted">
                Upload photos to star in your stories.
              </p>
            </div>
            {/* Hidden file inputs */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                if (isMobile) {
                  setShowMobileImagePicker(true);
                } else {
                  fileInputRef.current?.click();
                }
              }}
              className="shrink-0 px-3 py-2 sm:px-6 sm:py-3 bg-accent-gold text-brand-dark font-extrabold text-sm sm:text-base rounded-full hover:bg-accent-gold-light transition-colors flex items-center gap-1.5 sm:gap-2"
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span className="sm:hidden">Add</span>
              <span className="hidden sm:inline">Add character</span>
            </button>
          </div>

          {loading ? (
            <div className="text-center py-20">
              <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-text-muted">Loading characters...</p>
            </div>
          ) : characters.length === 0 ? (
            <div className="text-center py-20 bg-brand-purple-light border border-brand-purple-muted rounded-3xl">
              <div className="text-6xl mb-4">📸</div>
              <h2 className="text-2xl font-black text-white mb-2">
                No characters yet
              </h2>
              <p className="text-text-muted mb-6 max-w-md mx-auto">
                Upload clear, front-facing photos of family members, friends, or pets
                who&apos;ll star in your personalized storybooks.
              </p>
              <button
                type="button"
                onClick={() => {
                  if (isMobile) {
                    setShowMobileImagePicker(true);
                  } else {
                    fileInputRef.current?.click();
                  }
                }}
                className="inline-flex items-center gap-2 bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Upload photos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Saved characters - Flip card layout */}
              {characters.map((char) => {
                const isFlipped = flippedCards.has(char.id);
                const isGenerating = generatingId === char.id || char.generation_status === "generating";
                const hasGenerated = !!char.generated_image_url;

                return (
                  <div
                    key={char.id}
                    className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl overflow-hidden"
                  >
                    {/* Image area - shows caricature by default, original when flipped */}
                    <div className="aspect-square bg-brand-dark relative">
                      {isGenerating ? (
                        // Generating state with countdown timer
                        <GenerationCountdown
                          storageKey={`character-${char.id}`}
                          estimatedSeconds={45}
                          isGenerating={true}
                          label="Creating illustration..."
                          sublabel="This may take a moment"
                        />
                      ) : hasGenerated ? (
                        // Has generated image - show caricature or original based on flip state
                        <>
                          <img
                            src={isFlipped ? char.original_photo_url : char.generated_image_url!}
                            alt={`${char.name} - ${isFlipped ? "Original" : "Illustrated"}`}
                            className="w-full h-full object-cover cursor-pointer"
                            onClick={() => openCaricatureResult(char)}
                          />

                          {/* Flip button */}
                          <button
                            onClick={() => toggleFlip(char.id)}
                            className="absolute top-2 left-2 w-8 h-8 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center transition-colors"
                            title={isFlipped ? "Show illustration" : "Show original photo"}
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M17 1l4 4-4 4" />
                              <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                              <path d="M7 23l-4-4 4-4" />
                              <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                            </svg>
                          </button>

                          {/* Label */}
                          <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 rounded text-xs text-white font-medium">
                            {isFlipped ? "Original" : "Illustrated"}
                          </div>

                          {/* Edit button */}
                          <button
                            onClick={() => openCaricatureResult(char)}
                            disabled={!!generatingId}
                            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 text-accent-gold hover:bg-accent-gold hover:text-brand-dark flex items-center justify-center transition-colors disabled:opacity-50"
                            title="Edit features"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                        </>
                      ) : (
                        // No generated image yet - show original with generate prompt
                        <>
                          <img
                            src={char.original_photo_url}
                            alt={char.name}
                            className="w-full h-full object-cover opacity-60"
                          />
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40">
                            <p className="text-white font-bold text-center px-4">
                              Illustration pending
                            </p>
                            <button
                              onClick={() => generateIllustration(char)}
                              disabled={!!generatingId}
                              className="mt-3 px-4 py-2 bg-accent-gold text-brand-dark font-bold rounded-full text-sm hover:bg-accent-gold-light disabled:opacity-50"
                            >
                              Generate now
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Name and controls */}
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          {editingId === char.id ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") updateCharacterName(char.id);
                                  if (e.key === "Escape") {
                                    setEditingId(null);
                                    setEditName("");
                                  }
                                }}
                                className="flex-1 px-2 py-1 rounded bg-brand-dark border border-brand-purple-muted text-white text-sm focus:outline-none focus:ring-1 focus:ring-accent-gold"
                                autoFocus
                              />
                              <button
                                onClick={() => updateCharacterName(char.id)}
                                className="text-accent-gold hover:text-accent-gold-light"
                                title="Save"
                              >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M20 6L9 17l-5-5" />
                                </svg>
                              </button>
                            </div>
                          ) : (
                            <>
                              <h3 className="text-white font-bold truncate">{char.name}</h3>
                              <p className="text-xs text-text-muted capitalize">
                                {char.pet_type || char.character_type}
                                {char.age && ` • ${char.age}yo`}
                                {char.height_cm && ` • ${char.height_cm}cm`}
                              </p>
                            </>
                          )}
                        </div>

                        {editingId !== char.id && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => {
                                setEditingId(char.id);
                                setEditName(char.name);
                              }}
                              className="w-8 h-8 rounded-full bg-brand-dark text-text-muted hover:text-white hover:bg-brand-purple-muted transition-colors flex items-center justify-center"
                              title="Edit name"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => deleteCharacter(char.id)}
                              className="w-8 h-8 rounded-full bg-brand-dark text-text-muted hover:text-white hover:bg-red-500 transition-colors flex items-center justify-center"
                              title="Delete character"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M3 6h18M8 6V4h8v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                              </svg>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Add more card */}
              <button
                type="button"
                onClick={() => {
                  if (isMobile) {
                    setShowMobileImagePicker(true);
                  } else {
                    fileInputRef.current?.click();
                  }
                }}
                className="bg-brand-purple-light border-2 border-dashed border-brand-purple-muted rounded-2xl aspect-square flex flex-col items-center justify-center gap-3 hover:border-accent-gold transition-colors group"
              >
                <div className="w-12 h-12 rounded-full bg-brand-dark flex items-center justify-center group-hover:bg-accent-gold transition-colors">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-accent-gold group-hover:text-brand-dark transition-colors"
                  >
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </div>
                <span className="text-sm font-bold text-text-muted group-hover:text-white transition-colors">
                  Add more
                </span>
              </button>
            </div>
          )}

          {/* Tip */}
          {characters.length > 0 && (
            <div className="mt-12 bg-brand-purple border border-brand-purple-muted rounded-2xl p-6 flex gap-4">
              <div className="text-2xl">💡</div>
              <div>
                <h3 className="text-white font-bold mb-1">Ready to create a story?</h3>
                <p className="text-text-muted text-sm mb-3">
                  Now that you have characters, start creating your personalized storybook!
                </p>
                <Link
                  href="/create"
                  className="inline-block px-6 py-3 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors text-sm"
                >
                  Start a book
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Character Form Modal - shows when photos are uploaded */}
      <CharacterFormModal
        pendingCharacter={currentPendingCharacter}
        onUpdate={updatePending}
        onSave={savePendingCharacter}
        onCancel={removePending}
        remainingCount={remainingPendingCount}
      />

      {/* Caricature Result Modal - shows after generation completes */}
      <CaricatureResultModal
        isOpen={showCaricatureResult}
        character={caricatureResultCharacter}
        onConfirm={handleCaricatureConfirm}
        onRegenerate={handleCaricatureRegenerate}
        onClose={handleCaricatureClose}
        tokenBalance={tokenBalance}
        isRegenerating={isRegenerating}
      />

      {/* Mobile Image Picker Modal for Camera/Gallery selection */}
      {showMobileImagePicker && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
          <div className="bg-brand-purple-light rounded-t-3xl w-full max-w-md animate-slide-up">
            <div className="p-4 border-b border-brand-purple-muted">
              <div className="w-12 h-1.5 bg-brand-purple-muted rounded-full mx-auto" />
            </div>

            <div className="p-4 space-y-3">
              {/* Camera option */}
              <button
                type="button"
                onClick={() => {
                  // Click the input FIRST (while still in user gesture context)
                  // then close modal after a small delay
                  cameraInputRef.current?.click();
                  setTimeout(() => setShowMobileImagePicker(false), 100);
                }}
                className="w-full flex items-center gap-4 p-4 bg-brand-dark rounded-2xl hover:bg-brand-purple-muted transition-colors"
              >
                <div className="w-12 h-12 bg-accent-gold/20 rounded-full flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-gold">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                </div>
                <div className="text-left">
                  <p className="text-white font-bold">Take Photo</p>
                  <p className="text-text-muted text-sm">Use your camera</p>
                </div>
              </button>

              {/* Gallery option */}
              <button
                type="button"
                onClick={() => {
                  // Click the input FIRST (while still in user gesture context)
                  // then close modal after a small delay
                  fileInputRef.current?.click();
                  setTimeout(() => setShowMobileImagePicker(false), 100);
                }}
                className="w-full flex items-center gap-4 p-4 bg-brand-dark rounded-2xl hover:bg-brand-purple-muted transition-colors"
              >
                <div className="w-12 h-12 bg-accent-teal/20 rounded-full flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-teal">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                </div>
                <div className="text-left">
                  <p className="text-white font-bold">Choose from Gallery</p>
                  <p className="text-text-muted text-sm">Select an existing photo</p>
                </div>
              </button>
            </div>

            {/* Cancel button */}
            <div className="p-4 pt-0">
              <button
                type="button"
                onClick={() => setShowMobileImagePicker(false)}
                className="w-full p-4 text-text-muted font-bold rounded-2xl hover:bg-brand-dark transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>

      <Footer />
    </div>
  );
}
