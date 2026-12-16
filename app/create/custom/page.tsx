"use client";

import { useState, useEffect, useRef, Suspense, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import BookViewer from "@/components/BookViewer";
import CaricatureResultModal from "@/components/ui/CaricatureResultModal";
import CharacterFormModal, { type PendingCharacter } from "@/components/ui/CharacterFormModal";
import { createClient } from "@/lib/supabase/client";
import type { Character, IdentityProfile } from "@/lib/types";
import { showError, showSuccess } from "@/components/ui/Toast";
import type { User } from "@supabase/supabase-js";

// Reference image with ID for insertion into description
interface ReferenceImage {
  id: string;        // "#01", "#02", etc.
  url: string;       // Data URL or Supabase URL
  name: string;      // Original filename
  displayName: string; // User-editable display name
  uploadedAt: Date;
}

// Generate example text based on number of lines
function generateExampleText(lines: number): string {
  const sentences = [
    "Max found a golden key under the old tree.",
    "It sparkled brilliantly in the sunlight.",
    "His heart raced with excitement.",
    "This key must unlock something special!",
    "He looked around for a secret door.",
    "The forest seemed to whisper ancient secrets.",
    "Birds sang overhead as if cheering him on.",
    "Max knew this was the start of a great adventure.",
    "He carefully put the key in his pocket.",
    "Today was going to be the best day ever!",
  ];
  return sentences.slice(0, Math.min(lines, sentences.length)).join(" ");
}

// Text length options (kept for reference but not used in UI)
const textLengthOptions = [
  { id: "short", name: "Short", sentences: "1-2 sentences",
    example: "Max found a golden key under the old tree. It sparkled in the sunlight." },
  { id: "medium", name: "Medium", sentences: "3-4 sentences",
    example: "Max discovered a golden key hidden beneath the twisted roots of the old oak tree. The key sparkled brilliantly as he held it up to the sunlight. His heart raced with excitement as he wondered what secret door it might unlock. This was going to be the greatest adventure ever!" },
  { id: "long", name: "Long", sentences: "5-6 sentences",
    example: "Max knelt down beside the twisted roots of the ancient oak tree, his fingers brushing against something cold and metallic buried in the soil. He carefully uncovered a magnificent golden key, its surface etched with mysterious symbols that seemed to dance in the dappled sunlight. His heart pounded with excitement as he turned the key over in his hands, marveling at its weight and beauty. What secrets did this key hold? What magical door was waiting to be opened? Max knew in that moment that everything was about to change forever." }
];

// Reading age options
const readingAgeOptions = [
  { id: "toddler", name: "Toddler", ages: "2-4", desc: "Very simple words, short sentences" },
  { id: "preschool", name: "Preschool", ages: "4-6", desc: "Simple vocabulary, easy concepts" },
  { id: "early-reader", name: "Early Reader", ages: "6-8", desc: "Growing vocabulary, clear narratives" },
  { id: "chapter", name: "Chapter Book", ages: "8-10", desc: "Richer vocabulary, complex plots" },
  { id: "advanced", name: "Advanced", ages: "10+", desc: "Advanced vocabulary, mature themes" }
];

// Writing style options
const writingStyleOptions = [
  { id: "rhyming", name: "Rhyming/Poem", desc: "Musical verse with rhymes", icon: "🎵" },
  { id: "narrative", name: "Narrative", desc: "Classic storytelling prose", icon: "📖" },
  { id: "humorous", name: "Humorous", desc: "Silly jokes and playful tone", icon: "😄" },
  { id: "educational", name: "Educational", desc: "Learning embedded in story", icon: "🎓" },
  { id: "dramatic", name: "Dramatic", desc: "Exciting and suspenseful", icon: "🎭" },
  { id: "calming", name: "Calming/Bedtime", desc: "Soothing, peaceful tone", icon: "🌙" },
  { id: "adult-banter", name: "Adult Humor", desc: "Witty banter, dry wit, PG-13", icon: "🍸" },
  { id: "custom", name: "Custom Style", desc: "Describe your own style", icon: "✨" }
];

// Tone/mood options
const toneMoodOptions = [
  { id: "", name: "No preference" },
  { id: "happy", name: "Happy" },
  { id: "adventurous", name: "Adventurous" },
  { id: "calming", name: "Calming" },
  { id: "mysterious", name: "Mysterious" },
  { id: "funny", name: "Funny" }
];

// Script page - generated text content before images
interface ScriptPage {
  id: string;
  pageNumber: number;
  title: string;
  imageDescription: string;
  storyText: string;
  isApproved: boolean;
  isEditing: boolean;
  editMode: "direct" | "ai"; // Direct text editing or AI regeneration
  editFeedback: string;
  // Temporary edit values for direct editing
  editTitle: string;
  editImageDescription: string;
  editStoryText: string;
  isRegenerating: boolean;
}

type Step = "crew" | "describe" | "script" | "generate" | "edit";

const steps: { key: Step; label: string; number: number }[] = [
  { key: "crew", label: "Choose crew", number: 1 },
  { key: "describe", label: "Describe book", number: 2 },
  { key: "script", label: "Review script", number: 3 },
  { key: "generate", label: "Generate", number: 4 },
  { key: "edit", label: "Edit & refine", number: 5 },
];

// Pre-defined art styles - imported from centralized config
import { ART_STYLES_UI, getArtStyle, buildStyleInstruction, getStyleReferenceImageUrl } from "@/lib/art-styles";

const artStyles = [
  ...ART_STYLES_UI,
  { id: "custom", name: "Custom Style", desc: "Create your own style with reference images", preview: null as string | null },
];


// Token cost per page for custom stories
const TOKENS_PER_PAGE = 1;

// Max reference images = 1 per page (cover + interior pages)
const getMaxReferenceImages = (pageCount: number) => pageCount + 1; // +1 for cover

// Example description for the "Show Example" modal
const EXAMPLE_DESCRIPTION = {
  title: "Emma's Magical Garden Adventure",
  theme: "magical",
  description: `Emma discovers a hidden door in her grandmother's garden that leads to an enchanted world. The garden in #01 is the starting point - I want the magical entrance to look similar with glowing flowers and fairy lights.

In the enchanted world, Emma meets a friendly talking fox who becomes her guide. They explore crystal caves, cross rainbow bridges, and help a lost baby unicorn find its family.

The final scene should be Emma returning home at sunset, with the magical door slowly fading but leaving one glowing flower as a reminder. The sunset colors should match #02 - warm oranges and pinks.`,
  images: [
    { id: "#01", label: "Garden reference", placeholder: "/images/example-garden.jpg" },
    { id: "#02", label: "Sunset colors", placeholder: "/images/example-sunset.jpg" },
  ]
};

function CustomStoryPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const crewFromUrl = searchParams.get("crew"); // Crew IDs passed from create page
  const supabase = createClient();

  const [user, setUser] = useState<User | null>(null);
  // Start on "describe" step if crew is passed, otherwise start on "crew" step
  const [currentStep, setCurrentStep] = useState<Step>(crewFromUrl ? "describe" : "crew");
  const [loading, setLoading] = useState(true);

  // Step 1: Crew selection
  const [characters, setCharacters] = useState<Character[]>([]);
  const [selectedCharacterIds, setSelectedCharacterIds] = useState<Set<string>>(new Set());
  const [orderedCharacterIds, setOrderedCharacterIds] = useState<string[]>([]);

  // Step 2: Book description + Art style
  const [bookTitle, setBookTitle] = useState("");
  const [letAIDecideTitle, setLetAIDecideTitle] = useState(false);
  const [bookDescription, setBookDescription] = useState("");
  const [pageCount, setPageCount] = useState(5);  // Default to minimum
  const [userTokenBalance, setUserTokenBalance] = useState<number | null>(null);
  const [showExampleModal, setShowExampleModal] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [customStyleDescription, setCustomStyleDescription] = useState("");
  const [styleReferenceImages, setStyleReferenceImages] = useState<ReferenceImage[]>([]);
  const styleFileInputRef = useRef<HTMLInputElement>(null);

  // New enhanced describe step state
  const [textLinesPerPage, setTextLinesPerPage] = useState<number>(2);
  const [readingAge, setReadingAge] = useState<string>("preschool");
  const [writingStyle, setWritingStyle] = useState<string>("narrative");
  const [customWritingStyle, setCustomWritingStyle] = useState<string>("");
  const [toneMood, setToneMood] = useState<string>("");
  const [lessonMoral, setLessonMoral] = useState<string>("");
  const [includeDialogue, setIncludeDialogue] = useState<boolean>(true);
  const [avoidTopics, setAvoidTopics] = useState<string>("");
  const [showAdditionalOptions, setShowAdditionalOptions] = useState(false);

  // Step 3: Script review
  const [scriptPages, setScriptPages] = useState<ScriptPage[]>([]);
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [scriptGenerated, setScriptGenerated] = useState(false);
  // Comic book panel groupings (groups scenes into physical pages)
  const [panelGroups, setPanelGroups] = useState<Array<{
    physicalPageNumber: number;
    scriptPageNumbers: number[];
    panelCount: number;
    groupingReason?: string;
  }>>([]);
  const [physicalPageCount, setPhysicalPageCount] = useState<number | null>(null);
  // Character costumes for consistency across comic book pages
  const [characterCostumes, setCharacterCostumes] = useState<Array<{
    name: string;
    costume: string;
  }>>([]);

  // Helper to check if comic book style is selected
  const isComicBookStyle = selectedStyle?.toLowerCase().includes("comic") || false;
  const [editingTitlePageId, setEditingTitlePageId] = useState<string | null>(null);
  const [editingTitleValue, setEditingTitleValue] = useState("");
  const [scriptCountdown, setScriptCountdown] = useState(0); // 40 second countdown
  const [isRegenerating, setIsRegenerating] = useState(false); // Track if editing existing script
  const [showRegenerateConfirm, setShowRegenerateConfirm] = useState(false); // Confirmation modal

  // Step 3: Per-page image reference picker modal
  const [imagePickerPageId, setImagePickerPageId] = useState<string | null>(null);
  const pageImageInputRef = useRef<HTMLInputElement>(null);
  const pageImageCameraRef = useRef<HTMLInputElement>(null);

  // Step 4: Book creation and generation
  const [isCreatingBook, setIsCreatingBook] = useState(false);
  const [bookCreationError, setBookCreationError] = useState<string | null>(null);

  // Token insufficiency modal
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [tokenModalInfo, setTokenModalInfo] = useState<{ required: number; balance: number } | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [isRedeemingCoupon, setIsRedeemingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  // Legacy: Image generation (keeping for now but will use new flow)
  const [generatedPages, setGeneratedPages] = useState<{ page_number: number; url: string; title: string; story_text?: string }[]>([]);
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(null);
  const [currentGeneratingPage, setCurrentGeneratingPage] = useState(0);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Step 2: Reference images (embedded in describe step)
  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>([]);
  const [showReferenceDropdown, setShowReferenceDropdown] = useState(false);
  const [previewImage, setPreviewImage] = useState<ReferenceImage | null>(null);
  const [pendingUpload, setPendingUpload] = useState<{ url: string; name: string } | null>(null);
  const [pendingUploadName, setPendingUploadName] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Character card UI state (matches create page)
  const [flippedCards, setFlippedCards] = useState<Set<string>>(new Set());
  const [generatingCharacterId, setGeneratingCharacterId] = useState<string | null>(null);
  const [caricatureResultChar, setCaricatureResultChar] = useState<Character | null>(null);
  const [showCaricatureResult, setShowCaricatureResult] = useState(false);

  // New character creation
  const [pendingCharacters, setPendingCharacters] = useState<PendingCharacter[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const characterFileInputRef = useRef<HTMLInputElement>(null);
  const characterCameraInputRef = useRef<HTMLInputElement>(null);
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

  // Fetch user's token balance on mount
  useEffect(() => {
    async function fetchTokenBalance() {
      try {
        const res = await fetch("/api/tokens");
        if (res.ok) {
          const data = await res.json();
          setUserTokenBalance(data.tokens);
        }
      } catch {
        // Ignore errors - balance will just show as null
      }
    }
    fetchTokenBalance();
  }, []);

  // Save custom story state to localStorage before redirecting to tokens
  const saveStateForTokenPurchase = useCallback(() => {
    const state = {
      currentStep,
      selectedCharacterIds: Array.from(selectedCharacterIds),
      orderedCharacterIds,
      bookTitle,
      letAIDecideTitle,
      bookDescription,
      pageCount,
      selectedStyle,
      customStyleDescription,
      textLinesPerPage,
      readingAge,
      writingStyle,
      customWritingStyle,
      toneMood,
      lessonMoral,
      includeDialogue,
      avoidTopics,
      scriptGenerated,
      savedAt: Date.now(),
    };
    localStorage.setItem("customStoryState", JSON.stringify(state));
    console.log("[saveStateForTokenPurchase] Saved state:", state);
  }, [
    currentStep, selectedCharacterIds, orderedCharacterIds, bookTitle, letAIDecideTitle,
    bookDescription, pageCount, selectedStyle, customStyleDescription, textLinesPerPage,
    readingAge, writingStyle, customWritingStyle, toneMood, lessonMoral, includeDialogue,
    avoidTopics, scriptGenerated
  ]);

  // Restore state after returning from token purchase
  const restoreStateFromTokenPurchase = useCallback(() => {
    try {
      const saved = localStorage.getItem("customStoryState");
      if (!saved) return false;

      const state = JSON.parse(saved);
      // Only restore if saved within last hour
      if (Date.now() - state.savedAt > 60 * 60 * 1000) {
        localStorage.removeItem("customStoryState");
        return false;
      }

      console.log("[restoreStateFromTokenPurchase] Restoring state:", state);

      setCurrentStep(state.currentStep || "crew");
      setSelectedCharacterIds(new Set(state.selectedCharacterIds || []));
      setOrderedCharacterIds(state.orderedCharacterIds || []);
      setBookTitle(state.bookTitle || "");
      setLetAIDecideTitle(state.letAIDecideTitle || false);
      setBookDescription(state.bookDescription || "");
      setPageCount(state.pageCount || 10);
      setSelectedStyle(state.selectedStyle || null);
      setCustomStyleDescription(state.customStyleDescription || "");
      setTextLinesPerPage(state.textLinesPerPage || 2);
      setReadingAge(state.readingAge || "preschool");
      setWritingStyle(state.writingStyle || "narrative");
      setCustomWritingStyle(state.customWritingStyle || "");
      setToneMood(state.toneMood || "");
      setLessonMoral(state.lessonMoral || "");
      setIncludeDialogue(state.includeDialogue ?? true);
      setAvoidTopics(state.avoidTopics || "");
      setScriptGenerated(state.scriptGenerated || false);

      // Clear saved state after restoring
      localStorage.removeItem("customStoryState");
      return true;
    } catch (error) {
      console.error("[restoreStateFromTokenPurchase] Error:", error);
      localStorage.removeItem("customStoryState");
      return false;
    }
  }, []);

  // Check for return from token purchase
  useEffect(() => {
    const success = searchParams.get("success");
    if (success === "true") {
      // User just bought tokens, restore their state
      restoreStateFromTokenPurchase();
      // Clean URL
      router.replace("/create/custom");
    }
  }, [searchParams, router, restoreStateFromTokenPurchase]);

  // Auto-save draft to localStorage when script is generated or pages are edited
  const DRAFT_KEY = "customStoryDraft";

  const saveDraft = useCallback(() => {
    if (!scriptGenerated || scriptPages.length === 0) return;

    const draft = {
      // Basic info
      currentStep,
      selectedCharacterIds: Array.from(selectedCharacterIds),
      orderedCharacterIds,
      bookTitle,
      letAIDecideTitle,
      bookDescription,
      pageCount,
      selectedStyle,
      customStyleDescription,
      // Enhanced options
      textLinesPerPage,
      readingAge,
      writingStyle,
      customWritingStyle,
      toneMood,
      lessonMoral,
      includeDialogue,
      avoidTopics,
      // Script data (the important part!)
      scriptGenerated: true,
      scriptPages: scriptPages.map(p => ({
        id: p.id,
        pageNumber: p.pageNumber,
        title: p.title,
        imageDescription: p.imageDescription,
        storyText: p.storyText,
        isApproved: p.isApproved,
      })),
      // Reference images - URLs only (not base64, since they're now uploaded)
      referenceImages: referenceImages.map(r => ({
        id: r.id,
        url: r.url,
        name: r.name,
        displayName: r.displayName,
      })),
      // Metadata
      savedAt: Date.now(),
      version: 2, // For future migration
    };

    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      console.log("[saveDraft] Saved draft with", scriptPages.length, "pages and", referenceImages.length, "references");
    } catch (error) {
      console.warn("[saveDraft] Failed to save (localStorage full?):", error);
    }
  }, [
    currentStep, selectedCharacterIds, orderedCharacterIds, bookTitle, letAIDecideTitle,
    bookDescription, pageCount, selectedStyle, customStyleDescription, textLinesPerPage,
    readingAge, writingStyle, customWritingStyle, toneMood, lessonMoral, includeDialogue,
    avoidTopics, scriptGenerated, scriptPages, referenceImages
  ]);

  // Auto-save when script is generated or pages change
  useEffect(() => {
    if (scriptGenerated && scriptPages.length > 0) {
      saveDraft();
    }
  }, [scriptGenerated, scriptPages, referenceImages, saveDraft]);

  // Restore draft on page load
  const [draftRestored, setDraftRestored] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    if (draftRestored) return;

    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        // Check if draft is recent (within 24 hours)
        if (Date.now() - draft.savedAt < 24 * 60 * 60 * 1000) {
          setHasDraft(true);
        } else {
          localStorage.removeItem(DRAFT_KEY);
        }
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
    setDraftRestored(true);
  }, [draftRestored]);

  const restoreDraft = () => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (!saved) return;

      const draft = JSON.parse(saved);
      console.log("[restoreDraft] Restoring draft from", new Date(draft.savedAt).toLocaleString());

      // Restore basic settings
      setCurrentStep(draft.currentStep || "script");
      setSelectedCharacterIds(new Set(draft.selectedCharacterIds || []));
      setOrderedCharacterIds(draft.orderedCharacterIds || []);
      setBookTitle(draft.bookTitle || "");
      setLetAIDecideTitle(draft.letAIDecideTitle || false);
      setBookDescription(draft.bookDescription || "");
      setPageCount(draft.pageCount || 10);
      setSelectedStyle(draft.selectedStyle || null);
      setCustomStyleDescription(draft.customStyleDescription || "");
      setTextLinesPerPage(draft.textLinesPerPage || 2);
      setReadingAge(draft.readingAge || "preschool");
      setWritingStyle(draft.writingStyle || "narrative");
      setCustomWritingStyle(draft.customWritingStyle || "");
      setToneMood(draft.toneMood || "");
      setLessonMoral(draft.lessonMoral || "");
      setIncludeDialogue(draft.includeDialogue ?? true);
      setAvoidTopics(draft.avoidTopics || "");

      // Restore reference images
      if (draft.referenceImages && draft.referenceImages.length > 0) {
        setReferenceImages(draft.referenceImages.map((r: { id: string; url: string; name: string; displayName: string }) => ({
          ...r,
          uploadedAt: new Date(),
        })));
      }

      // Restore script pages
      if (draft.scriptPages && draft.scriptPages.length > 0) {
        setScriptPages(draft.scriptPages.map((p: { id: string; pageNumber: number; title: string; imageDescription: string; storyText: string; isApproved: boolean }) => ({
          ...p,
          isEditing: false,
          editMode: "direct" as const,
          editFeedback: "",
          editTitle: p.title,
          editImageDescription: p.imageDescription,
          editStoryText: p.storyText,
          isRegenerating: false,
        })));
        setScriptGenerated(true);
        setCurrentStep("script"); // Jump to script review
      }

      setHasDraft(false);
      showSuccess("Draft Restored", `Restored your work from ${new Date(draft.savedAt).toLocaleTimeString()}`);
    } catch (error) {
      console.error("[restoreDraft] Error:", error);
      localStorage.removeItem(DRAFT_KEY);
    }
  };

  const discardDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setHasDraft(false);
  };

  // Auth check and character fetch
  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      if (user) {
        // Fetch characters
        const res = await fetch("/api/characters");
        if (res.ok) {
          const data = await res.json();
          const chars = data.characters || [];
          setCharacters(chars);

          // Restore crew selection from URL params (when coming from create page)
          if (crewFromUrl) {
            const crewIds = crewFromUrl.split(",").filter((id: string) => id.trim());
            // Only select characters that actually exist
            const validIds = crewIds.filter((id: string) => chars.some((c: Character) => c.id === id));
            setSelectedCharacterIds(new Set(validIds));
            setOrderedCharacterIds(validIds);
          }
        }
      }
      setLoading(false);
    }
    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        const res = await fetch("/api/characters");
        if (res.ok) {
          const data = await res.json();
          setCharacters(data.characters || []);
        }
      } else {
        setCharacters([]);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth, crewFromUrl]);

  const currentStepIndex = steps.findIndex((s) => s.key === currentStep);

  const toggleCharacterSelection = (id: string) => {
    setSelectedCharacterIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setOrderedCharacterIds((order) => order.filter((cid) => cid !== id));
      } else {
        if (next.size >= 5) return prev;
        next.add(id);
        setOrderedCharacterIds((order) => [...order, id]);
      }
      return next;
    });
  };

  // Move character up in order
  const moveCharacterUp = (id: string) => {
    setOrderedCharacterIds((prev) => {
      const index = prev.indexOf(id);
      if (index <= 0) return prev;
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  };

  // Move character down in order
  const moveCharacterDown = (id: string) => {
    setOrderedCharacterIds((prev) => {
      const index = prev.indexOf(id);
      if (index < 0 || index >= prev.length - 1) return prev;
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  };

  // Handle file selection for new character
  const handleCharacterFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const newPending: PendingCharacter = {
          id: `pending-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          name: "",
          photoBase64: dataUrl,
          characterType: "person",
          petType: "",
          customType: "",
          age: null,
          height_cm: null,
          sex: null,
          saving: false,
          consentGiven: false,
          consentType: null,
        };
        setPendingCharacters((prev) => [...prev, newPending]);
      };
      reader.readAsDataURL(file);
    });

    if (characterFileInputRef.current) {
      characterFileInputRef.current.value = "";
    }
  }, []);

  // Handle file drop for new character
  const handleCharacterFileDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);

    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/")
    );
    if (files.length === 0) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const newPending: PendingCharacter = {
          id: `pending-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
          name: "",
          photoBase64: dataUrl,
          characterType: "person",
          petType: "",
          customType: "",
          age: null,
          height_cm: null,
          sex: null,
          saving: false,
          consentGiven: false,
          consentType: null,
        };
        setPendingCharacters((prev) => [...prev, newPending]);
      };
      reader.readAsDataURL(file);
    });
  }, []);

  // Update pending character
  const updatePendingCharacter = (id: string, updates: Partial<PendingCharacter>) => {
    setPendingCharacters((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
  };

  // Save pending character to database
  const savePendingCharacter = async (pending: PendingCharacter) => {
    if (!pending || !pending.name.trim()) return;

    console.log("[savePendingCharacter] Starting save for:", pending.name);

    // Set saving state
    updatePendingCharacter(pending.id, { saving: true });

    try {
      console.log("[savePendingCharacter] Sending API request...");
      const res = await fetch("/api/characters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: pending.name.trim(),
          photoBase64: pending.photoBase64,
          characterType: pending.characterType,
          petType: pending.petType || null,
          age: pending.age,
          height_cm: pending.height_cm,
          sex: pending.sex,
          consentGiven: pending.consentGiven,
          consentType: pending.consentType,
        }),
      });

      console.log("[savePendingCharacter] API response status:", res.status);

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error("[savePendingCharacter] API error:", errorData);
        throw new Error(errorData.error || "Failed to create character");
      }

      const { character } = await res.json();
      console.log("[savePendingCharacter] Character created:", character.id);

      // Add to characters list
      setCharacters((prev) => [...prev, character]);

      // Remove from pending - this should close the modal
      setPendingCharacters((prev) => prev.filter((p) => p.id !== pending.id));
      console.log("[savePendingCharacter] Removed from pending, starting caricature generation...");

      // Auto-generate caricature
      setGeneratingCharacterId(character.id);
      try {
        const genRes = await fetch(`/api/characters/${character.id}/generate`, {
          method: "POST",
        });
        console.log("[savePendingCharacter] Generate response status:", genRes.status);
        if (genRes.ok) {
          const { character: updatedChar } = await genRes.json();
          setCharacters((prev) =>
            prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
          );
          console.log("[savePendingCharacter] Caricature generated successfully");
        } else {
          const errorData = await genRes.json().catch(() => ({}));
          console.error("[savePendingCharacter] Generate error:", errorData);
        }
      } finally {
        setGeneratingCharacterId(null);
      }
    } catch (error) {
      console.error("[savePendingCharacter] Error:", error);
      // Reset saving state so user can try again
      updatePendingCharacter(pending.id, { saving: false });
      showError("Failed to create character", error instanceof Error ? error.message : "Unknown error");
    }
  };

  // Cancel pending character
  const cancelPendingCharacter = (id: string) => {
    setPendingCharacters((prev) => prev.filter((p) => p.id !== id));
  };

  // Get current pending character for modal
  const currentPendingCharacter = pendingCharacters[0] || null;
  const remainingPendingCount = pendingCharacters.length - 1;

  // Toggle card flip (show original vs caricature)
  const toggleFlip = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFlippedCards((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Delete a character
  const deleteCharacter = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Delete this character?")) return;

    try {
      const res = await fetch(`/api/characters/${id}`, { method: "DELETE" });
      if (res.ok) {
        setCharacters((prev) => prev.filter((c) => c.id !== id));
        setSelectedCharacterIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } else {
        showError("Delete Failed", "Could not delete character. Please try again.");
      }
    } catch (error) {
      console.error("Failed to delete character:", error);
      showError("Delete Failed", "Could not delete character. Please try again.");
    }
  };

  // Open caricature result modal to edit/regenerate
  const openCaricatureResult = (char: Character, e: React.MouseEvent) => {
    e.stopPropagation();
    setCaricatureResultChar(char);
    setShowCaricatureResult(true);
  };

  // Handle caricature regeneration from modal
  const handleCaricatureRegenerate = useCallback(async (
    editedProfile: IdentityProfile,
    feedback?: string
  ) => {
    if (!caricatureResultChar) return;
    const charId = caricatureResultChar.id;

    console.log("[handleCaricatureRegenerate] Starting regeneration for:", caricatureResultChar.name);
    console.log("[handleCaricatureRegenerate] Profile:", JSON.stringify(editedProfile));
    console.log("[handleCaricatureRegenerate] Feedback:", feedback || "none");

    setGeneratingCharacterId(charId);
    setShowCaricatureResult(false);

    try {
      // Update identity profile in database
      console.log("[handleCaricatureRegenerate] Saving profile to database...");
      const patchRes = await fetch(`/api/characters/${charId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identity_profile: editedProfile,
          identity_confirmed: true,
        }),
      });
      if (!patchRes.ok) {
        console.error("[handleCaricatureRegenerate] Failed to save identity profile");
      } else {
        console.log("[handleCaricatureRegenerate] Profile saved successfully");
      }

      // Regenerate caricature - pass profile and feedback directly
      console.log("[handleCaricatureRegenerate] Calling generate API...");
      const res = await fetch(`/api/characters/${charId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identityProfile: editedProfile, // Pass directly to ensure it's used
          feedback, // Custom feedback from user
        }),
      });

      if (!res.ok) throw new Error("Failed to regenerate");

      // Refresh characters
      const charRes = await fetch("/api/characters");
      if (charRes.ok) {
        const data = await charRes.json();
        setCharacters(data.characters || []);
      }
    } catch (err) {
      console.error("[handleCaricatureRegenerate] Failed to regenerate:", err);
      showError("Regeneration Failed", err instanceof Error ? err.message : "Could not regenerate illustration. Please try again.");
    } finally {
      setGeneratingCharacterId(null);
    }
  }, [caricatureResultChar]);

  // Handle caricature confirm (no changes)
  const handleCaricatureConfirm = useCallback(() => {
    setShowCaricatureResult(false);
    setCaricatureResultChar(null);
  }, []);

  // Generate caricature for a character that doesn't have one yet
  const generateCharacterCaricature = useCallback(async (charId: string) => {
    console.log("[generateCharacterCaricature] Starting for:", charId);
    setGeneratingCharacterId(charId);

    // Update local state to show generating
    setCharacters((prev) =>
      prev.map((c) => (c.id === charId ? { ...c, generation_status: "generating" } : c))
    );

    try {
      const res = await fetch(`/api/characters/${charId}/generate`, {
        method: "POST",
      });
      console.log("[generateCharacterCaricature] Response status:", res.status);

      if (res.ok) {
        const { character: updatedChar } = await res.json();
        setCharacters((prev) =>
          prev.map((c) => (c.id === updatedChar.id ? updatedChar : c))
        );
        console.log("[generateCharacterCaricature] Caricature generated successfully");
        // Open the result modal to show the caricature
        setCaricatureResultChar(updatedChar);
        setShowCaricatureResult(true);
      } else {
        const errorData = await res.json();
        const errorMsg = errorData.error || errorData.message || "Unknown error";
        console.error("[generateCharacterCaricature] Error:", errorMsg);
        showError("Generation Failed", errorMsg);
        setCharacters((prev) =>
          prev.map((c) => (c.id === charId ? { ...c, generation_status: "failed" } : c))
        );
      }
    } catch (error) {
      console.error("[generateCharacterCaricature] Failed:", error);
      showError("Generation Failed", error instanceof Error ? error.message : "Could not generate illustration. Please try again.");
      setCharacters((prev) =>
        prev.map((c) => (c.id === charId ? { ...c, generation_status: "failed" } : c))
      );
    } finally {
      setGeneratingCharacterId(null);
    }
  }, []);

  const canProceed = () => {
    switch (currentStep) {
      case "crew":
        return selectedCharacterIds.size > 0;
      case "describe":
        // Need title (or AI decides), style, and if custom style/writing then description
        const titleValid = letAIDecideTitle || bookTitle.trim() !== "";
        const styleValid = selectedStyle !== null && (selectedStyle !== "custom" || customStyleDescription.trim() !== "");
        const writingStyleValid = writingStyle !== "custom" || customWritingStyle.trim() !== "";
        return titleValid && styleValid && writingStyleValid;
      case "script":
        // All pages must be approved to proceed
        return scriptGenerated && scriptPages.length > 0 && scriptPages.every(p => p.isApproved);
      default:
        return false;
    }
  };

  // Get message explaining what's needed to continue
  const getBlockingMessage = (): string | null => {
    if (canProceed()) return null;

    switch (currentStep) {
      case "crew":
        return "Select at least one character to continue";
      case "describe": {
        const issues: string[] = [];
        if (!letAIDecideTitle && !bookTitle.trim()) {
          issues.push("enter a book title (or check 'Let AI decide')");
        }
        if (!selectedStyle) {
          issues.push("select an art style");
        } else if (selectedStyle === "custom" && !customStyleDescription.trim()) {
          issues.push("describe your custom art style");
        }
        if (writingStyle === "custom" && !customWritingStyle.trim()) {
          issues.push("describe your custom writing style");
        }
        return issues.length > 0 ? `Please ${issues.join(" and ")}` : null;
      }
      case "script": {
        if (!scriptGenerated) {
          return null; // The generate button is obvious
        }
        const unapproved = scriptPages.filter(p => !p.isApproved).length;
        if (unapproved > 0) {
          return `Approve all ${unapproved} remaining page(s) to continue`;
        }
        return null;
      }
      default:
        return null;
    }
  };

  // Check coherence (now just returns warnings for display, doesn't block)
  const getCoherenceWarnings = (): string[] => {
    const warnings: string[] = [];
    const selectedChars = getSelectedCharactersInOrder();

    // Check for characters without photos
    const charsWithoutPhotos = selectedChars.filter(
      c => !c.generated_image_url && !c.original_photo_url
    );
    if (charsWithoutPhotos.length > 0) {
      warnings.push(
        `${charsWithoutPhotos.length} character(s) without photos: ${charsWithoutPhotos.map(c => c.name).join(", ")}`
      );
    }

    // Check for characters without caricatures (original photo only)
    const charsWithoutCaricature = selectedChars.filter(
      c => c.original_photo_url && !c.generated_image_url
    );
    if (charsWithoutCaricature.length > 0) {
      warnings.push(
        `${charsWithoutCaricature.length} character(s) without caricatures: ${charsWithoutCaricature.map(c => c.name).join(", ")}`
      );
    }

    // Check if description is too short
    if (bookDescription.trim().length < 50) {
      warnings.push("Story description is short - add more detail for better results");
    }

    // Check for unmatched reference IDs in description
    const refMatches = bookDescription.match(/#\d{2}/g) || [];
    const unmatchedRefs = refMatches.filter(
      ref => !referenceImages.some(img => img.id === ref)
    );
    if (unmatchedRefs.length > 0) {
      warnings.push(`References ${unmatchedRefs.join(", ")} not found in uploaded images`);
    }

    return warnings;
  };

  // Handle "Edit Entire Script" button - go back to describe step
  const handleEditScript = () => {
    setIsRegenerating(true);
    setCurrentStep("describe");
  };

  // Handle regeneration confirmation
  const confirmRegeneration = async () => {
    setShowRegenerateConfirm(false);
    await generateScript(true); // Pass true to skip confirmation (already confirmed)
  };

  // Generate initial script from AI with countdown
  const generateScript = async (skipConfirmation = false) => {
    // If regenerating and not yet confirmed, show confirmation modal
    if (isRegenerating && !skipConfirmation) {
      setShowRegenerateConfirm(true);
      return;
    }

    // Start countdown (40 seconds for script generation)
    setScriptCountdown(40);
    setIsGeneratingScript(true);

    // Countdown timer
    const countdownInterval = setInterval(() => {
      setScriptCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    try {
      // Get the full art style data if not custom
      const artStyleData = selectedStyle && selectedStyle !== "custom" ? getArtStyle(selectedStyle) : null;

      // Build reference images data for the API
      const referenceImagesData = referenceImages.map(ref => ({
        id: ref.id,
        displayName: ref.displayName || ref.name,
      }));

      // Build crew reference data
      const crewReferences = getSelectedCharactersInOrder().map((char, idx) => ({
        id: `#${String(idx + 1).padStart(2, "0")}`,
        name: char.name,
        type: "crew",
      }));

      const response = await fetch("/api/custom-story/generate-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: letAIDecideTitle ? "" : bookTitle,
          description: bookDescription,
          pageCount,
          artStyle: selectedStyle,
          artStyleData: artStyleData ? {
            id: artStyleData.id,
            display_name: artStyleData.display_name,
            master_style_prompt: artStyleData.master_style_prompt,
            negative_prompt: artStyleData.negative_prompt,
            reference_image_url: getStyleReferenceImageUrl(artStyleData),
          } : null,
          customStyleDescription: selectedStyle === "custom" ? customStyleDescription : undefined,
          characterIds: orderedCharacterIds,
          letAIDecideTitle,
          // Reference images mentioned in description
          referenceImages: referenceImagesData,
          crewReferences,
          // New enhanced parameters
          textLength: textLinesPerPage,
          readingAge,
          writingStyle,
          customWritingStyle: writingStyle === "custom" ? customWritingStyle : undefined,
          toneMood: toneMood || undefined,
          lessonMoral: lessonMoral.trim() || undefined,
          includeDialogue,
          avoidTopics: avoidTopics.trim() || undefined,
          // Regeneration flag - costs 1 token
          regenerate: isRegenerating,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to generate script");
      }

      const data = await response.json();
      const generatedPages: ScriptPage[] = data.pages.map((p: { pageNumber: number; title: string; imageDescription: string; storyText: string }) => ({
        id: `page-${p.pageNumber}`,
        pageNumber: p.pageNumber,
        title: p.title,
        imageDescription: p.imageDescription,
        storyText: p.storyText,
        isApproved: false,
        isEditing: false,
        editMode: "direct" as const,
        editFeedback: "",
        editTitle: p.title,
        editImageDescription: p.imageDescription,
        editStoryText: p.storyText,
        isRegenerating: false,
      }));

      // If AI decided the title, update the book title from cover page
      if (letAIDecideTitle && data.pages.length > 0) {
        const coverPage = data.pages.find((p: { pageNumber: number; title: string }) => p.pageNumber === 0);
        if (coverPage?.title) {
          setBookTitle(coverPage.title);
        }
      }

      setScriptPages(generatedPages);
      setScriptGenerated(true);
      setIsRegenerating(false); // Reset after successful generation
      setCurrentStep("script"); // Go to script step after generation

      // Store comic book panel groupings if present
      if (data.panelGroups && Array.isArray(data.panelGroups)) {
        setPanelGroups(data.panelGroups);
        setPhysicalPageCount(data.physicalPageCount || data.panelGroups.length);
        console.log(`[generateScript] Comic book: ${generatedPages.length} scenes -> ${data.panelGroups.length} physical pages`);
      } else {
        setPanelGroups([]);
        setPhysicalPageCount(null);
      }

      // Store character costumes for comic book consistency
      if (data.characterCostumes && Array.isArray(data.characterCostumes)) {
        setCharacterCostumes(data.characterCostumes);
        console.log(`[generateScript] Character costumes: ${data.characterCostumes.map((c: { name: string }) => c.name).join(", ")}`);
      } else {
        setCharacterCostumes([]);
      }
    } catch (error) {
      console.error("Failed to generate script:", error);
      showError("Script Generation Failed", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setIsGeneratingScript(false);
    }
  };

  // Toggle page approval
  const togglePageApproval = (pageId: string) => {
    setScriptPages(prev => prev.map(p =>
      p.id === pageId ? { ...p, isApproved: !p.isApproved } : p
    ));
  };

  // Approve all pages
  const approveAllPages = () => {
    setScriptPages(prev => prev.map(p => ({ ...p, isApproved: true })));
  };

  // Start editing a page
  const startEditingPage = (pageId: string) => {
    setScriptPages(prev => prev.map(p =>
      p.id === pageId ? {
        ...p,
        isEditing: true,
        editMode: "direct",
        editTitle: p.title,
        editImageDescription: p.imageDescription,
        editStoryText: p.storyText,
        editFeedback: "",
      } : p
    ));
  };

  // Cancel editing a page
  const cancelEditingPage = (pageId: string) => {
    setScriptPages(prev => prev.map(p =>
      p.id === pageId ? {
        ...p,
        isEditing: false,
        editFeedback: "",
        editTitle: p.title,
        editImageDescription: p.imageDescription,
        editStoryText: p.storyText,
      } : p
    ));
  };

  // Toggle between direct and AI edit modes
  const toggleEditMode = (pageId: string) => {
    setScriptPages(prev => prev.map(p =>
      p.id === pageId ? {
        ...p,
        editMode: p.editMode === "direct" ? "ai" : "direct"
      } : p
    ));
  };

  // Update edit feedback for a page (AI mode)
  const updateEditFeedback = (pageId: string, feedback: string) => {
    setScriptPages(prev => prev.map(p =>
      p.id === pageId ? { ...p, editFeedback: feedback } : p
    ));
  };

  // Update direct edit fields
  const updateEditField = (pageId: string, field: "editTitle" | "editImageDescription" | "editStoryText", value: string) => {
    setScriptPages(prev => prev.map(p =>
      p.id === pageId ? { ...p, [field]: value } : p
    ));
  };

  // Save direct edits
  const saveDirectEdits = (pageId: string) => {
    setScriptPages(prev => prev.map(p =>
      p.id === pageId ? {
        ...p,
        title: p.editTitle,
        imageDescription: p.editImageDescription,
        storyText: p.editStoryText,
        isEditing: false,
        isApproved: false, // Reset approval after edit
      } : p
    ));
  };

  // Start inline title editing
  const startInlineTitleEdit = (pageId: string, currentTitle: string) => {
    setEditingTitlePageId(pageId);
    setEditingTitleValue(currentTitle);
  };

  // Save inline title edit
  const saveInlineTitleEdit = (pageId: string) => {
    if (editingTitleValue.trim()) {
      setScriptPages(prev => prev.map(p =>
        p.id === pageId ? {
          ...p,
          title: editingTitleValue.trim(),
          editTitle: editingTitleValue.trim(),
          isApproved: false, // Reset approval after title change
        } : p
      ));
    }
    setEditingTitlePageId(null);
    setEditingTitleValue("");
  };

  // Cancel inline title edit
  const cancelInlineTitleEdit = () => {
    setEditingTitlePageId(null);
    setEditingTitleValue("");
  };

  // Regenerate a single page with feedback
  const regeneratePage = async (pageId: string) => {
    const page = scriptPages.find(p => p.id === pageId);
    if (!page || !page.editFeedback.trim()) return;

    setScriptPages(prev => prev.map(p =>
      p.id === pageId ? { ...p, isRegenerating: true } : p
    ));

    try {
      const response = await fetch("/api/custom-story/regenerate-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPage: {
            pageNumber: page.pageNumber,
            title: page.title,
            imageDescription: page.imageDescription,
            storyText: page.storyText,
          },
          feedback: page.editFeedback,
          bookTitle,
          artStyle: selectedStyle,
          characterIds: orderedCharacterIds,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to regenerate page");
      }

      const data = await response.json();
      const updatedPage = data.page;

      setScriptPages(prev => prev.map(p =>
        p.id === pageId ? {
          ...p,
          title: updatedPage.title,
          imageDescription: updatedPage.imageDescription,
          storyText: updatedPage.storyText,
          isRegenerating: false,
          isEditing: false,
          editFeedback: "",
          isApproved: false, // Reset approval after edit
        } : p
      ));
    } catch (error) {
      console.error("Failed to regenerate page:", error);
      showError("Page Regeneration Failed", error instanceof Error ? error.message : "Please try again.");
      setScriptPages(prev => prev.map(p =>
        p.id === pageId ? { ...p, isRegenerating: false } : p
      ));
    }
  };

  // Delete a page
  const deletePage = (pageId: string) => {
    setScriptPages(prev => {
      const filtered = prev.filter(p => p.id !== pageId);
      // Renumber remaining pages
      return filtered.map((p, index) => ({
        ...p,
        pageNumber: index,
        title: index === 0 ? p.title : `Chapter ${index}`,
      }));
    });
  };

  // Move page up
  const movePageUp = (pageId: string) => {
    setScriptPages(prev => {
      const index = prev.findIndex(p => p.id === pageId);
      if (index <= 1) return prev; // Can't move cover or first chapter up
      const newPages = [...prev];
      [newPages[index - 1], newPages[index]] = [newPages[index], newPages[index - 1]];
      // Renumber
      return newPages.map((p, i) => ({
        ...p,
        pageNumber: i,
        title: i === 0 ? p.title : `Chapter ${i}`,
      }));
    });
  };

  // Move page down
  const movePageDown = (pageId: string) => {
    setScriptPages(prev => {
      const index = prev.findIndex(p => p.id === pageId);
      if (index <= 0 || index >= prev.length - 1) return prev; // Can't move cover or last page down
      const newPages = [...prev];
      [newPages[index], newPages[index + 1]] = [newPages[index + 1], newPages[index]];
      // Renumber
      return newPages.map((p, i) => ({
        ...p,
        pageNumber: i,
        title: i === 0 ? p.title : `Chapter ${i}`,
      }));
    });
  };

  // Add image reference to a page's imageDescription
  const addImageReferenceToPage = (pageId: string, refId: string) => {
    console.log("[addImageReferenceToPage] Adding ref:", refId, "to page:", pageId);
    setScriptPages(prev => {
      const updated = prev.map(p => {
        if (p.id !== pageId) return p;
        // Check if already referenced
        if (p.imageDescription.includes(refId)) {
          console.log("[addImageReferenceToPage] Ref already exists in page");
          return p;
        }
        // Add reference at the end of imageDescription
        const newDescription = p.imageDescription.trim() + ` Use reference image ${refId}.`;
        console.log("[addImageReferenceToPage] Updated imageDescription:", newDescription);
        return { ...p, imageDescription: newDescription };
      });
      return updated;
    });
    setImagePickerPageId(null);
  };

  // Remove image reference from a page's imageDescription
  const removeImageReferenceFromPage = (pageId: string, refId: string) => {
    setScriptPages(prev => prev.map(p => {
      if (p.id !== pageId) return p;
      // Remove all occurrences of this reference
      let newDescription = p.imageDescription;
      // Remove patterns like "Use reference image #01." or just "#01"
      newDescription = newDescription.replace(new RegExp(`\\s*Use reference image ${refId.replace('#', '\\#')}\\.?`, 'gi'), '');
      newDescription = newDescription.replace(new RegExp(`\\s*${refId.replace('#', '\\#')}`, 'gi'), '');
      return { ...p, imageDescription: newDescription.trim() };
    }));
  };

  // Handle upload from page image picker
  const handlePageImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !imagePickerPageId) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      // Show naming modal with filename as default description
      setPendingUpload({ url: dataUrl, name: file.name });
      setPendingUploadName(getDescriptionFromFilename(file.name));
    };
    reader.readAsDataURL(file);
  };

  // Confirm upload from page picker - adds to references and to the page
  const confirmPageImageUpload = async () => {
    if (!pendingUpload || !imagePickerPageId || !user) return;

    // Check if at limit
    const maxImages = getMaxReferenceImages(pageCount);
    if (referenceImages.length >= maxImages) {
      showError(
        `You can add up to ${maxImages} reference images for a ${pageCount + 1}-page book (1 per page). Increase your page count to add more images.`
      );
      setPendingUpload(null);
      setPendingUploadName("");
      return;
    }

    setUploadingRef(true);

    try {
      // Find next available ID
      const existingNumbers = referenceImages.map(r => parseInt(r.id.replace("#", "")));
      let nextNum = 1;
      while (existingNumbers.includes(nextNum)) nextNum++;
      const nextId = `#${String(nextNum).padStart(2, '0')}`;

      const newRef: ReferenceImage = {
        id: nextId,
        url: pendingUpload.url,
        name: pendingUpload.name,
        displayName: pendingUploadName.trim() || getDescriptionFromFilename(pendingUpload.name),
        uploadedAt: new Date(),
      };

      // Upload to Supabase immediately
      const uploadedRef = await uploadReferenceImage(newRef);
      console.log("[confirmPageImageUpload] Uploaded to Supabase:", nextId);

      setReferenceImages(prev => [...prev, uploadedRef]);

      // Add to the page
      addImageReferenceToPage(imagePickerPageId, nextId);

      setPendingUpload(null);
      setPendingUploadName("");
    } catch (error) {
      console.error("[confirmPageImageUpload] Upload failed:", error);
      showError("Upload Failed", "Could not upload image. Please try again.");
    } finally {
      setUploadingRef(false);
    }
  };

  // Get image references in a page
  const getPageImageReferences = (pageId: string): ReferenceImage[] => {
    const page = scriptPages.find(p => p.id === pageId);
    if (!page) {
      console.log("[getPageImageReferences] Page not found:", pageId);
      return [];
    }
    const matched = referenceImages.filter(ref => page.imageDescription.includes(ref.id));
    if (referenceImages.length > 0) {
      console.log("[getPageImageReferences] Page:", pageId, "Description:", page.imageDescription.substring(0, 100));
      console.log("[getPageImageReferences] Available refs:", referenceImages.map(r => r.id));
      console.log("[getPageImageReferences] Matched refs:", matched.map(r => r.id));
    }
    return matched;
  };

  // Get available images (not yet in this page)
  const getAvailableImagesForPage = (pageId: string): ReferenceImage[] => {
    const page = scriptPages.find(p => p.id === pageId);
    if (!page) return referenceImages;
    return referenceImages.filter(ref => !page.imageDescription.includes(ref.id));
  };

  // Calculate token cost for the book
  const calculateTokenCost = () => {
    // Cover (1) + interior pages
    return 1 + (pageCount * TOKENS_PER_PAGE);
  };

  // Generate images for the book
  const generateImages = async () => {
    console.log("[generateImages] Starting book generation...");
    console.log("[generateImages] Book title:", bookTitle);
    console.log("[generateImages] Art style:", selectedStyle);
    console.log("[generateImages] Character IDs:", orderedCharacterIds);
    console.log("[generateImages] Script pages:", scriptPages.length);

    setIsGeneratingImages(true);
    setGenerationStartTime(Date.now());
    setGenerationError(null);
    setGeneratedPages([]);
    setCurrentGeneratingPage(0);

    const totalPages = scriptPages.length;
    console.log("[generateImages] Total pages to generate:", totalPages);

    try {
      // Generate images one at a time for progress tracking
      for (let i = 0; i < scriptPages.length; i++) {
        const page = scriptPages[i];
        const pageStartTime = Date.now();
        console.log(`[generateImages] Starting page ${i + 1}/${totalPages} (page ${page.pageNumber}): ${page.title}`);
        console.log(`[generateImages] Image description:`, page.imageDescription.substring(0, 100) + "...");

        setCurrentGeneratingPage(page.pageNumber);
        setGenerationProgress(Math.round((i / totalPages) * 100));

        const requestBody = {
          pageNumber: page.pageNumber,
          title: page.title,
          imageDescription: page.imageDescription,
          storyText: page.storyText,
          artStyle: selectedStyle,
          customStyleDescription: selectedStyle === "custom" ? customStyleDescription : undefined,
          characterIds: orderedCharacterIds,
          bookTitle,
        };
        console.log(`[generateImages] Request body:`, JSON.stringify(requestBody, null, 2));

        const response = await fetch("/api/custom-story/generate-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });

        const pageEndTime = Date.now();
        const pageDuration = (pageEndTime - pageStartTime) / 1000;

        if (!response.ok) {
          const error = await response.json();
          console.error(`[generateImages] Page ${page.pageNumber} FAILED after ${pageDuration}s:`, error);
          throw new Error(error.error || `Failed to generate image for page ${page.pageNumber}`);
        }

        const data = await response.json();
        console.log(`[generateImages] Page ${page.pageNumber} completed in ${pageDuration}s. Image URL:`, data.imageUrl?.substring(0, 50) + "...");

        setGeneratedPages(prev => [...prev, {
          page_number: page.pageNumber,
          url: data.imageUrl,
          title: page.title,
          story_text: page.storyText,
        }]);
      }

      const totalDuration = (Date.now() - (generationStartTime || Date.now())) / 1000;
      console.log(`[generateImages] All ${totalPages} pages generated successfully in ${totalDuration}s`);
      setGenerationProgress(100);
    } catch (error) {
      console.error("[generateImages] Generation failed:", error);
      setGenerationError(error instanceof Error ? error.message : "Failed to generate images");
    } finally {
      setIsGeneratingImages(false);
      console.log("[generateImages] Generation process ended");
    }
  };

  // Upload a single reference image directly to Supabase storage (bypasses Vercel body limit)
  const uploadReferenceImage = async (ref: ReferenceImage): Promise<ReferenceImage> => {
    // If already a storage URL (not base64), return as-is
    if (!ref.url.startsWith("data:")) {
      return ref;
    }

    if (!user) {
      throw new Error("Must be logged in to upload images");
    }

    // Parse base64 data URL
    const matches = ref.url.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches) {
      throw new Error(`Invalid image format for: ${ref.displayName || ref.name}`);
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const fileExt = mimeType.split("/")[1] || "jpg";

    // Convert base64 to Blob
    const byteCharacters = atob(base64Data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: mimeType });

    // Upload directly to Supabase storage
    const fileName = `${user.id}/references/${crypto.randomUUID()}.${fileExt}`;
    const { error: uploadError } = await supabase.storage
      .from("photos")
      .upload(fileName, blob, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadError) {
      console.error("[uploadReferenceImage] Upload error:", uploadError);
      throw new Error(`Failed to upload reference image: ${ref.displayName || ref.name}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage.from("photos").getPublicUrl(fileName);

    return {
      ...ref,
      url: publicUrl, // Replace base64 with storage URL
    };
  };

  // Create book record and start generation (new flow - redirects to My Books)
  const createBookAndGenerate = async () => {
    setIsCreatingBook(true);
    setBookCreationError(null);

    try {
      console.log("[createBookAndGenerate] Creating book...");

      // Upload reference images to storage first (to avoid body size limits)
      console.log("[createBookAndGenerate] Uploading reference images...");
      const uploadedReferences = await Promise.all(
        referenceImages.map(uploadReferenceImage)
      );
      console.log("[createBookAndGenerate] Uploaded", uploadedReferences.length, "reference images");

      // Get the full art style data for image generation
      const artStyleData = selectedStyle && selectedStyle !== "custom" ? getArtStyle(selectedStyle) : null;

      const response = await fetch("/api/custom-story/create-book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookTitle,
          artStyle: selectedStyle,
          artStyleData: artStyleData ? {
            id: artStyleData.id,
            display_name: artStyleData.display_name,
            master_style_prompt: artStyleData.master_style_prompt,
            negative_prompt: artStyleData.negative_prompt,
            character_design: artStyleData.character_design,
            rendering: artStyleData.rendering,
            colour_palette: artStyleData.colour_palette,
            lighting: artStyleData.lighting,
            environment_design: artStyleData.environment_design,
            reference_image_url: getStyleReferenceImageUrl(artStyleData),
          } : null,
          customStyleDescription: selectedStyle === "custom" ? customStyleDescription : undefined,
          storyDescription: bookDescription,
          script: scriptPages.map(p => ({
            pageNumber: p.pageNumber,
            title: p.title,
            imageDescription: p.imageDescription,
            storyText: p.storyText,
          })),
          referenceImages: uploadedReferences.map(r => ({
            id: r.id,
            url: r.url,
            name: r.name,
            displayName: r.displayName,
          })),
          characterIds: orderedCharacterIds,
          // Comic book panel groupings
          panelGroups: panelGroups.length > 0 ? panelGroups : undefined,
          physicalPageCount: physicalPageCount || undefined,
          // Character costumes for consistency
          characterCostumes: characterCostumes.length > 0 ? characterCostumes : undefined,
        }),
      });

      if (!response.ok) {
        const data = await response.json();

        // Check for insufficient tokens (402 status)
        if (response.status === 402 && data.required && data.balance !== undefined) {
          setTokenModalInfo({ required: data.required, balance: data.balance });
          setShowTokenModal(true);
          setCouponError(null);
          setCouponSuccess(null);
          setCouponCode("");
          return; // Don't throw, just show the modal
        }

        throw new Error(data.error || data.message || "Failed to create book");
      }

      const data = await response.json();
      console.log("[createBookAndGenerate] Book created:", data);

      // Clear any saved drafts before navigating away
      localStorage.removeItem(DRAFT_KEY);
      localStorage.removeItem("customStoryState");

      // Redirect to My Books page where user can see generation progress
      // Use replace to prevent back-button returning to this page mid-generation
      const newBookId = data.book?.id || data.bookId;
      router.replace(newBookId ? `/books?new=${newBookId}` : "/books");
      // Don't reset isCreatingBook - we're navigating away
      return;
    } catch (error) {
      console.error("[createBookAndGenerate] Error:", error);
      setBookCreationError(error instanceof Error ? error.message : "Failed to create book");
      setIsCreatingBook(false);
    }
  };

  // Redeem a coupon code
  const redeemCoupon = async () => {
    if (!couponCode.trim()) return;

    setIsRedeemingCoupon(true);
    setCouponError(null);
    setCouponSuccess(null);

    try {
      const response = await fetch("/api/tokens/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setCouponError(data.error || "Failed to redeem coupon");
        return;
      }

      setCouponSuccess(`Added ${data.tokensAdded} tokens! New balance: ${data.newBalance}`);

      // Update the token modal info with new balance
      if (tokenModalInfo) {
        setTokenModalInfo({ ...tokenModalInfo, balance: data.newBalance });
      }

      // If they now have enough tokens, auto-close after a moment
      if (tokenModalInfo && data.newBalance >= tokenModalInfo.required) {
        setTimeout(() => {
          setShowTokenModal(false);
          setCouponCode("");
          setCouponError(null);
          setCouponSuccess(null);
        }, 1500);
      }
    } catch (error) {
      setCouponError("Failed to redeem coupon. Please try again.");
    } finally {
      setIsRedeemingCoupon(false);
    }
  };

  const nextStep = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex].key);
      // Scroll to top on mobile
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const prevStep = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex].key);
      // Scroll to top on mobile
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Build URL for switching to premade adventures (preserving crew)
  const getPremadeAdventureUrl = () => {
    if (orderedCharacterIds.length > 0) {
      return `/create?crew=${orderedCharacterIds.join(",")}`;
    }
    return "/create";
  };

  // Get selected characters in order
  const getSelectedCharactersInOrder = () => {
    return orderedCharacterIds
      .map((id) => characters.find((c) => c.id === id))
      .filter((c): c is Character => c !== undefined);
  };

  // Check if a reference ID is used in the description
  const isReferenceLinked = (refId: string) => {
    if (!bookDescription) return false;
    // Match the exact ID (case insensitive) - handles #01, #C01, etc.
    const pattern = new RegExp(refId.replace("#", "\\#"), "i");
    return pattern.test(bookDescription);
  };

  // Get all linked reference IDs from the description
  const getLinkedReferenceIds = () => {
    if (!bookDescription) return new Set<string>();
    // Match #01, #02, #C01, #C02, etc.
    const matches = bookDescription.match(/#[A-Za-z]?\d{1,2}/g) || [];
    return new Set(matches.map(m => m.toUpperCase()));
  };

  // Extract filename without extension for use as description
  const getDescriptionFromFilename = (filename: string): string => {
    // Remove extension
    const withoutExt = filename.replace(/\.[^/.]+$/, "");
    // Replace underscores and hyphens with spaces, trim
    return withoutExt.replace(/[_-]/g, " ").trim().substring(0, 50);
  };

  // Handle reference image upload - processes multiple files at once
  const handleReferenceUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !user) return;

    // Max reference images = 1 per page (cover + interior)
    const maxImages = getMaxReferenceImages(pageCount);
    const availableSlots = maxImages - referenceImages.length;

    if (availableSlots <= 0) {
      showError(
        `You can add up to ${maxImages} reference images for a ${pageCount + 1}-page book (1 per page). Increase your page count to add more images.`
      );
      return;
    }

    // Filter to only image files and limit to available slots
    const imageFiles = Array.from(files)
      .filter(f => f.type.startsWith("image/"))
      .slice(0, availableSlots);

    if (imageFiles.length === 0) return;

    if (imageFiles.length < files.length) {
      // Some files were skipped
      const skipped = files.length - imageFiles.length;
      if (skipped > 0) {
        console.log(`[handleReferenceUpload] Skipped ${skipped} files (not images or over limit)`);
      }
    }

    setUploadingRef(true);

    try {
      // Process all files in parallel
      const uploadPromises = imageFiles.map(async (file, index) => {
        return new Promise<ReferenceImage>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = async () => {
            try {
              // Find next available ID
              const existingNumbers = referenceImages.map(r => parseInt(r.id.replace("#", "")));
              // Add IDs from files being processed before this one
              for (let i = 0; i < index; i++) {
                let num = 1;
                while (existingNumbers.includes(num)) num++;
                existingNumbers.push(num);
              }
              let nextNum = 1;
              while (existingNumbers.includes(nextNum)) nextNum++;
              const paddedId = `#${String(nextNum).padStart(2, "0")}`;

              const description = getDescriptionFromFilename(file.name);

              const newRef: ReferenceImage = {
                id: paddedId,
                url: reader.result as string,
                name: file.name,
                displayName: description,
                uploadedAt: new Date()
              };

              // Upload to Supabase
              const uploadedRef = await uploadReferenceImage(newRef);
              resolve(uploadedRef);
            } catch (err) {
              reject(err);
            }
          };
          reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
          reader.readAsDataURL(file);
        });
      });

      const uploadedRefs = await Promise.all(uploadPromises);

      // Add all uploaded refs at once
      setReferenceImages(prev => [...prev, ...uploadedRefs]);

      // Show success message with hint to check descriptions
      if (uploadedRefs.length > 0) {
        const plural = uploadedRefs.length > 1;
        showSuccess(
          `Added ${uploadedRefs.length} image${plural ? "s" : ""}`,
          `Check the description${plural ? "s" : ""} below and edit if the filename doesn't describe the image.`
        );
      }
    } catch (error) {
      console.error("[handleReferenceUpload] Upload failed:", error);
      showError("Failed to upload some images. Please try again.");
    } finally {
      setUploadingRef(false);
      // Clear file input
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Confirm the pending upload with a name - uploads to Supabase immediately
  const [uploadingRef, setUploadingRef] = useState(false);

  const confirmReferenceUpload = async () => {
    if (!pendingUpload || !pendingUploadName.trim() || !user) return;

    setUploadingRef(true);

    try {
      // Find the next available ID number
      const existingNumbers = referenceImages.map(r => parseInt(r.id.replace("#", "")));
      let nextNum = 1;
      while (existingNumbers.includes(nextNum)) {
        nextNum++;
      }
      const paddedId = `#${String(nextNum).padStart(2, "0")}`;

      // Create the ref object with base64 initially
      const newRef: ReferenceImage = {
        id: paddedId,
        url: pendingUpload.url,
        name: pendingUpload.name,
        displayName: pendingUploadName.trim(),
        uploadedAt: new Date()
      };

      // Upload to Supabase immediately and get the URL
      const uploadedRef = await uploadReferenceImage(newRef);
      console.log(`[confirmReferenceUpload] Uploaded ${paddedId} to Supabase:`, uploadedRef.url.substring(0, 60) + "...");

      setReferenceImages(prev => [...prev, uploadedRef]);
      setPendingUpload(null);
      setPendingUploadName("");
    } catch (error) {
      console.error("[confirmReferenceUpload] Upload failed:", error);
      alert("Failed to upload image. Please try again.");
    } finally {
      setUploadingRef(false);
    }
  };

  // Cancel the pending upload
  const cancelReferenceUpload = () => {
    setPendingUpload(null);
    setPendingUploadName("");
  };

  // Delete a reference image (keep original IDs, don't re-number)
  const deleteReferenceImage = (id: string) => {
    setReferenceImages(prev => prev.filter(r => r.id !== id));
    if (previewImage?.id === id) {
      setPreviewImage(null);
    }
  };

  // Insert reference ID at cursor position in textarea
  const insertReference = (refId: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = bookDescription;

    const newText = text.slice(0, start) + refId + " " + text.slice(end);
    setBookDescription(newText);

    // Restore cursor position after the inserted text
    setTimeout(() => {
      textarea.focus();
      const newPos = start + refId.length + 1;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);

    setShowReferenceDropdown(false);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowReferenceDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col">
        <Header theme="dark" />
        <main className="flex-1 flex items-center justify-center px-6">
          <div className="text-center max-w-md">
            <div className="text-6xl mb-4">✨</div>
            <h1 className="text-3xl font-black text-white mb-4">Sign in to create</h1>
            <p className="text-text-muted mb-8">
              Create a free account to start building your own custom story.
            </p>
            <Link
              href="/login?redirect=/create/custom"
              className="inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors"
            >
              Sign in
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

      {/* Draft restore banner */}
      {hasDraft && (
        <div className="bg-accent-gold/20 border-b border-accent-gold/30 px-6 py-4">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">📝</span>
              <div>
                <p className="text-white font-bold">You have an unsaved draft</p>
                <p className="text-text-muted text-sm">Your previous script and reference images can be restored</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={discardDraft}
                className="px-4 py-2 text-text-muted hover:text-white transition-colors"
              >
                Discard
              </button>
              <button
                onClick={restoreDraft}
                className="px-6 py-2 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors"
              >
                Restore Draft
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 py-8 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Progress indicator */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              {steps.map((step, index) => (
                <div key={step.key} className="flex items-center">
                  <button
                    onClick={() => {
                      // Allow going back to previous steps
                      if (index <= currentStepIndex) {
                        setCurrentStep(step.key);
                      }
                    }}
                    disabled={index > currentStepIndex}
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                      index < currentStepIndex
                        ? "bg-accent-gold text-brand-dark cursor-pointer hover:bg-accent-gold-light"
                        : index === currentStepIndex
                        ? "bg-accent-gold text-brand-dark"
                        : "bg-brand-purple-muted text-text-muted cursor-not-allowed"
                    }`}
                  >
                    {index < currentStepIndex ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      step.number
                    )}
                  </button>
                  {index < steps.length - 1 && (
                    <div
                      className={`h-1 w-8 md:w-16 mx-1 md:mx-2 transition-colors ${
                        index < currentStepIndex ? "bg-accent-gold" : "bg-brand-purple-muted"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
            <p className="text-center text-white font-bold">
              Step {currentStepIndex + 1}: {steps[currentStepIndex].label}
            </p>
          </div>

          {/* Step 1: Crew Selection */}
          {currentStep === "crew" && (
            <div>
              <div className="text-center mb-10">
                <h1 className="text-4xl font-black text-white mb-3">
                  Choose your crew
                </h1>
                <p className="text-lg text-text-muted max-w-2xl mx-auto">
                  Select the characters who will star in your custom story. You can select up to 5 characters.
                </p>
              </div>

              {/* Hidden file inputs - MUST be always rendered for refs to work */}
              <input
                ref={characterFileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleCharacterFileSelect}
                className="hidden"
              />
              <input
                ref={characterCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleCharacterFileSelect}
                className="hidden"
              />

              {/* Character grid */}
              {characters.length === 0 ? (
                <div className="text-center py-16 bg-brand-purple-light border border-brand-purple-muted rounded-3xl">
                  <div className="text-6xl mb-4">👤</div>
                  <h3 className="text-2xl font-black text-white mb-2">No characters yet</h3>
                  <p className="text-text-muted mb-6 max-w-md mx-auto">
                    Upload clear, front-facing photos of family members, friends, or pets who&apos;ll star in your story.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (isMobile) {
                        setShowMobileImagePicker(true);
                      } else {
                        characterFileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleCharacterFileDrop}
                    className={`inline-flex items-center gap-2 bg-accent-gold text-brand-dark font-bold px-8 py-4 rounded-full cursor-pointer hover:bg-accent-gold-light transition-colors ${
                      dragOver ? "ring-2 ring-white" : ""
                    }`}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                    Upload photos
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {characters.map((char) => {
                    const isSelected = selectedCharacterIds.has(char.id);
                    const isGenerating = generatingCharacterId === char.id || char.generation_status === "generating";
                    const hasGeneratedImage = !!char.generated_image_url;
                    const isFlipped = flippedCards.has(char.id);

                    return (
                      <div
                        key={char.id}
                        className={`relative bg-brand-purple-light border-2 rounded-2xl overflow-hidden transition-all ${
                          isSelected
                            ? "border-accent-gold ring-2 ring-accent-gold"
                            : "border-brand-purple-muted hover:border-accent-gold/50"
                        }`}
                      >
                        {/* Clickable image area for selection */}
                        <button
                          onClick={() => toggleCharacterSelection(char.id)}
                          className="w-full bg-brand-dark aspect-square relative"
                        >
                          {isGenerating ? (
                            <div className="w-full h-full flex flex-col items-center justify-center">
                              <div className="w-10 h-10 border-3 border-accent-gold border-t-transparent rounded-full animate-spin mb-2" />
                              <p className="text-white font-bold text-sm">Creating...</p>
                            </div>
                          ) : hasGeneratedImage ? (
                            <>
                              <img
                                src={isFlipped ? char.original_photo_url : char.generated_image_url!}
                                alt={`${char.name} - ${isFlipped ? "Original" : "Illustrated"}`}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 rounded text-[10px] text-white font-medium">
                                {isFlipped ? "Original" : "Illustrated"}
                              </div>
                            </>
                          ) : (
                            <>
                              <img
                                src={char.original_photo_url}
                                alt={char.name}
                                className="w-full h-full object-cover opacity-60"
                              />
                              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 gap-2">
                                <p className="text-white font-bold text-sm">Illustration pending</p>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    generateCharacterCaricature(char.id);
                                  }}
                                  className="px-3 py-1.5 bg-accent-gold text-brand-dark text-xs font-bold rounded-full hover:bg-accent-gold-light transition-colors"
                                >
                                  Generate Now
                                </button>
                              </div>
                            </>
                          )}
                        </button>

                        {/* Flip button (only when has generated image) */}
                        {hasGeneratedImage && !isGenerating && (
                          <button
                            onClick={(e) => toggleFlip(char.id, e)}
                            className="absolute top-2 left-2 w-7 h-7 rounded-full bg-black/60 text-white hover:bg-black/80 flex items-center justify-center transition-colors z-10"
                            title={isFlipped ? "Show illustration" : "Show original"}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M17 1l4 4-4 4" />
                              <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                              <path d="M7 23l-4-4 4-4" />
                              <path d="M21 13v2a4 4 0 0 1-4 4H3" />
                            </svg>
                          </button>
                        )}

                        {/* Edit/Regenerate button (only when has generated image) */}
                        {hasGeneratedImage && !isGenerating && (
                          <button
                            onClick={(e) => openCaricatureResult(char, e)}
                            className="absolute top-2 right-10 w-7 h-7 rounded-full bg-black/60 text-accent-gold hover:bg-accent-gold hover:text-brand-dark flex items-center justify-center transition-colors z-10"
                            title="Edit features"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                        )}

                        {/* Delete button - in line with edit button */}
                        {!isGenerating && (
                          <button
                            onClick={(e) => deleteCharacter(char.id, e)}
                            className="absolute top-2 right-20 w-7 h-7 rounded-full bg-black/60 text-text-muted hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors z-10"
                            title="Delete character"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 6h18M8 6V4h8v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                            </svg>
                          </button>
                        )}

                        {/* Selected checkmark */}
                        {isSelected && (
                          <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-accent-gold flex items-center justify-center pointer-events-none z-10">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#14163A" strokeWidth="3">
                              <path d="M20 6L9 17l-5-5" />
                            </svg>
                          </div>
                        )}

                        {/* Name and info */}
                        <div className="p-3">
                          <h4 className="font-bold text-white text-sm truncate">{char.name}</h4>
                          <p className="text-xs text-text-muted">
                            {char.character_type === "pet" ? "Pet" : "Person"}
                            {char.age ? ` • ${char.age}yo` : ""}
                            {char.height_cm ? ` • ${char.height_cm}cm` : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add new character card */}
                  <button
                    type="button"
                    onClick={() => {
                      if (isMobile) {
                        setShowMobileImagePicker(true);
                      } else {
                        characterFileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleCharacterFileDrop}
                    className={`relative bg-brand-purple-light border-2 border-dashed rounded-2xl overflow-hidden transition-all cursor-pointer text-left ${
                      dragOver
                        ? "border-accent-gold bg-accent-gold/10"
                        : "border-brand-purple-muted hover:border-accent-gold/50"
                    }`}
                  >
                    <div className="w-full aspect-square flex flex-col items-center justify-center p-4">
                      <div className="w-12 h-12 rounded-full bg-brand-purple-muted flex items-center justify-center mb-3">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F4C95D" strokeWidth="2.5">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </div>
                      <p className="text-white font-bold text-sm text-center">Add new</p>
                      <p className="text-text-muted text-xs text-center mt-1">Upload photo</p>
                    </div>
                  </button>
                </div>
              )}

              {/* Add new character - shown when no characters exist */}
              {characters.length === 0 && (
                <div className="mb-8">
                  <button
                    type="button"
                    onClick={() => {
                      if (isMobile) {
                        setShowMobileImagePicker(true);
                      } else {
                        characterFileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleCharacterFileDrop}
                    className={`border-2 border-dashed rounded-2xl p-8 text-center transition-colors cursor-pointer block hover:border-accent-gold w-full ${
                      dragOver
                        ? "border-accent-gold bg-accent-gold/10"
                        : "border-brand-purple-muted"
                    }`}
                  >
                    <div className="w-16 h-16 rounded-full bg-brand-purple-muted mx-auto mb-3 flex items-center justify-center">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#F4C95D" strokeWidth="2.5">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </div>
                    <p className="text-white font-bold mb-1">Add new character</p>
                    <p className="text-text-muted text-sm">Upload a clear, front-facing photo</p>
                  </button>
                </div>
              )}

              {/* Selected crew summary */}
              {selectedCharacterIds.size > 0 && (
                <div className="mt-8 p-6 bg-brand-purple-light border border-brand-purple-muted rounded-2xl">
                  <h4 className="text-lg font-bold text-white mb-4">
                    Your crew ({selectedCharacterIds.size}/5)
                  </h4>
                  <div className="flex flex-wrap gap-3">
                    {getSelectedCharactersInOrder().map((char, index) => (
                      <div
                        key={char.id}
                        className="flex items-center gap-2 bg-brand-dark rounded-full pl-1 pr-3 py-1"
                      >
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-brand-purple-muted">
                          {char.generated_image_url || char.original_photo_url ? (
                            <img
                              src={char.generated_image_url || char.original_photo_url || ""}
                              alt={char.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-text-muted font-bold">
                              {char.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <span className="text-white text-sm font-medium">{char.name}</span>
                        <span className="text-accent-gold text-xs font-bold">#{index + 1}</span>
                        {/* Reorder buttons */}
                        <div className="flex gap-1 ml-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              moveCharacterUp(char.id);
                            }}
                            disabled={index === 0}
                            className="text-text-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M18 15l-6-6-6 6" />
                            </svg>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              moveCharacterDown(char.id);
                            }}
                            disabled={index === orderedCharacterIds.length - 1}
                            className="text-text-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M6 9l6 6 6-6" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 2: Describe Book */}
          {currentStep === "describe" && (
            <div>
              <div className="text-center mb-10">
                <h1 className="text-4xl font-black text-white mb-3">
                  Describe your book
                </h1>
                <p className="text-lg text-text-muted max-w-2xl mx-auto">
                  Tell us about the story you want to create. What adventure awaits your characters?
                </p>
              </div>

              {/* Text Length per Page - Number of Lines */}
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 mb-6">
                <label className="block text-white font-bold mb-3">
                  Lines of Text per Page
                </label>
                <div className="grid grid-cols-5 gap-2 mb-4">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <button
                      key={num}
                      onClick={() => setTextLinesPerPage(num)}
                      className={`h-10 md:h-12 rounded-xl border-2 transition-all text-center font-bold ${
                        textLinesPerPage === num
                          ? "border-accent-gold bg-accent-gold/10 text-accent-gold"
                          : "border-brand-purple-muted bg-brand-dark text-white hover:border-accent-gold/50"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-text-muted mb-4">
                  {textLinesPerPage === 1 ? "1 line" : `${textLinesPerPage} lines`} per page
                </p>
                {/* Live preview */}
                <div className="bg-brand-dark rounded-xl p-4 border border-brand-purple-muted">
                  <p className="text-xs text-text-muted uppercase tracking-wide mb-2">Example ({textLinesPerPage} {textLinesPerPage === 1 ? "line" : "lines"}):</p>
                  <p className="text-white text-sm leading-relaxed italic">
                    &ldquo;{generateExampleText(textLinesPerPage)}&rdquo;
                  </p>
                </div>
              </div>

              {/* Reading Age Selection */}
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 mb-6">
                <label className="block text-white font-bold mb-3">
                  Reading Age
                </label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {readingAgeOptions.map((option) => (
                    <button
                      key={option.id}
                      onClick={() => setReadingAge(option.id)}
                      className={`py-3 px-3 rounded-xl border-2 transition-all text-center ${
                        readingAge === option.id
                          ? "border-accent-gold bg-accent-gold/10"
                          : "border-brand-purple-muted bg-brand-dark hover:border-accent-gold/50"
                      }`}
                    >
                      <span className="font-bold text-white block text-sm">{option.name}</span>
                      <span className="text-xs text-accent-gold">{option.ages}</span>
                    </button>
                  ))}
                </div>
                <p className="text-xs text-text-muted mt-3">
                  {readingAgeOptions.find(o => o.id === readingAge)?.desc}
                </p>
              </div>

              {/* Writing Style Selection */}
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 mb-6">
                <label className="block text-white font-bold mb-3">
                  Writing Style
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {writingStyleOptions.map((option) => (
                    <button
                      key={option.id}
                      onClick={() => setWritingStyle(option.id)}
                      className={`py-3 px-3 rounded-xl border-2 transition-all text-left ${
                        writingStyle === option.id
                          ? "border-accent-gold bg-accent-gold/10"
                          : "border-brand-purple-muted bg-brand-dark hover:border-accent-gold/50"
                      }`}
                    >
                      <span className="text-2xl block mb-1">{option.icon}</span>
                      <span className="font-bold text-white block text-sm">{option.name}</span>
                      <span className="text-xs text-text-muted">{option.desc}</span>
                    </button>
                  ))}
                </div>
                {/* Custom Writing Style Description */}
                {writingStyle === "custom" && (
                  <div className="mt-4 p-4 bg-brand-dark rounded-xl border border-brand-purple-muted">
                    <label className="block text-white font-bold mb-2 text-sm">
                      Describe your writing style <span className="text-accent-gold">*</span>
                    </label>
                    <textarea
                      value={customWritingStyle}
                      onChange={(e) => setCustomWritingStyle(e.target.value)}
                      placeholder="e.g., 'Write like Dr. Seuss with playful made-up words and bouncy rhythm' or 'Simple sentences like a Montessori reading book'"
                      rows={2}
                      className="w-full bg-brand-purple-light border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors resize-none text-sm"
                    />
                  </div>
                )}
              </div>

              {/* Art Style Selection */}
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 mb-6">
                <label className="block text-white font-bold mb-3">
                  Art Style <span className="text-accent-gold">*</span>
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {artStyles.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setSelectedStyle(style.id)}
                      className={`relative p-3 rounded-xl border-2 transition-all text-left ${
                        selectedStyle === style.id
                          ? "border-accent-gold bg-accent-gold/10"
                          : "border-brand-purple-muted bg-brand-dark hover:border-accent-gold/50"
                      }`}
                    >
                      <div className="aspect-video rounded-lg overflow-hidden mb-2 bg-brand-purple-muted flex items-center justify-center">
                        {style.preview ? (
                          <Image
                            src={style.preview}
                            alt={style.name}
                            width={200}
                            height={113}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-3xl">🎨</span>
                        )}
                      </div>
                      <h4 className="font-bold text-white text-sm">{style.name}</h4>
                      <p className="text-xs text-text-muted">{style.desc}</p>
                      {selectedStyle === style.id && (
                        <div className="absolute top-2 right-2 w-5 h-5 bg-accent-gold rounded-full flex items-center justify-center">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-brand-dark">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                {/* Custom Style Options */}
                {selectedStyle === "custom" && (
                  <div className="mt-4 p-4 bg-brand-dark rounded-xl border border-brand-purple-muted">
                    <label className="block text-white font-bold mb-2 text-sm">Describe your style</label>
                    <textarea
                      value={customStyleDescription}
                      onChange={(e) => setCustomStyleDescription(e.target.value)}
                      placeholder="Describe the visual style you want. e.g., 'Soft pastel watercolors with dreamy lighting, similar to classic children's book illustrations...'"
                      rows={3}
                      className="w-full bg-brand-purple-light border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors resize-none text-sm mb-3"
                    />

                    {/* Style reference images */}
                    <label className="block text-white font-bold mb-2 text-sm">Style references (optional)</label>
                    <div className="flex flex-wrap gap-2">
                      {styleReferenceImages.map((ref) => (
                        <div
                          key={ref.id}
                          className="relative group w-16 h-16 rounded-lg overflow-hidden border border-brand-purple-muted"
                        >
                          <Image src={ref.url} alt={ref.name} fill className="object-cover" />
                          <button
                            onClick={() => setStyleReferenceImages(prev => prev.filter(r => r.id !== ref.id))}
                            className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                              <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      ))}
                      {styleReferenceImages.length < 5 && (
                        <button
                          onClick={() => styleFileInputRef.current?.click()}
                          className="w-16 h-16 rounded-lg border border-dashed border-brand-purple-muted hover:border-accent-gold bg-brand-purple-light flex items-center justify-center transition-colors"
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-text-muted">
                            <path d="M12 5v14M5 12h14" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <input
                      ref={styleFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        const files = e.target.files;
                        if (!files) return;
                        for (const file of Array.from(files)) {
                          if (!file.type.startsWith("image/")) continue;
                          if (styleReferenceImages.length >= 5) break;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const nextNum = styleReferenceImages.length + 1;
                            setStyleReferenceImages(prev => [...prev, {
                              id: `#S${String(nextNum).padStart(2, "0")}`,
                              url: reader.result as string,
                              name: file.name,
                              displayName: "",
                              uploadedAt: new Date()
                            }]);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="hidden"
                    />
                  </div>
                )}
              </div>

              {/* Page Count Slider */}
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-white font-bold">
                    {isComicBookStyle ? "Number of Story Scenes" : "Number of Pages"}: <span className="text-accent-gold">{pageCount}</span>
                  </label>
                  <div className="flex items-center gap-2 bg-brand-dark px-3 py-1.5 rounded-lg">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-gold">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </svg>
                    <span className="text-accent-gold font-bold">{calculateTokenCost()} tokens</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="5"
                  max="20"
                  value={pageCount}
                  onChange={(e) => setPageCount(parseInt(e.target.value))}
                  className="w-full h-2 bg-brand-dark rounded-lg appearance-none cursor-pointer accent-accent-gold"
                />
                <div className="flex justify-between text-xs text-text-muted mt-2">
                  <span>5 {isComicBookStyle ? "scenes" : "pages"} (6 tokens)</span>
                  <span>20 {isComicBookStyle ? "scenes" : "pages"} (21 tokens)</span>
                </div>
                <p className="text-xs text-text-muted mt-2">
                  {isComicBookStyle
                    ? `Comic books: ${pageCount} scenes will be grouped into panels on fewer physical pages. Token cost based on physical pages.`
                    : `Cost: 1 token for cover + ${pageCount} tokens for interior pages = ${calculateTokenCost()} tokens total`}
                </p>
                {/* Warning when user doesn't have enough tokens */}
                {userTokenBalance !== null && calculateTokenCost() > userTokenBalance && (
                  <div className="mt-3 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-start gap-2">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" className="shrink-0 mt-0.5">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    <div className="text-sm">
                      <p className="text-amber-400 font-semibold">Not enough tokens</p>
                      <p className="text-amber-400/80">
                        You have <span className="font-bold text-white">{userTokenBalance}</span> tokens but this book needs <span className="font-bold text-accent-gold">{calculateTokenCost()}</span>.
                        <a href="/tokens" className="ml-1 underline hover:text-amber-300">Get more tokens</a>
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Your Crew - Above story description */}
              {orderedCharacterIds.length > 0 && (
                <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 mt-6">
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-white font-bold">Your Crew</label>
                    <span className="text-xs text-text-muted">(max 5 sent per page)</span>
                  </div>
                  <p className="text-sm text-text-muted mb-4">
                    Use #1, #2, etc. in your description to reference your crew members.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {getSelectedCharactersInOrder().slice(0, 5).map((char, idx) => {
                      const refId = `#${idx + 1}`;
                      const crewRefId = `#C${String(idx + 1).padStart(2, "0")}`;
                      const isLinked = isReferenceLinked(refId) || isReferenceLinked(crewRefId) || isReferenceLinked(`#C${idx + 1}`);
                      return (
                        <div
                          key={char.id}
                          className={`relative group w-24 h-24 rounded-xl overflow-hidden border-2 bg-brand-dark transition-all cursor-pointer ${
                            isLinked ? "border-accent-gold ring-2 ring-accent-gold/30" : "border-accent-gold/50 hover:border-accent-gold"
                          }`}
                          onClick={() => setCurrentStep("crew")}
                        >
                          {char.generated_image_url || char.original_photo_url ? (
                            <img
                              src={char.generated_image_url || char.original_photo_url || ""}
                              alt={char.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-3xl text-text-muted">
                              {char.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          {/* Character badge - gold if linked */}
                          <div className={`absolute top-1 left-1 text-xs font-bold px-1.5 py-0.5 rounded ${
                            isLinked ? "bg-accent-gold text-brand-dark" : "bg-brand-purple-muted text-white"
                          }`}>
                            #{idx + 1}
                          </div>
                          {/* Edit icon on hover */}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </div>
                          {/* Linked indicator */}
                          {isLinked && (
                            <div className="absolute top-1 right-1 w-5 h-5 bg-accent-gold rounded-full flex items-center justify-center">
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-brand-dark">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            </div>
                          )}
                          {/* Name label */}
                          <div className="absolute bottom-0 left-0 right-0 bg-black/70 px-2 py-1">
                            <span className="text-white text-xs font-medium truncate block">{char.name}</span>
                          </div>
                          {/* Warning if no image */}
                          {!char.generated_image_url && !char.original_photo_url && (
                            <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center">
                              <span className="text-red-400 text-xs font-bold">No photo</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {orderedCharacterIds.length > 5 && (
                      <div className="flex items-center text-xs text-text-muted">
                        +{orderedCharacterIds.length - 5} more (only first 5 sent to AI)
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-text-muted mt-3">
                    Click any character to edit your crew
                  </p>
                </div>
              )}

              {/* Story Description with Reference Insertion */}
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 mt-6">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-white font-bold">
                    Story Description
                  </label>
                  <div className="flex items-center gap-2">
                    {/* Show Example button */}
                    <button
                      onClick={() => setShowExampleModal(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-accent-teal hover:bg-accent-teal/10 transition-colors"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 16v-4M12 8h.01" />
                      </svg>
                      Example
                    </button>
                    {/* Insert reference dropdown */}
                    <div className="relative" ref={dropdownRef}>
                      <button
                        onClick={() => setShowReferenceDropdown(!showReferenceDropdown)}
                        disabled={referenceImages.length === 0 && orderedCharacterIds.length === 0}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          referenceImages.length === 0 && orderedCharacterIds.length === 0
                            ? "text-text-muted cursor-not-allowed"
                            : "text-accent-gold hover:bg-accent-gold/10"
                        }`}
                        title={referenceImages.length === 0 && orderedCharacterIds.length === 0 ? "Add crew or upload images first" : "Insert reference"}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                        </svg>
                        Insert
                      </button>

                      {/* Reference dropdown - grouped by Crew and Uploaded */}
                      {showReferenceDropdown && (orderedCharacterIds.length > 0 || referenceImages.length > 0) && (
                        <div className="absolute right-0 top-full mt-2 bg-brand-dark border border-brand-purple-muted rounded-xl p-3 shadow-xl z-20 min-w-[280px] max-h-[400px] overflow-y-auto">
                          {/* Crew section */}
                          {orderedCharacterIds.length > 0 && (
                            <>
                              <p className="text-xs text-text-muted mb-2 uppercase tracking-wide">Crew</p>
                              <div className="grid grid-cols-3 gap-2 mb-3">
                                {getSelectedCharactersInOrder().map((char, idx) => (
                                  <button
                                    key={char.id}
                                    onClick={() => insertReference(`#C${String(idx + 1).padStart(2, "0")}`)}
                                    className="relative group aspect-square rounded-lg overflow-hidden border-2 border-accent-gold/30 hover:border-accent-gold transition-colors"
                                  >
                                    {char.generated_image_url || char.original_photo_url ? (
                                      <img
                                        src={char.generated_image_url || char.original_photo_url || ""}
                                        alt={char.name}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-full h-full bg-brand-purple-muted flex items-center justify-center text-xl text-text-muted">
                                        {char.name.charAt(0)}
                                      </div>
                                    )}
                                    <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5">
                                      <span className="text-white text-[10px] font-medium truncate block">
                                        #{idx + 1} ({char.name})
                                      </span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                          {/* Uploaded section */}
                          {referenceImages.length > 0 && (
                            <>
                              <p className="text-xs text-text-muted mb-2 uppercase tracking-wide">Uploaded</p>
                              <div className="grid grid-cols-3 gap-2">
                                {referenceImages.map((ref) => (
                                  <button
                                    key={ref.id}
                                    onClick={() => insertReference(ref.id)}
                                    className="relative group aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-accent-gold transition-colors"
                                  >
                                    <Image
                                      src={ref.url}
                                      alt={ref.name}
                                      fill
                                      className="object-cover"
                                    />
                                    <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5">
                                      <span className="text-white text-[10px] font-medium truncate block">
                                        {ref.id}{ref.displayName ? ` (${ref.displayName})` : ""}
                                      </span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <textarea
                  ref={textareaRef}
                  value={bookDescription}
                  onChange={(e) => setBookDescription(e.target.value)}
                  placeholder={`Describe your story in detail. Include:
• The main plot and key scenes
• Settings and environments
• Character roles and interactions
• Any specific visual elements you want

Example: "Sophie finds a magical map in her attic that leads to a hidden treehouse kingdom. She meets the forest creatures who need her help to save their home from an approaching storm. The final scene shows everyone celebrating with lanterns lighting up the night sky like in #01..."

Use #01, #02 etc. to reference your uploaded images.`}
                  rows={8}
                  className="w-full bg-brand-dark border border-brand-purple-muted rounded-xl px-4 py-3 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors resize-none"
                />

                {/* Matched references indicator */}
                {bookDescription && (
                  <div className="mt-2">
                    {(() => {
                      const matches = bookDescription.match(/#C?\d{1,2}/gi) || [];
                      const uniqueRefs = [...new Set(matches.map(m => m.toUpperCase()))];

                      // Check which refs are valid
                      const validRefs = uniqueRefs.filter(refId => {
                        // Check uploaded refs
                        if (referenceImages.some(r => r.id.toUpperCase() === refId)) return true;
                        // Check crew refs (#1, #2, #C01, etc.)
                        const numMatch = refId.match(/#C?(\d+)/);
                        if (numMatch) {
                          const num = parseInt(numMatch[1]);
                          if (num >= 1 && num <= orderedCharacterIds.length) return true;
                        }
                        return false;
                      });

                      const invalidRefs = uniqueRefs.filter(r => !validRefs.includes(r));

                      if (validRefs.length === 0 && invalidRefs.length === 0) return null;

                      return (
                        <div className="flex flex-wrap items-center gap-2">
                          {validRefs.length > 0 && (
                            <>
                              <span className="text-xs text-accent-gold">Linked:</span>
                              {validRefs.map(ref => {
                                // Find the name
                                const uploadRef = referenceImages.find(r => r.id.toUpperCase() === ref);
                                const crewMatch = ref.match(/#C?(\d+)/);
                                const crewIdx = crewMatch ? parseInt(crewMatch[1]) - 1 : -1;
                                const crewChar = crewIdx >= 0 && crewIdx < orderedCharacterIds.length
                                  ? characters.find(c => c.id === orderedCharacterIds[crewIdx])
                                  : null;
                                const name = uploadRef?.displayName || crewChar?.name || "";

                                return (
                                  <span key={ref} className="inline-flex items-center gap-1 bg-accent-gold/20 text-accent-gold text-xs font-medium px-2 py-0.5 rounded-full">
                                    {ref}
                                    {name && <span className="text-accent-gold/70">({name})</span>}
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  </span>
                                );
                              })}
                            </>
                          )}
                          {invalidRefs.length > 0 && (
                            <>
                              <span className="text-xs text-red-400">Not found:</span>
                              {invalidRefs.map(ref => (
                                <span key={ref} className="inline-flex items-center gap-1 bg-red-500/20 text-red-400 text-xs font-medium px-2 py-0.5 rounded-full">
                                  {ref}
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="12" cy="12" r="10" />
                                    <path d="M12 8v4M12 16h.01" />
                                  </svg>
                                </span>
                              ))}
                            </>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
                <p className="text-xs text-text-muted mt-2">
                  Tip: The more detail you provide, the better your book will turn out. Click &quot;Example&quot; to see a well-written description.
                </p>
              </div>

              {/* Scene References - Below description */}
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 mt-6">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-white font-bold">
                    Scene References <span className="text-text-muted font-normal">(optional)</span>
                  </label>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded ${
                    referenceImages.length >= getMaxReferenceImages(pageCount)
                      ? "bg-accent-gold/20 text-accent-gold"
                      : "bg-brand-purple-muted text-white"
                  }`}>
                    {referenceImages.length}/{getMaxReferenceImages(pageCount)} images
                  </span>
                </div>
                <p className="text-xs text-text-muted mb-3">
                  Upload images of locations, objects, or styles you want in your book. Use their ID in your description above.
                  <span className="text-accent-gold ml-1">
                    (1 image per page — increase pages for more slots)
                  </span>
                </p>
                    <div className="flex flex-wrap gap-3">
                      {/* Uploaded reference images with editable names */}
                      {referenceImages.map((ref, idx) => {
                        const isLinked = isReferenceLinked(ref.id);
                        return (
                          <div key={ref.id} className="flex flex-col gap-1">
                            <div
                              className={`relative group w-24 h-24 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                                isLinked
                                  ? "border-accent-gold ring-2 ring-accent-gold/30"
                                  : "border-brand-purple-muted hover:border-accent-gold"
                              }`}
                              onClick={() => setPreviewImage(ref)}
                            >
                              <Image
                                src={ref.url}
                                alt={ref.name}
                                fill
                                className="object-cover"
                              />
                              {/* ID badge */}
                              <div className="absolute bottom-1 left-1 bg-black/70 text-white text-xs font-bold px-1.5 py-0.5 rounded">
                                {ref.id}
                              </div>
                              {/* Delete button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteReferenceImage(ref.id);
                                }}
                                className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                                  <path d="M18 6L6 18M6 6l12 12" />
                                </svg>
                              </button>
                              {/* Linked indicator - shows checkmark if this ref is mentioned in description */}
                              {isLinked && (
                                <div className="absolute top-1 left-1 w-5 h-5 bg-accent-gold rounded-full flex items-center justify-center">
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-brand-dark">
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                </div>
                              )}
                            </div>
                            {/* ID badge below image - gold if linked */}
                            <div className="flex items-center gap-1">
                              <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                                isLinked ? "bg-accent-gold text-brand-dark" : "bg-brand-purple-muted text-white"
                              }`}>
                                {ref.id}
                              </span>
                              {ref.displayName && (
                                <span className="text-xs text-text-muted truncate max-w-[60px]">
                                  {ref.displayName}
                                </span>
                              )}
                            </div>
                            {/* Editable description input */}
                            <input
                              type="text"
                              value={ref.displayName}
                              onChange={(e) => {
                                setReferenceImages(prev => prev.map(r =>
                                  r.id === ref.id ? { ...r, displayName: e.target.value } : r
                                ));
                              }}
                              onClick={(e) => e.stopPropagation()}
                              placeholder="Describe..."
                              className="w-24 px-1.5 py-0.5 text-xs bg-brand-dark border border-brand-purple-muted rounded text-white placeholder-text-muted focus:border-accent-gold focus:outline-none"
                              maxLength={50}
                            />
                          </div>
                        );
                      })}

                      {/* Add image button - shows when under limit */}
                      {referenceImages.length < getMaxReferenceImages(pageCount) ? (
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => fileInputRef.current?.click()}
                            className="w-24 h-24 rounded-xl border-2 border-dashed border-brand-purple-muted hover:border-accent-gold bg-brand-dark flex flex-col items-center justify-center gap-1 transition-colors"
                          >
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-text-muted">
                              <path d="M12 5v14M5 12h14" />
                            </svg>
                            <span className="text-xs text-text-muted">Add image</span>
                          </button>
                          <div className="h-[22px]" /> {/* Spacer to align with named images */}
                        </div>
                      ) : (
                        /* At limit - show helpful message */
                        <div className="flex flex-col gap-1">
                          <div
                            className="w-24 h-24 rounded-xl border-2 border-dashed border-brand-purple-muted/50 bg-brand-dark/50 flex flex-col items-center justify-center gap-1 p-2 text-center cursor-help"
                            title={`Add more pages to unlock more image slots (currently ${pageCount + 1} pages = ${getMaxReferenceImages(pageCount)} images)`}
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-text-muted/50">
                              <circle cx="12" cy="12" r="10" />
                              <path d="M12 16v-4M12 8h.01" />
                            </svg>
                            <span className="text-[10px] text-text-muted/70 leading-tight">
                              Add pages for more slots
                            </span>
                          </div>
                          <div className="h-[22px]" />
                        </div>
                      )}
                </div>

                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleReferenceUpload(e.target.files)}
                  className="hidden"
                />
              </div>

              {/* Book Title */}
              <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 mt-6">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-white font-bold">
                    Book Title {!letAIDecideTitle && <span className="text-accent-gold">*</span>}
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={letAIDecideTitle}
                      onChange={(e) => {
                        setLetAIDecideTitle(e.target.checked);
                        if (e.target.checked) {
                          setBookTitle(""); // Clear title when AI decides
                        }
                      }}
                      className="w-4 h-4 rounded border-brand-purple-muted bg-brand-dark text-accent-gold focus:ring-accent-gold focus:ring-offset-0"
                    />
                    <span className="text-sm text-text-muted hover:text-white transition-colors">
                      Let AI decide
                    </span>
                  </label>
                </div>
                {letAIDecideTitle ? (
                  <div className="bg-brand-dark/50 border border-brand-purple-muted rounded-xl px-4 py-3 text-text-muted italic">
                    The AI will create a title based on your story description. You can edit it in the script review step.
                  </div>
                ) : (
                  <input
                    type="text"
                    value={bookTitle}
                    onChange={(e) => setBookTitle(e.target.value)}
                    placeholder="Enter your book title..."
                    className="w-full bg-brand-dark border border-brand-purple-muted rounded-xl px-4 py-3 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors"
                    maxLength={100}
                  />
                )}
              </div>

              {/* Additional Options - Collapsed Section */}
              <details
                className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl mt-6"
                open={showAdditionalOptions}
                onToggle={(e) => setShowAdditionalOptions((e.target as HTMLDetailsElement).open)}
              >
                <summary className="p-6 cursor-pointer list-none flex items-center justify-between">
                  <span className="text-white font-bold flex items-center gap-2">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-text-muted">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24" />
                    </svg>
                    Additional Options
                    <span className="text-xs text-text-muted font-normal">(optional)</span>
                  </span>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className={`text-text-muted transition-transform ${showAdditionalOptions ? "rotate-180" : ""}`}
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>

                <div className="px-6 pb-6 space-y-6">
                  {/* Tone/Mood Selection */}
                  <div>
                    <label className="block text-white font-bold mb-3 text-sm">Tone / Mood</label>
                    <div className="flex flex-wrap gap-2">
                      {toneMoodOptions.map((option) => (
                        <button
                          key={option.id}
                          onClick={() => setToneMood(option.id)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            toneMood === option.id
                              ? "bg-accent-gold text-brand-dark"
                              : "bg-brand-dark border border-brand-purple-muted text-white hover:border-accent-gold/50"
                          }`}
                        >
                          {option.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Lesson/Moral Input */}
                  <div>
                    <label className="block text-white font-bold mb-2 text-sm">
                      Lesson or Moral <span className="text-text-muted font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={lessonMoral}
                      onChange={(e) => setLessonMoral(e.target.value)}
                      placeholder="e.g., 'Teamwork makes the dream work' or 'Be kind to everyone'"
                      className="w-full bg-brand-dark border border-brand-purple-muted rounded-xl px-4 py-3 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors"
                      maxLength={200}
                    />
                  </div>

                  {/* Include Dialogue Toggle */}
                  <div>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <div
                        onClick={() => setIncludeDialogue(!includeDialogue)}
                        className={`w-12 h-6 rounded-full transition-colors relative ${
                          includeDialogue ? "bg-accent-gold" : "bg-brand-purple-muted"
                        }`}
                      >
                        <div
                          className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-transform ${
                            includeDialogue ? "translate-x-6" : "translate-x-0.5"
                          }`}
                        />
                      </div>
                      <span className="text-white font-bold text-sm">Include Dialogue</span>
                      <span className="text-xs text-text-muted">
                        {includeDialogue ? "Characters will speak to each other" : "Narration only, no speech"}
                      </span>
                    </label>
                  </div>

                  {/* Avoid Topics Input */}
                  <div>
                    <label className="block text-white font-bold mb-2 text-sm">
                      Avoid Topics <span className="text-text-muted font-normal">(optional)</span>
                    </label>
                    <textarea
                      value={avoidTopics}
                      onChange={(e) => setAvoidTopics(e.target.value)}
                      placeholder="e.g., 'No scary monsters, no darkness, no being lost'"
                      rows={2}
                      className="w-full bg-brand-dark border border-brand-purple-muted rounded-xl px-4 py-3 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors resize-none"
                    />
                  </div>
                </div>
              </details>

              {/* Image Preview Modal */}
              {previewImage && (
                <div
                  className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
                  onClick={() => setPreviewImage(null)}
                >
                  <div className="relative max-w-2xl max-h-[80vh] w-full" onClick={(e) => e.stopPropagation()}>
                    <div className="relative aspect-square rounded-2xl overflow-hidden">
                      <Image
                        src={previewImage.url}
                        alt={previewImage.name}
                        fill
                        className="object-contain"
                      />
                    </div>
                    <div className="absolute top-4 left-4 bg-accent-gold text-brand-dark font-bold px-3 py-1.5 rounded-lg">
                      {previewImage.id}
                    </div>
                    <button
                      onClick={() => setPreviewImage(null)}
                      className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                    <p className="text-center text-white mt-4 font-medium">{previewImage.name}</p>
                  </div>
                </div>
              )}

              {/* Reference Image Naming Modal - only for page image picker flow */}
              {pendingUpload && imagePickerPageId && (
                <div
                  className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
                  onClick={cancelReferenceUpload}
                >
                  <div
                    className="relative bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 max-w-md w-full"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h3 className="text-white font-bold text-lg mb-4">Describe this image</h3>
                    <p className="text-text-muted text-sm mb-4">
                      We&apos;ve used the filename as the description. Edit it if it doesn&apos;t describe the image well.
                    </p>

                    {/* Preview of the image */}
                    <div className="relative aspect-video rounded-xl overflow-hidden mb-4 bg-brand-dark">
                      <Image
                        src={pendingUpload.url}
                        alt="Upload preview"
                        fill
                        className="object-contain"
                      />
                    </div>

                    {/* Next available ID */}
                    <div className="flex items-center gap-2 mb-4">
                      <span className="text-text-muted text-sm">ID:</span>
                      <span className="bg-accent-gold text-brand-dark text-sm font-bold px-2 py-1 rounded">
                        #{String(referenceImages.length + 1).padStart(2, "0")}
                      </span>
                      <span className="text-text-muted text-xs">(Use this in your description)</span>
                    </div>

                    {/* Description input */}
                    <input
                      type="text"
                      value={pendingUploadName}
                      onChange={(e) => setPendingUploadName(e.target.value)}
                      placeholder="e.g., Castle, Forest, Beach sunset..."
                      className="w-full bg-brand-dark border border-brand-purple-muted rounded-xl px-4 py-3 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors mb-4"
                      maxLength={50}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && pendingUploadName.trim()) {
                          confirmPageImageUpload();
                        }
                      }}
                    />

                    {/* Buttons */}
                    <div className="flex gap-3">
                      <button
                        onClick={cancelReferenceUpload}
                        className="flex-1 py-3 rounded-xl border border-brand-purple-muted text-white font-medium hover:bg-brand-purple-muted transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={confirmPageImageUpload}
                        disabled={!pendingUploadName.trim() || uploadingRef}
                        className={`flex-1 py-3 rounded-xl font-bold transition-colors ${
                          pendingUploadName.trim() && !uploadingRef
                            ? "bg-accent-gold text-brand-dark hover:bg-accent-gold/90"
                            : "bg-brand-purple-muted text-text-muted cursor-not-allowed"
                        }`}
                      >
                        {uploadingRef ? (
                          <span className="flex items-center justify-center gap-2">
                            <span className="w-4 h-4 border-2 border-brand-dark border-t-transparent rounded-full animate-spin" />
                            Uploading...
                          </span>
                        ) : (
                          "Add Reference"
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Example Description Modal */}
              {showExampleModal && (
                <div
                  className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
                  onClick={() => setShowExampleModal(false)}
                >
                  <div
                    className="relative bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => setShowExampleModal(false)}
                      className="absolute top-4 right-4 w-10 h-10 bg-brand-dark hover:bg-brand-purple-muted rounded-full flex items-center justify-center transition-colors"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>

                    <h2 className="text-2xl font-black text-white mb-2">Example Description</h2>
                    <p className="text-text-muted mb-6">Here&apos;s how to write a great story description with image references:</p>

                    {/* Example Title */}
                    <div className="mb-4">
                      <label className="text-xs text-text-muted uppercase tracking-wide">Title</label>
                      <p className="text-white font-bold text-lg">{EXAMPLE_DESCRIPTION.title}</p>
                    </div>

                    {/* Example Theme */}
                    <div className="mb-4">
                      <label className="text-xs text-text-muted uppercase tracking-wide">Theme</label>
                      <p className="text-white">✨ Magical</p>
                    </div>

                    {/* Example Reference Images */}
                    <div className="mb-4">
                      <label className="text-xs text-text-muted uppercase tracking-wide mb-2 block">Reference Images</label>
                      <div className="flex gap-3">
                        <div className="relative w-24 h-24 rounded-xl overflow-hidden border-2 border-brand-purple-muted bg-brand-dark">
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="text-center">
                              <span className="text-3xl">🏡</span>
                              <p className="text-xs text-text-muted mt-1">Garden</p>
                            </div>
                          </div>
                          <div className="absolute top-1 left-1 bg-accent-gold text-brand-dark text-xs font-bold px-1.5 py-0.5 rounded">
                            #01
                          </div>
                        </div>
                        <div className="relative w-24 h-24 rounded-xl overflow-hidden border-2 border-brand-purple-muted bg-brand-dark">
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="text-center">
                              <span className="text-3xl">🌅</span>
                              <p className="text-xs text-text-muted mt-1">Sunset</p>
                            </div>
                          </div>
                          <div className="absolute top-1 left-1 bg-accent-gold text-brand-dark text-xs font-bold px-1.5 py-0.5 rounded">
                            #02
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Example Description */}
                    <div className="mb-6">
                      <label className="text-xs text-text-muted uppercase tracking-wide mb-2 block">Description</label>
                      <div className="bg-brand-dark border border-brand-purple-muted rounded-xl p-4">
                        <p className="text-white whitespace-pre-line text-sm leading-relaxed">
                          {EXAMPLE_DESCRIPTION.description}
                        </p>
                      </div>
                    </div>

                    {/* Tips */}
                    <div className="bg-accent-gold/10 border border-accent-gold/30 rounded-xl p-4">
                      <h4 className="text-accent-gold font-bold mb-2">Tips for a great description:</h4>
                      <ul className="text-sm text-text-muted space-y-1">
                        <li>• Describe the beginning, middle, and end of your story</li>
                        <li>• Mention specific settings and environments</li>
                        <li>• Reference uploaded images using #01, #02 etc.</li>
                        <li>• Include emotional moments and key character actions</li>
                        <li>• The more detail, the better your book will turn out!</li>
                      </ul>
                    </div>

                    <button
                      onClick={() => setShowExampleModal(false)}
                      className="w-full mt-6 bg-accent-gold text-brand-dark font-bold py-3 rounded-full hover:bg-accent-gold-light transition-colors"
                    >
                      Got it!
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Review Script */}
          {currentStep === "script" && (
            <div>
              <div className="text-center mb-10">
                <h1 className="text-4xl font-black text-white mb-3">
                  Review Your Script
                </h1>
                <p className="text-lg text-text-muted max-w-2xl mx-auto">
                  Review each page of your story. Approve pages you like, or edit them to make changes.
                  Images will be generated after you approve all pages.
                </p>
              </div>

              {/* Generate Script Button (if not generated yet) */}
              {!scriptGenerated && !isGeneratingScript && (
                <div className="bg-gradient-to-br from-accent-gold/20 to-accent-teal/20 border border-accent-gold/30 rounded-3xl p-8 text-center mb-8">
                  <div className="text-6xl mb-4">📜</div>
                  <h2 className="text-2xl font-black text-white mb-4">Generate Your Script</h2>
                  <p className="text-text-muted max-w-xl mx-auto mb-6">
                    Click below to generate a text script for your {pageCount + 1}-page book.
                    You&apos;ll be able to review and edit each page before any images are created.
                  </p>
                  <button
                    onClick={() => generateScript()}
                    className="bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full text-lg hover:bg-accent-gold-light transition-colors inline-flex items-center gap-2"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    Generate Script
                  </button>
                  <p className="text-sm text-text-muted mt-4">
                    This generates text only - no tokens will be used yet.
                  </p>
                </div>
              )}

              {/* Loading State with Countdown */}
              {isGeneratingScript && (
                <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8 text-center mb-8">
                  {/* Countdown Circle */}
                  <div className="relative w-24 h-24 mx-auto mb-6">
                    <svg className="w-24 h-24 transform -rotate-90">
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        className="text-brand-purple-muted"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        stroke="currentColor"
                        strokeWidth="6"
                        fill="none"
                        strokeLinecap="round"
                        className="text-accent-gold transition-all duration-1000"
                        strokeDasharray={2 * Math.PI * 40}
                        strokeDashoffset={2 * Math.PI * 40 * (1 - scriptCountdown / 20)}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-3xl font-black text-accent-gold">
                        {scriptCountdown > 0 ? scriptCountdown : "..."}
                      </span>
                    </div>
                  </div>
                  <h2 className="text-2xl font-black text-white mb-2">Generating Script...</h2>
                  <p className="text-text-muted">
                    {scriptCountdown > 0
                      ? `Creating your ${pageCount + 1}-page story`
                      : "Finalizing your script..."}
                  </p>
                </div>
              )}

              {/* Script Pages */}
              {scriptGenerated && scriptPages.length > 0 && (
                <>
                  {/* Reference Images Bar */}
                  <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-4 mb-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <label className="text-white font-bold text-sm">References</label>
                        <span className={`text-xs px-2 py-0.5 rounded ${
                          referenceImages.length >= getMaxReferenceImages(pageCount)
                            ? "bg-accent-gold/20 text-accent-gold"
                            : "bg-brand-purple-muted text-white"
                        }`}>
                          {referenceImages.length}/{getMaxReferenceImages(pageCount)}
                        </span>
                      </div>
                      {referenceImages.length < getMaxReferenceImages(pageCount) ? (
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="text-accent-gold text-sm font-bold hover:underline flex items-center gap-1"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 5v14M5 12h14" />
                          </svg>
                          Add Image
                        </button>
                      ) : (
                        <span className="text-xs text-text-muted">
                          Add pages for more slots
                        </span>
                      )}
                    </div>

                    {/* Crew photos */}
                    {orderedCharacterIds.length > 0 && (
                      <div className="mb-3">
                        <label className="text-xs text-text-muted uppercase tracking-wide mb-2 block">Crew</label>
                        <div className="flex flex-wrap gap-2">
                          {getSelectedCharactersInOrder().map((char, idx) => (
                            <div
                              key={char.id}
                              className="relative w-14 h-14 rounded-lg overflow-hidden border-2 border-accent-gold/50"
                            >
                              {char.generated_image_url || char.original_photo_url ? (
                                <img
                                  src={char.generated_image_url || char.original_photo_url || ""}
                                  alt={char.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full bg-brand-dark flex items-center justify-center text-xl text-text-muted">
                                  {char.name.charAt(0)}
                                </div>
                              )}
                              <div className="absolute top-0.5 left-0.5 bg-accent-gold text-brand-dark text-[8px] font-bold px-1 py-0.5 rounded">
                                #{idx + 1}
                              </div>
                              {/* Warning for missing photo */}
                              {!char.generated_image_url && !char.original_photo_url && (
                                <div className="absolute inset-0 bg-red-500/30 flex items-center justify-center">
                                  <span className="text-red-400 text-[8px] font-bold">!</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Reference images */}
                    <div>
                      <label className="text-xs text-text-muted uppercase tracking-wide mb-2 block">Reference Images</label>
                      {referenceImages.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {referenceImages.map((ref) => (
                            <div
                              key={ref.id}
                              className="relative group w-14 h-14 rounded-lg overflow-hidden border-2 border-brand-purple-muted hover:border-accent-gold transition-colors"
                            >
                              <img src={ref.url} alt={ref.name} className="w-full h-full object-cover" />
                              <div className="absolute top-0.5 left-0.5 bg-accent-gold text-brand-dark text-[8px] font-bold px-1 py-0.5 rounded">
                                {ref.id}
                              </div>
                              {/* Delete button */}
                              <button
                                onClick={() => deleteReferenceImage(ref.id)}
                                className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                                  <path d="M18 6L6 18M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-text-muted text-xs">No reference images added.</p>
                      )}
                    </div>
                  </div>

                  {/* Stats bar */}
                  <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <p className="text-2xl font-black text-white">{scriptPages.length}</p>
                        <p className="text-xs text-text-muted">{isComicBookStyle ? "Scenes" : "Pages"}</p>
                      </div>
                      {/* Show physical pages count for comic books */}
                      {isComicBookStyle && physicalPageCount && (
                        <div className="text-center">
                          <p className="text-2xl font-black text-accent-teal">{physicalPageCount}</p>
                          <p className="text-xs text-text-muted">Book Pages</p>
                        </div>
                      )}
                      <div className="text-center">
                        <p className="text-2xl font-black text-accent-gold">
                          {scriptPages.filter(p => p.isApproved).length}
                        </p>
                        <p className="text-xs text-text-muted">Approved</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-black text-text-muted">
                          {scriptPages.filter(p => !p.isApproved).length}
                        </p>
                        <p className="text-xs text-text-muted">Pending</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {scriptPages.some(p => !p.isApproved) && (
                        <button
                          onClick={approveAllPages}
                          className="text-accent-gold font-bold text-sm hover:underline"
                        >
                          Approve all pages
                        </button>
                      )}
                      <button
                        onClick={handleEditScript}
                        className="text-text-muted font-bold text-sm hover:text-white flex items-center gap-1 transition-colors"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        Edit Entire Script
                      </button>
                    </div>
                  </div>

                  {/* Page Cards - with comic book panel grouping support */}
                  <div className="space-y-4">
                    {/* Comic book panel grouping colors */}
                    {(() => {
                      // Create a map of page number to group info for comic books
                      const pageGroupMap = new Map<number, { groupIndex: number; panelCount: number; isFirstInGroup: boolean }>();
                      if (isComicBookStyle && panelGroups.length > 0) {
                        panelGroups.forEach((group, groupIndex) => {
                          group.scriptPageNumbers.forEach((pageNum, idx) => {
                            pageGroupMap.set(pageNum, {
                              groupIndex,
                              panelCount: group.panelCount,
                              isFirstInGroup: idx === 0
                            });
                          });
                        });
                      }
                      // Panel group colors for visual distinction
                      const groupColors = [
                        "border-l-blue-500",
                        "border-l-green-500",
                        "border-l-purple-500",
                        "border-l-orange-500",
                        "border-l-pink-500",
                        "border-l-cyan-500",
                        "border-l-yellow-500",
                        "border-l-red-500",
                      ];

                      return scriptPages.map((page, index) => {
                        const groupInfo = pageGroupMap.get(page.pageNumber);
                        const groupColor = groupInfo ? groupColors[groupInfo.groupIndex % groupColors.length] : "";
                        const showGroupHeader = isComicBookStyle && groupInfo?.isFirstInGroup;

                        return (
                          <div key={page.id}>
                            {/* Panel group header for comic books */}
                            {showGroupHeader && (
                              <div className={`mb-2 flex items-center gap-2 ${groupColor.replace("border-l-", "text-")}`}>
                                <div className="h-px flex-1 bg-current opacity-30" />
                                <span className="text-sm font-bold">
                                  Book Page {(groupInfo?.groupIndex || 0) + 1}
                                  <span className="text-text-muted font-normal ml-2">
                                    ({groupInfo?.panelCount} {groupInfo?.panelCount === 1 ? "panel" : "panels"})
                                  </span>
                                </span>
                                <div className="h-px flex-1 bg-current opacity-30" />
                              </div>
                            )}
                            <div
                              className={`bg-brand-purple-light border-2 rounded-2xl overflow-hidden transition-colors ${
                                page.isApproved
                                  ? "border-accent-gold/50"
                                  : "border-brand-purple-muted"
                              } ${isComicBookStyle && groupInfo ? `border-l-4 ${groupColor}` : ""}`}
                            >
                              {/* Page Header */}
                              <div className="flex items-center justify-between p-4 bg-brand-dark/50">
                                <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                                    page.isApproved ? "bg-accent-gold text-brand-dark" : "bg-brand-purple-muted text-white"
                                  }`}>
                                    {page.pageNumber === 0 ? "📖" : page.pageNumber}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs text-text-muted">
                                      {page.pageNumber === 0 ? "Cover" : isComicBookStyle ? `Scene ${page.pageNumber}` : `Page ${page.pageNumber}`}
                                    </p>
                              {/* Inline editable title */}
                              {editingTitlePageId === page.id ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={editingTitleValue}
                                    onChange={(e) => setEditingTitleValue(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        saveInlineTitleEdit(page.id);
                                      } else if (e.key === "Escape") {
                                        cancelInlineTitleEdit();
                                      }
                                    }}
                                    autoFocus
                                    className="bg-brand-dark border border-accent-gold rounded-lg px-2 py-1 text-white font-bold text-lg focus:outline-none focus:ring-1 focus:ring-accent-gold max-w-[300px]"
                                  />
                                  <button
                                    onClick={() => saveInlineTitleEdit(page.id)}
                                    className="p-1 text-accent-gold hover:bg-accent-gold/20 rounded"
                                    title="Save"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={cancelInlineTitleEdit}
                                    className="p-1 text-text-muted hover:text-white rounded"
                                    title="Cancel"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <path d="M18 6L6 18M6 6l12 12" />
                                    </svg>
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => startInlineTitleEdit(page.id, page.title)}
                                  className="font-bold text-white text-lg hover:text-accent-gold transition-colors text-left flex items-center gap-2 group"
                                  title="Click to edit title"
                                >
                                  {page.title}
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-0 group-hover:opacity-100 transition-opacity text-text-muted">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                  </svg>
                                </button>
                              )}
                              {page.isApproved && (
                                <span className="text-xs text-accent-gold">✓ Approved</span>
                              )}
                            </div>
                          </div>

                          {/* Action buttons */}
                          <div className="flex items-center gap-2">
                            {/* Move buttons (not for cover) */}
                            {page.pageNumber > 0 && (
                              <>
                                <button
                                  onClick={() => movePageUp(page.id)}
                                  disabled={page.pageNumber <= 1}
                                  className="p-2 text-text-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                  title="Move up"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M18 15l-6-6-6 6" />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => movePageDown(page.id)}
                                  disabled={index >= scriptPages.length - 1}
                                  className="p-2 text-text-muted hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                                  title="Move down"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M6 9l6 6 6-6" />
                                  </svg>
                                </button>
                              </>
                            )}

                            {/* Edit button */}
                            <button
                              onClick={() => startEditingPage(page.id)}
                              disabled={page.isEditing || page.isRegenerating}
                              className="p-2 text-text-muted hover:text-accent-teal disabled:opacity-30 transition-colors"
                              title="Edit"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                              </svg>
                            </button>

                            {/* Delete button (not for cover, min 2 pages) */}
                            {page.pageNumber > 0 && scriptPages.length > 2 && (
                              <button
                                onClick={() => deletePage(page.id)}
                                className="p-2 text-text-muted hover:text-red-400 transition-colors"
                                title="Delete"
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                              </button>
                            )}

                            {/* Approve/Unapprove button */}
                            <button
                              onClick={() => togglePageApproval(page.id)}
                              disabled={page.isRegenerating}
                              className={`p-2 rounded-lg transition-colors ${
                                page.isApproved
                                  ? "bg-accent-gold text-brand-dark"
                                  : "bg-brand-dark text-text-muted hover:text-accent-gold"
                              }`}
                              title={page.isApproved ? "Unapprove" : "Approve"}
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {/* Page Content */}
                        <div className="p-4 space-y-3">
                          {/* Crew Characters in this page */}
                          {orderedCharacterIds.length > 0 && (
                            <div>
                              <label className="text-xs text-text-muted uppercase tracking-wide mb-2 block">Characters</label>
                              <div className="flex flex-wrap gap-2">
                                {getSelectedCharactersInOrder().map((char, idx) => (
                                  <div
                                    key={char.id}
                                    className="flex items-center gap-1.5 bg-brand-dark rounded-full pl-0.5 pr-2 py-0.5"
                                  >
                                    <div className="w-6 h-6 rounded-full overflow-hidden bg-brand-purple-muted">
                                      {char.generated_image_url || char.original_photo_url ? (
                                        <img
                                          src={char.generated_image_url || char.original_photo_url || ""}
                                          alt={char.name}
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[10px] text-text-muted font-bold">
                                          {char.name.charAt(0)}
                                        </div>
                                      )}
                                    </div>
                                    <span className="text-white text-xs font-medium">{char.name}</span>
                                    <span className="text-accent-gold text-[10px] font-bold">#{idx + 1}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Reference Images for this page */}
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <label className="text-xs text-text-muted uppercase tracking-wide">Image References</label>
                                <span className="text-xs text-text-muted">
                                  ({getPageImageReferences(page.id).length}/3 max)
                                </span>
                              </div>
                              <button
                                onClick={() => setImagePickerPageId(page.id)}
                                className="text-accent-gold text-xs font-bold hover:underline flex items-center gap-1"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M12 5v14M5 12h14" />
                                </svg>
                                Add image
                              </button>
                            </div>
                            {getPageImageReferences(page.id).length > 3 && (
                              <p className="text-amber-400 text-xs mb-2 flex items-center gap-1">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                  <line x1="12" y1="9" x2="12" y2="13" />
                                  <line x1="12" y1="17" x2="12.01" y2="17" />
                                </svg>
                                Only the first 3 will be sent to AI
                              </p>
                            )}
                            {getPageImageReferences(page.id).length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {getPageImageReferences(page.id).map((ref, refIdx) => (
                                  <div
                                    key={ref.id}
                                    className={`relative group w-14 h-14 rounded-lg overflow-hidden border-2 ${
                                      refIdx >= 3 ? "border-amber-500/50 opacity-60" : "border-accent-gold/50"
                                    }`}
                                  >
                                    <img src={ref.url} alt={ref.displayName} className="w-full h-full object-cover" />
                                    {/* Over limit indicator */}
                                    {refIdx >= 3 && (
                                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                        <span className="text-amber-400 text-[8px] font-bold">Not sent</span>
                                      </div>
                                    )}
                                    <div className={`absolute top-0.5 left-0.5 text-[8px] font-bold px-1 py-0.5 rounded ${
                                      refIdx >= 3 ? "bg-amber-500 text-black" : "bg-accent-gold text-brand-dark"
                                    }`}>
                                      {ref.id}
                                    </div>
                                    {/* Delete button */}
                                    <button
                                      onClick={() => removeImageReferenceFromPage(page.id, ref.id)}
                                      className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                      title="Remove from page"
                                    >
                                      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                                        <path d="M18 6L6 18M6 6l12 12" />
                                      </svg>
                                    </button>
                                    {/* Display name tooltip */}
                                    {refIdx < 3 && (
                                      <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1 py-0.5 text-[8px] text-white truncate">
                                        {ref.displayName}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-text-muted text-xs italic">No image references for this page</p>
                            )}
                          </div>

                          {/* Image Description */}
                          <div>
                            <label className="text-xs text-text-muted uppercase tracking-wide">Image Description</label>
                            <p className="text-white mt-1 text-sm">{page.imageDescription}</p>
                          </div>

                          {/* Story Text (not for cover) */}
                          {page.pageNumber > 0 && page.storyText && (
                            <div>
                              <label className="text-xs text-text-muted uppercase tracking-wide">Story Text</label>
                              <p className="text-white mt-1 text-sm italic">&quot;{page.storyText}&quot;</p>
                            </div>
                          )}
                        </div>

                        {/* Edit Panel */}
                        {page.isEditing && (
                          <div className="p-4 bg-brand-dark/30 border-t border-brand-purple-muted">
                            {/* Edit Mode Toggle */}
                            <div className="flex items-center gap-2 mb-4">
                              <button
                                onClick={() => toggleEditMode(page.id)}
                                className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                                  page.editMode === "direct"
                                    ? "bg-accent-gold text-brand-dark"
                                    : "bg-brand-purple-muted text-text-muted hover:text-white"
                                }`}
                              >
                                Edit Text
                              </button>
                              <button
                                onClick={() => toggleEditMode(page.id)}
                                className={`px-3 py-1.5 rounded-lg text-sm font-bold transition-colors ${
                                  page.editMode === "ai"
                                    ? "bg-accent-teal text-white"
                                    : "bg-brand-purple-muted text-text-muted hover:text-white"
                                }`}
                              >
                                Ask AI
                              </button>
                            </div>

                            {/* Direct Editing Mode */}
                            {page.editMode === "direct" && (
                              <div className="space-y-4">
                                {/* Title */}
                                <div>
                                  <label className="text-xs text-text-muted uppercase tracking-wide mb-1 block">
                                    {page.pageNumber === 0 ? "Cover Title" : "Page Title"}
                                  </label>
                                  <input
                                    type="text"
                                    value={page.editTitle}
                                    onChange={(e) => updateEditField(page.id, "editTitle", e.target.value)}
                                    className="w-full bg-brand-dark border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors"
                                  />
                                </div>

                                {/* Image Description */}
                                <div>
                                  <label className="text-xs text-text-muted uppercase tracking-wide mb-1 block">Image Description</label>
                                  <textarea
                                    value={page.editImageDescription}
                                    onChange={(e) => updateEditField(page.id, "editImageDescription", e.target.value)}
                                    rows={3}
                                    className="w-full bg-brand-dark border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors resize-none"
                                  />
                                </div>

                                {/* Story Text (not for cover) */}
                                {page.pageNumber > 0 && (
                                  <div>
                                    <label className="text-xs text-text-muted uppercase tracking-wide mb-1 block">Story Text</label>
                                    <textarea
                                      value={page.editStoryText}
                                      onChange={(e) => updateEditField(page.id, "editStoryText", e.target.value)}
                                      rows={2}
                                      className="w-full bg-brand-dark border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors resize-none"
                                    />
                                  </div>
                                )}

                                <div className="flex gap-2">
                                  <button
                                    onClick={() => saveDirectEdits(page.id)}
                                    className="bg-accent-gold text-brand-dark font-bold px-4 py-2 rounded-lg hover:bg-accent-gold-light transition-colors flex items-center gap-2"
                                  >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                    Save Changes
                                  </button>
                                  <button
                                    onClick={() => cancelEditingPage(page.id)}
                                    className="text-text-muted font-bold px-4 py-2 rounded-lg hover:text-white transition-colors"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* AI Regeneration Mode */}
                            {page.editMode === "ai" && (
                              <div>
                                <label className="text-sm text-white font-bold mb-2 block">
                                  What changes would you like the AI to make?
                                </label>
                                <textarea
                                  value={page.editFeedback}
                                  onChange={(e) => updateEditFeedback(page.id, e.target.value)}
                                  placeholder="Describe the changes you want... e.g., 'Make the scene more dramatic' or 'Change the setting to a forest'"
                                  rows={3}
                                  className="w-full bg-brand-dark border border-brand-purple-muted rounded-xl px-4 py-3 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors resize-none mb-3"
                                />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => regeneratePage(page.id)}
                                    disabled={!page.editFeedback.trim() || page.isRegenerating}
                                    className="bg-accent-teal text-white font-bold px-4 py-2 rounded-lg hover:bg-accent-teal/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                                  >
                                    {page.isRegenerating ? (
                                      <>
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Updating...
                                      </>
                                    ) : (
                                      <>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                          <path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16" />
                                        </svg>
                                        Regenerate with AI
                                      </>
                                    )}
                                  </button>
                                  <button
                                    onClick={() => cancelEditingPage(page.id)}
                                    disabled={page.isRegenerating}
                                    className="text-text-muted font-bold px-4 py-2 rounded-lg hover:text-white transition-colors"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Regenerating overlay */}
                        {page.isRegenerating && !page.isEditing && (
                          <div className="p-4 bg-accent-teal/10 border-t border-accent-teal/30 flex items-center gap-3">
                            <div className="w-5 h-5 border-2 border-accent-teal border-t-transparent rounded-full animate-spin" />
                            <span className="text-accent-teal text-sm">Updating this page...</span>
                          </div>
                        )}
                      </div>
                    </div>
                        );
                      });
                    })()}
                  </div>

                  {/* Summary */}
                  <div className={`mt-6 rounded-2xl p-6 ${
                    scriptPages.every(p => p.isApproved)
                      ? "bg-green-500/20 border-2 border-green-500/50"
                      : "bg-red-500/20 border-2 border-red-500/50"
                  }`}>
                    {scriptPages.every(p => p.isApproved) ? (
                      <div className="text-center">
                        <div className="text-4xl mb-2">✅</div>
                        <p className="text-white font-bold text-lg">All pages approved!</p>
                        <p className="text-sm text-green-300">Click Continue to proceed to image generation.</p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="text-4xl mb-2">⚠️</div>
                        <p className="text-red-400 font-bold text-lg mb-2">
                          {scriptPages.filter(p => !p.isApproved).length} page(s) need approval
                        </p>
                        <p className="text-red-300 mb-4">
                          You must approve all pages before you can continue to generate images.
                        </p>
                        <button
                          onClick={approveAllPages}
                          className="bg-accent-gold text-brand-dark font-bold px-6 py-3 rounded-full hover:bg-accent-gold-light transition-colors"
                        >
                          Approve All Pages
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Step 4: Generate */}
          {currentStep === "generate" && (
            <div>
              <div className="text-center mb-10">
                <h1 className="text-4xl font-black text-white mb-3">
                  {isCreatingBook ? "Creating Your Book..." : "Generate Your Book"}
                </h1>
                <p className="text-lg text-text-muted max-w-2xl mx-auto">
                  {isCreatingBook
                    ? "Setting up your book for generation. You'll be redirected to My Books shortly."
                    : "Review your book details and start generating images."}
                </p>
              </div>

              {/* Error Display */}
              {bookCreationError && (
                <div className="bg-red-500/20 border border-red-500/50 rounded-2xl p-4 mb-6 text-center">
                  <p className="text-red-400 font-bold mb-2">Error Creating Book</p>
                  <p className="text-red-300 text-sm">{bookCreationError}</p>
                  <button
                    onClick={() => {
                      setBookCreationError(null);
                      createBookAndGenerate();
                    }}
                    className="mt-3 px-4 py-2 bg-red-500 text-white font-bold rounded-lg hover:bg-red-400 transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              )}

              {/* Creating Book Loading State */}
              {isCreatingBook && (
                <div className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-8 text-center mb-8">
                  <div className="w-16 h-16 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                  <h2 className="text-2xl font-black text-white mb-2">Starting Generation...</h2>
                  <p className="text-text-muted">Your book is being created. You&apos;ll see it on My Books shortly.</p>
                </div>
              )}

              {/* Pre-generation Confirmation */}
              {!isCreatingBook && !bookCreationError && (
                <div className="max-w-md mx-auto">
                  {/* Token Cost - Simplified */}
                  <div className="bg-gradient-to-br from-accent-gold/20 to-accent-gold/5 border border-accent-gold/30 rounded-3xl p-8 mb-6 text-center">
                    <div className="w-20 h-20 bg-accent-gold/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-gold">
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 6v6l4 2" />
                      </svg>
                    </div>
                    <h3 className="text-2xl font-black text-white mb-2">Confirm Generation</h3>
                    <p className="text-text-muted mb-4">This will use</p>
                    <div className="text-5xl font-black text-accent-gold mb-2">{scriptPages.length}</div>
                    <p className="text-text-muted">tokens</p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col gap-3">
                    <button
                      onClick={createBookAndGenerate}
                      disabled={isCreatingBook}
                      className="w-full bg-accent-gold text-brand-dark font-extrabold py-4 rounded-full text-lg hover:bg-accent-gold-light transition-colors inline-flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                      </svg>
                      Generate My Book
                    </button>
                    <button
                      onClick={prevStep}
                      className="w-full bg-brand-dark border border-brand-purple-muted text-white font-bold py-4 rounded-full text-lg hover:bg-brand-purple-muted transition-colors"
                    >
                      Go Back
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 6: Edit & Refine (Coming Soon) */}
          {currentStep === "edit" && (
            <div>
              <div className="text-center mb-10">
                <h1 className="text-4xl font-black text-white mb-3">
                  Edit & Refine
                </h1>
                <p className="text-lg text-text-muted max-w-2xl mx-auto">
                  Fine-tune your generated book pages and make adjustments.
                </p>
              </div>

              {/* Coming Soon Banner */}
              <div className="bg-gradient-to-br from-accent-gold/20 to-accent-teal/20 border-2 border-dashed border-accent-gold/50 rounded-3xl p-8 text-center">
                <div className="text-6xl mb-4">✏️</div>
                <h2 className="text-3xl font-black text-white mb-4">Coming Soon!</h2>
                <p className="text-lg text-text-muted max-w-2xl mx-auto mb-6">
                  After generation, you&apos;ll be able to edit individual pages, regenerate specific scenes,
                  adjust text overlays, and perfect your book before printing.
                </p>
                <div className="flex flex-wrap justify-center gap-4 text-sm text-text-muted">
                  <div className="flex items-center gap-2 bg-brand-dark px-4 py-2 rounded-full">
                    <span>🔄</span> Regenerate pages
                  </div>
                  <div className="flex items-center gap-2 bg-brand-dark px-4 py-2 rounded-full">
                    <span>📝</span> Edit text
                  </div>
                  <div className="flex items-center gap-2 bg-brand-dark px-4 py-2 rounded-full">
                    <span>🎨</span> Adjust styles
                  </div>
                  <div className="flex items-center gap-2 bg-brand-dark px-4 py-2 rounded-full">
                    <span>📖</span> Reorder pages
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div className="mt-10">
            {/* Blocking message */}
            {getBlockingMessage() && (
              <div className="mb-4 p-4 bg-red-500/20 border border-red-500/50 rounded-xl text-center">
                <p className="text-red-400 font-bold flex items-center justify-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 8v4M12 16h.01" />
                  </svg>
                  {getBlockingMessage()}
                </p>
              </div>
            )}

            <div className="flex justify-between items-center">
              <button
                onClick={prevStep}
                disabled={currentStepIndex === 0}
                className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-colors ${
                  currentStepIndex === 0
                    ? "opacity-50 cursor-not-allowed text-text-muted"
                    : "text-white hover:text-accent-gold"
                }`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                Back
              </button>

              {(currentStep === "crew" || currentStep === "describe" || currentStep === "script") && (
                <button
                  onClick={nextStep}
                  disabled={!canProceed()}
                  className={`flex items-center gap-2 px-8 py-4 rounded-full font-extrabold transition-colors ${
                    canProceed()
                      ? "bg-accent-gold text-brand-dark hover:bg-accent-gold-light"
                      : "bg-brand-purple-muted text-text-muted cursor-not-allowed"
                  }`}
                >
                  Continue
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Caricature Result Modal */}
      <CaricatureResultModal
        isOpen={showCaricatureResult}
        character={caricatureResultChar}
        onConfirm={handleCaricatureConfirm}
        onRegenerate={handleCaricatureRegenerate}
        onClose={() => {
          setShowCaricatureResult(false);
          setCaricatureResultChar(null);
        }}
        tokenBalance={99}
        isRegenerating={!!generatingCharacterId}
      />

      {/* Character Form Modal - for adding new characters */}
      <CharacterFormModal
        pendingCharacter={currentPendingCharacter}
        onUpdate={updatePendingCharacter}
        onSave={savePendingCharacter}
        onCancel={cancelPendingCharacter}
        remainingCount={remainingPendingCount}
      />

      {/* Image Picker Modal for adding references to pages */}
      {imagePickerPageId && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-6">
          <div className="bg-brand-purple-light rounded-3xl max-w-lg w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-brand-purple-muted sticky top-0 bg-brand-purple-light">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-black text-white">Add Image Reference</h3>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    referenceImages.length >= getMaxReferenceImages(pageCount)
                      ? "bg-accent-gold/20 text-accent-gold"
                      : "bg-brand-purple-muted text-white"
                  }`}>
                    {referenceImages.length}/{getMaxReferenceImages(pageCount)}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setImagePickerPageId(null);
                    setPendingUpload(null);
                    setPendingUploadName("");
                  }}
                  className="text-text-muted hover:text-white p-2"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <p className="text-text-muted text-sm mt-1">
                {referenceImages.length >= getMaxReferenceImages(pageCount)
                  ? "At image limit — increase page count to upload more"
                  : "Select an existing reference or upload a new one"
                }
              </p>
            </div>

            <div className="p-6">
              {/* Hidden file inputs */}
              <input
                ref={pageImageInputRef}
                type="file"
                accept="image/*"
                onChange={handlePageImageUpload}
                className="hidden"
              />
              <input
                ref={pageImageCameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePageImageUpload}
                className="hidden"
              />

              {/* Upload New Button - Shows camera/gallery options on mobile */}
              {referenceImages.length < getMaxReferenceImages(pageCount) ? (
                <div className="mb-6">
                  {isMobile ? (
                    <div className="space-y-3">
                      <p className="text-white font-bold text-center mb-3">Upload new image</p>
                      <button
                        type="button"
                        onClick={() => pageImageCameraRef.current?.click()}
                        className="w-full flex items-center gap-4 p-4 bg-brand-dark rounded-xl hover:bg-brand-purple-muted transition-colors"
                      >
                        <div className="w-10 h-10 bg-accent-gold/20 rounded-full flex items-center justify-center">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-gold">
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                            <circle cx="12" cy="13" r="4" />
                          </svg>
                        </div>
                        <div className="text-left">
                          <p className="text-white font-bold text-sm">Take Photo</p>
                          <p className="text-text-muted text-xs">Use your camera</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => pageImageInputRef.current?.click()}
                        className="w-full flex items-center gap-4 p-4 bg-brand-dark rounded-xl hover:bg-brand-purple-muted transition-colors"
                      >
                        <div className="w-10 h-10 bg-accent-teal/20 rounded-full flex items-center justify-center">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-teal">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                            <circle cx="8.5" cy="8.5" r="1.5" />
                            <polyline points="21 15 16 10 5 21" />
                          </svg>
                        </div>
                        <div className="text-left">
                          <p className="text-white font-bold text-sm">Choose from Gallery</p>
                          <p className="text-text-muted text-xs">Select an existing photo</p>
                        </div>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => pageImageInputRef.current?.click()}
                      className="w-full border-2 border-dashed border-accent-gold/50 hover:border-accent-gold rounded-xl p-4 text-center transition-colors"
                    >
                      <div className="text-accent-gold mb-2">
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto">
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </div>
                      <span className="text-white font-bold">Upload New Image</span>
                      <span className="block text-text-muted text-sm mt-1">JPG, PNG up to 10MB</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="mb-6 bg-brand-dark/50 rounded-xl p-4 text-center">
                  <div className="text-accent-gold/50 mb-2">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 16v-4M12 8h.01" />
                    </svg>
                  </div>
                  <span className="text-text-muted font-medium">Image limit reached</span>
                  <span className="block text-text-muted/70 text-sm mt-1">
                    Increase page count to add more reference images
                  </span>
                </div>
              )}

              {/* Pending Upload - Naming */}
              {pendingUpload && (
                <div className="mb-6 bg-brand-dark rounded-xl p-4">
                  <p className="text-white font-bold mb-3">Name this reference:</p>
                  <div className="flex gap-3 items-start">
                    <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0">
                      <img src={pendingUpload.url} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <input
                        type="text"
                        value={pendingUploadName}
                        onChange={(e) => setPendingUploadName(e.target.value)}
                        placeholder="e.g., Paris sunset, Forest path..."
                        className="w-full bg-brand-purple-light border border-brand-purple-muted rounded-lg px-3 py-2 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none"
                      />
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={confirmPageImageUpload}
                          className="bg-accent-gold text-brand-dark font-bold px-4 py-2 rounded-lg text-sm hover:bg-accent-gold-light transition-colors"
                        >
                          Add to page
                        </button>
                        <button
                          onClick={() => {
                            setPendingUpload(null);
                            setPendingUploadName("");
                          }}
                          className="text-text-muted font-bold px-4 py-2 rounded-lg text-sm hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Existing References */}
              {getAvailableImagesForPage(imagePickerPageId).length > 0 && (
                <div>
                  <p className="text-white font-bold mb-3">Or choose existing:</p>
                  <div className="grid grid-cols-3 gap-3">
                    {getAvailableImagesForPage(imagePickerPageId).map(ref => (
                      <button
                        key={ref.id}
                        onClick={() => addImageReferenceToPage(imagePickerPageId, ref.id)}
                        className="group relative aspect-square rounded-xl overflow-hidden border-2 border-brand-purple-muted hover:border-accent-gold transition-colors"
                      >
                        <img src={ref.url} alt={ref.displayName} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                          <span className="text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                            + Add
                          </span>
                        </div>
                        <div className="absolute top-1 left-1 bg-accent-gold text-brand-dark text-xs font-bold px-1.5 py-0.5 rounded">
                          {ref.id}
                        </div>
                        <div className="absolute inset-x-0 bottom-0 bg-black/70 px-2 py-1 text-xs text-white truncate">
                          {ref.displayName}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* No images available */}
              {getAvailableImagesForPage(imagePickerPageId).length === 0 && !pendingUpload && referenceImages.length > 0 && (
                <p className="text-text-muted text-center py-4">
                  All available references are already added to this page
                </p>
              )}

              {referenceImages.length === 0 && !pendingUpload && (
                <p className="text-text-muted text-center py-4">
                  No reference images uploaded yet. Upload one above!
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Token Insufficient Modal - at top level so it shows on any step */}
      {showTokenModal && tokenModalInfo && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setShowTokenModal(false)}
        >
          <div
            className="relative bg-brand-purple-light border border-brand-purple-muted rounded-3xl p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowTokenModal(false)}
              className="absolute top-4 right-4 w-10 h-10 bg-brand-dark hover:bg-brand-purple-muted rounded-full flex items-center justify-center transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-500">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </div>
              <h3 className="text-white font-bold text-xl mb-2">Not Enough Tokens</h3>
              <p className="text-text-muted">
                You need <span className="text-accent-gold font-bold">{tokenModalInfo.required}</span> tokens but only have <span className="text-white font-bold">{tokenModalInfo.balance}</span>.
              </p>
            </div>

            {/* Token balance bar */}
            <div className="bg-brand-dark rounded-xl p-4 mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-text-muted">Your balance</span>
                <span className="text-white font-bold">{tokenModalInfo.balance} tokens</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-text-muted">Required</span>
                <span className="text-accent-gold font-bold">{tokenModalInfo.required} tokens</span>
              </div>
              <div className="border-t border-brand-purple-muted pt-2 mt-2">
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">Need</span>
                  <span className="text-red-400 font-bold">{tokenModalInfo.required - tokenModalInfo.balance} more tokens</span>
                </div>
              </div>
            </div>

            {/* Coupon code input */}
            <div className="mb-4">
              <label className="block text-white font-bold mb-2 text-sm">Have a coupon code?</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Enter code..."
                  className="flex-1 bg-brand-dark border border-brand-purple-muted rounded-xl px-4 py-3 text-white placeholder-text-muted focus:border-accent-gold focus:ring-1 focus:ring-accent-gold focus:outline-none transition-colors uppercase"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && couponCode.trim()) {
                      redeemCoupon();
                    }
                  }}
                />
                <button
                  onClick={redeemCoupon}
                  disabled={!couponCode.trim() || isRedeemingCoupon}
                  className={`px-6 py-3 rounded-xl font-bold transition-colors ${
                    couponCode.trim() && !isRedeemingCoupon
                      ? "bg-accent-gold text-brand-dark hover:bg-accent-gold/90"
                      : "bg-brand-purple-muted text-text-muted cursor-not-allowed"
                  }`}
                >
                  {isRedeemingCoupon ? "..." : "Apply"}
                </button>
              </div>

              {/* Coupon feedback */}
              {couponError && (
                <p className="text-red-400 text-sm mt-2">{couponError}</p>
              )}
              {couponSuccess && (
                <p className="text-green-400 text-sm mt-2">{couponSuccess}</p>
              )}
            </div>

            {/* Check if they now have enough tokens */}
            {tokenModalInfo.balance >= tokenModalInfo.required ? (
              <button
                onClick={() => {
                  setShowTokenModal(false);
                  createBookAndGenerate();
                }}
                className="w-full py-4 bg-accent-gold text-brand-dark rounded-xl font-bold text-lg hover:bg-accent-gold/90 transition-colors"
              >
                Continue with Generation
              </button>
            ) : (
              <div className="space-y-3">
                <button
                  onClick={() => {
                    // Save state before redirecting
                    saveStateForTokenPurchase();
                    // Redirect to tokens page with return URL
                    router.push("/tokens?return=/create/custom");
                  }}
                  className="block w-full py-4 bg-accent-gold text-brand-dark rounded-xl font-bold text-lg text-center hover:bg-accent-gold/90 transition-colors"
                >
                  Buy Tokens
                </button>
                <button
                  onClick={() => setShowTokenModal(false)}
                  className="w-full py-3 border border-brand-purple-muted text-white rounded-xl font-medium hover:bg-brand-purple-muted transition-colors"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Script Regeneration Confirmation Modal */}
      {showRegenerateConfirm && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setShowRegenerateConfirm(false)}
        >
          <div
            className="bg-brand-purple-light rounded-3xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-500">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <h3 className="text-xl font-black text-white mb-2">Regenerate Script?</h3>
              <p className="text-text-muted mb-4">
                This will replace your current script with a new one based on your updated description.
              </p>
              <div className="bg-brand-dark rounded-xl p-4 mb-4">
                <p className="text-amber-400 font-bold text-sm mb-1">Warning</p>
                <p className="text-text-muted text-sm">
                  Your current script will be lost and cannot be recovered.
                </p>
              </div>
              <div className="bg-accent-gold/10 rounded-xl p-4">
                <p className="text-accent-gold font-bold">Cost: 1 token</p>
                <p className="text-text-muted text-xs mt-1">First generation is free, regeneration costs 1 token</p>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={confirmRegeneration}
                className="w-full py-4 bg-accent-gold text-brand-dark rounded-xl font-bold text-lg hover:bg-accent-gold/90 transition-colors"
              >
                Regenerate Script (1 token)
              </button>
              <button
                onClick={() => setShowRegenerateConfirm(false)}
                className="w-full py-3 border border-brand-purple-muted text-white rounded-xl font-medium hover:bg-brand-purple-muted transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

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
                  characterCameraInputRef.current?.click();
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
                  characterFileInputRef.current?.click();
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

export default function CustomStoryPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-brand-dark flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <CustomStoryPageInner />
    </Suspense>
  );
}
