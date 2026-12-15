"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { printEvents } from "@/lib/analytics";

interface PreviewPage {
  page_number: number;
  url: string;
  title?: string;
}

interface PersonalizedPage {
  page_number: number;
  story_text: string;
}

interface BookData {
  id: string;
  title: string;
  previewPages: PreviewPage[];
  personalizedPages: PersonalizedPage[];
  isCustomStory: boolean;
}

// Print format configurations
type PrintFormat = "letter-landscape" | "a5-booklet" | "a4-storybook" | "square-8x8";

interface PrintFormatConfig {
  name: string;
  description: string;
  targetWidth: number;
  targetHeight: number;
  pageCSS: string;
  aspectRatio: string;
  instructions?: string[];
}

const PRINT_FORMATS: Record<PrintFormat, PrintFormatConfig> = {
  "a5-booklet": {
    name: "A5 Booklet (Recommended)",
    description: "Print on A4, fold to make booklet. Best for square images.",
    targetWidth: 850,
    targetHeight: 850,
    pageCSS: "@page { size: A4 landscape; }",
    aspectRatio: "1/1",
    instructions: [
      "Print on A4 paper (landscape orientation)",
      "Print double-sided (flip on short edge)",
      "Fold sheets in half and staple the spine",
      "Result: A5 booklet with square images"
    ],
  },
  "letter-landscape": {
    name: "Letter Landscape (US)",
    description: "Standard US Letter size, landscape orientation.",
    targetWidth: 1100,
    targetHeight: 850,
    pageCSS: "@page { size: 11in 8.5in; }",
    aspectRatio: "11/8.5",
  },
  "a4-storybook": {
    name: "A4 Portrait",
    description: "Square image at top, text below.",
    targetWidth: 1000,
    targetHeight: 1000,
    pageCSS: "@page { size: A4 portrait; }",
    aspectRatio: "1/1",
  },
  "square-8x8": {
    name: "8×8 Square",
    description: "Full bleed square pages for custom print services.",
    targetWidth: 800,
    targetHeight: 800,
    pageCSS: "@page { size: 8in 8in; }",
    aspectRatio: "1/1",
  },
};

const JPEG_QUALITY = 0.65; // 65% quality

export default function BookPDFPage() {
  const params = useParams();
  const router = useRouter();
  const bookId = params.id as string;

  const [book, setBook] = useState<BookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [compressedImages, setCompressedImages] = useState<Map<string, string>>(new Map());
  const [compressionProgress, setCompressionProgress] = useState(0);
  const [compressionStatus, setCompressionStatus] = useState<"idle" | "compressing" | "done">("idle");
  const [showSettings, setShowSettings] = useState(false);
  const [estimatedSize, setEstimatedSize] = useState<string>("");
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>("");
  const [printFormat, setPrintFormat] = useState<PrintFormat>("a5-booklet");

  const formatConfig = PRINT_FORMATS[printFormat];

  // Generate QR code on mount
  useEffect(() => {
    QRCode.toDataURL("https://fableandme.com", {
      width: 200,
      margin: 1,
      color: {
        dark: "#1a1a2e",
        light: "#ffffff",
      },
    }).then(setQrCodeDataUrl).catch(console.error);
  }, []);

  // Compress a single image using current format settings
  const compressImage = useCallback((url: string, targetWidth: number, targetHeight: number): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";

      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }

        // Calculate scaling to fill (cover) - crops excess
        const scale = Math.max(targetWidth / img.width, targetHeight / img.height);
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;
        const x = (targetWidth - scaledWidth) / 2;
        const y = (targetHeight - scaledHeight) / 2;

        ctx.drawImage(img, x, y, scaledWidth, scaledHeight);

        // Convert to compressed JPEG
        const compressed = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        resolve(compressed);
      };

      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = url;
    });
  }, []);

  // Auto-compress all images using current format settings
  const compressAllImages = useCallback(async (pages: PreviewPage[], config: PrintFormatConfig) => {
    setCompressionStatus("compressing");
    setCompressionProgress(0);

    const compressed = new Map<string, string>();
    let totalSize = 0;

    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      try {
        const compressedUrl = await compressImage(page.url, config.targetWidth, config.targetHeight);
        compressed.set(page.url, compressedUrl);

        // Estimate size (base64 is ~33% larger than binary)
        const base64Size = compressedUrl.length * 0.75;
        totalSize += base64Size;

        setCompressionProgress(Math.round(((i + 1) / pages.length) * 100));
      } catch (err) {
        console.error("Failed to compress image:", err);
        // Keep original on failure
        compressed.set(page.url, page.url);
      }
    }

    // Estimate final PDF size (images + overhead)
    const estimatedPdfSize = totalSize + (pages.length * 5000); // ~5KB overhead per page for text
    const sizeMB = (estimatedPdfSize / (1024 * 1024)).toFixed(1);
    setEstimatedSize(`~${sizeMB}MB`);

    setCompressedImages(compressed);
    setCompressionStatus("done");
  }, [compressImage]);

  useEffect(() => {
    const fetchBook = async () => {
      try {
        const res = await fetch(`/api/books/${bookId}/editor-regenerate`);
        if (!res.ok) {
          throw new Error("Failed to load book");
        }
        const data = await res.json();

        const bookData: BookData = {
          id: data.bookId,
          title: data.title || "My Storybook",
          previewPages: data.previewPages || [],
          personalizedPages: data.personalizedPages || [],
          isCustomStory: data.isCustomStory || false,
        };

        setBook(bookData);

        // Track PDF page visit
        printEvents.pdfPageVisited(bookId);

        // Auto-start compression with default format
        if (bookData.previewPages.length > 0) {
          compressAllImages(bookData.previewPages, PRINT_FORMATS["a5-booklet"]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load book");
      } finally {
        setLoading(false);
      }
    };

    fetchBook();
  }, [bookId]);

  // Recompress when format changes
  useEffect(() => {
    if (book && book.previewPages.length > 0) {
      compressAllImages(book.previewPages, formatConfig);
    }
  }, [printFormat, book, compressAllImages, formatConfig]);

  const getPageText = (pageNumber: number): string => {
    const page = book?.personalizedPages.find((p) => p.page_number === pageNumber);
    return page?.story_text || "";
  };

  const handlePrint = () => {
    // Track PDF export with format
    printEvents.pdfExported(bookId, printFormat);
    window.print();
  };

  const getImageUrl = (originalUrl: string): string => {
    return compressedImages.get(originalUrl) || originalUrl;
  };

  const isReady = compressionStatus === "done";

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading book...</p>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error || "Book not found"}</p>
          <button
            onClick={() => router.back()}
            className="text-purple-600 hover:underline"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  const sortedPages = [...book.previewPages].sort(
    (a, b) => a.page_number - b.page_number
  );

  const interiorPages = sortedPages.filter(p => p.page_number !== 0);
  const totalPdfPages = 1 + (interiorPages.length * 2) + 1; // +1 for marketing back page

  return (
    <>
      {/* Print controls */}
      <div className="print:hidden fixed top-0 left-0 right-0 bg-white border-b shadow-sm z-50 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href={`/book/${bookId}/print`}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-1"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </Link>
            <h1 className="text-lg font-semibold text-gray-900 truncate">{book.title}</h1>
          </div>
          <div className="flex items-center gap-2">
            {/* Compression status */}
            {compressionStatus === "compressing" && (
              <div className="flex items-center gap-2 text-sm text-purple-600">
                <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                <span>Compressing {compressionProgress}%</span>
              </div>
            )}

            {compressionStatus === "done" && (
              <span className="text-sm text-green-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                {estimatedSize}
              </span>
            )}

            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`px-3 py-2 rounded-lg flex items-center gap-1 transition-colors ${
                showSettings
                  ? "bg-purple-100 text-purple-700"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>

            <button
              onClick={handlePrint}
              disabled={!isReady}
              className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
                isReady
                  ? "bg-purple-600 text-white hover:bg-purple-700"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              {isReady ? "Save PDF" : "Preparing..."}
            </button>
          </div>
        </div>
      </div>

      {/* Settings panel */}
      {showSettings && (
        <div className="print:hidden fixed top-16 right-4 bg-white border shadow-xl rounded-xl p-5 z-50 w-96 max-h-[80vh] overflow-y-auto">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900">Print Settings</h3>
            <button onClick={() => setShowSettings(false)} className="p-1 hover:bg-gray-100 rounded">
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-4 text-sm">
            {/* Format selector */}
            <div>
              <p className="font-medium text-gray-900 mb-2">Print Format</p>
              <div className="space-y-2">
                {(Object.keys(PRINT_FORMATS) as PrintFormat[]).map((format) => (
                  <label
                    key={format}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      printFormat === format
                        ? "border-purple-500 bg-purple-50"
                        : "border-gray-200 hover:border-purple-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="printFormat"
                      value={format}
                      checked={printFormat === format}
                      onChange={() => setPrintFormat(format)}
                      className="mt-1 accent-purple-600"
                    />
                    <div>
                      <p className="font-medium text-gray-900">{PRINT_FORMATS[format].name}</p>
                      <p className="text-gray-600 text-xs">{PRINT_FORMATS[format].description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Format-specific instructions */}
            {formatConfig.instructions && (
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                <p className="font-medium text-amber-900 mb-2">How to Print:</p>
                <ol className="text-amber-800 space-y-1 list-decimal list-inside">
                  {formatConfig.instructions.map((instruction, i) => (
                    <li key={i} className="text-xs">{instruction}</li>
                  ))}
                </ol>
              </div>
            )}

            <div className="p-3 bg-purple-50 rounded-lg">
              <p className="font-medium text-purple-900 mb-2">Print Dialog Settings:</p>
              <ul className="text-purple-800 space-y-1">
                <li>• <strong>Destination:</strong> Save as PDF</li>
                <li>• <strong>Layout:</strong> {printFormat === "a4-storybook" ? "Portrait" : "Landscape"}</li>
                <li>• <strong>Paper:</strong> {printFormat.includes("a4") || printFormat.includes("a5") ? "A4" : printFormat === "square-8x8" ? "8×8 Custom" : "Letter"}</li>
                <li>• <strong>Margins:</strong> None</li>
                <li>• <strong>Background:</strong> ON</li>
              </ul>
            </div>

            <div className="p-3 bg-green-50 rounded-lg">
              <p className="font-medium text-green-900 mb-1">Auto-Compressed</p>
              <p className="text-green-700 text-xs">
                Images optimized for {formatConfig.targetWidth}×{formatConfig.targetHeight}px at 65% JPEG quality.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Progress banner while compressing */}
      {compressionStatus === "compressing" && (
        <div className="print:hidden bg-purple-50 border-b border-purple-200 px-4 py-3 mt-14">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-purple-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-purple-600 h-full transition-all duration-300"
                  style={{ width: `${compressionProgress}%` }}
                />
              </div>
              <span className="text-sm text-purple-700 font-medium w-16">{compressionProgress}%</span>
            </div>
            <p className="text-xs text-purple-600 mt-1">
              Compressing images for smaller PDF...
            </p>
          </div>
        </div>
      )}

      {/* Ready banner */}
      {compressionStatus === "done" && (
        <div className="print:hidden bg-green-50 border-b border-green-200 px-4 py-3 mt-14">
          <div className="max-w-5xl mx-auto flex items-center justify-between">
            <p className="text-sm text-green-800">
              <strong>Ready to print!</strong> Images compressed for small file size.
            </p>
            <span className="text-sm font-bold text-green-700 bg-green-100 px-3 py-1 rounded-full">
              {totalPdfPages} pages • {estimatedSize}
            </span>
          </div>
        </div>
      )}

      <div className="print:hidden h-4" />

      {/* Book pages */}
      <div className="bg-gray-100 min-h-screen print:bg-white print:min-h-0">
        <div className="max-w-5xl mx-auto py-6 px-4 print:p-0 print:max-w-none">

          {/* Cover page */}
          {sortedPages.find(p => p.page_number === 0) && (
            <div className="pdf-page bg-white mb-6 shadow-lg print:shadow-none print:mb-0 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getImageUrl(sortedPages.find(p => p.page_number === 0)!.url)}
                alt="Cover"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Interior pages - Text on even (left), Image on odd (right) */}
          {interiorPages.map((page) => {
            const pageText = getPageText(page.page_number);

            return (
              <div key={page.page_number}>
                {/* Text page (even page number = left side when opened) */}
                <div className="pdf-page pdf-text-page bg-[#fdfcfa] mb-6 shadow-lg print:shadow-none print:mb-0 relative flex items-center justify-center">
                  <div className="p-8 md:p-16 max-w-3xl text-center">
                    {pageText ? (
                      <p className="text-xl md:text-2xl lg:text-3xl text-gray-800 leading-relaxed font-serif">
                        {pageText}
                      </p>
                    ) : (
                      <p className="text-xl text-gray-300 italic print:hidden">
                        (No text)
                      </p>
                    )}
                  </div>
                  <span className="absolute bottom-3 right-4 text-sm text-gray-400">
                    {page.page_number}
                  </span>
                </div>

                {/* Image page (odd page number = right side when opened) */}
                <div className="pdf-page bg-white mb-6 shadow-lg print:shadow-none print:mb-0 overflow-hidden relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getImageUrl(page.url)}
                    alt={`Page ${page.page_number}`}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-3 right-4 text-sm text-gray-400 font-medium print:text-gray-500">
                    {page.page_number}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Marketing back page */}
          <div className="pdf-page pdf-marketing-page mb-6 shadow-lg print:shadow-none print:mb-0 relative overflow-hidden">
            {/* Gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#1a1a2e] via-[#2d2d44] to-[#1a1a2e]" />

            {/* Decorative elements */}
            <div className="absolute top-0 left-0 w-64 h-64 bg-gradient-to-br from-amber-500/20 to-transparent rounded-full -translate-x-1/2 -translate-y-1/2" />
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-gradient-to-tl from-purple-500/20 to-transparent rounded-full translate-x-1/3 translate-y-1/3" />
            <div className="absolute top-1/4 right-1/4 w-32 h-32 bg-gradient-to-br from-teal-500/10 to-transparent rounded-full" />

            {/* Content */}
            <div className="relative h-full flex flex-col items-center justify-center text-center px-8 py-12">
              {/* Logo */}
              <div className="mb-6">
                <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
                  Fable <span className="text-amber-400">&</span> Me
                </h2>
                <p className="text-amber-400/80 text-lg mt-1 tracking-widest uppercase">
                  Personalised Storybooks
                </p>
              </div>

              {/* Main headline */}
              <div className="mb-8">
                <p className="text-2xl md:text-3xl text-white/90 font-light leading-relaxed max-w-lg">
                  Create your own magical story starring the ones you love
                </p>
              </div>

              {/* QR Code */}
              {qrCodeDataUrl && (
                <div className="bg-white p-4 rounded-2xl shadow-2xl mb-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrCodeDataUrl}
                    alt="Scan to visit fableandme.com"
                    className="w-32 h-32 md:w-40 md:h-40"
                  />
                </div>
              )}

              {/* Call to action */}
              <div className="space-y-3">
                <p className="text-white/70 text-sm uppercase tracking-wider">
                  Scan to create your story
                </p>
                <p className="text-amber-400 text-xl font-semibold">
                  fableandme.com
                </p>
              </div>

              {/* Features */}
              <div className="mt-8 flex flex-wrap justify-center gap-4 text-white/60 text-sm">
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  AI-Generated Art
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Custom Characters
                </span>
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Printed Books
                </span>
              </div>

              {/* Tagline */}
              <p className="absolute bottom-6 text-white/40 text-xs">
                Every child deserves to be the hero of their own story
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="print:hidden bg-gray-50 border-t px-4 py-4">
        <div className="max-w-5xl mx-auto text-center text-sm text-gray-500">
          Print double-sided &bull; Text on left, illustrations on right when opened
        </div>
      </div>

      {/* Print styles - dynamic based on format */}
      <style jsx global>{`
        .pdf-page {
          aspect-ratio: ${formatConfig.aspectRatio};
          width: 100%;
        }

        .font-serif {
          font-family: Georgia, 'Times New Roman', serif;
        }

        @media print {
          ${formatConfig.pageCSS}

          html, body {
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }

          .print\\:hidden {
            display: none !important;
          }

          .pdf-page {
            ${printFormat === "letter-landscape" ? "width: 11in !important; height: 8.5in !important;" : ""}
            ${printFormat === "a5-booklet" ? "width: 148mm !important; height: 148mm !important;" : ""}
            ${printFormat === "a4-storybook" ? "width: 210mm !important; height: 297mm !important;" : ""}
            ${printFormat === "square-8x8" ? "width: 8in !important; height: 8in !important;" : ""}
            aspect-ratio: unset !important;
            page-break-after: always !important;
            break-after: page !important;
            margin: 0 !important;
            box-shadow: none !important;
          }

          .pdf-page:last-child {
            page-break-after: auto !important;
            break-after: auto !important;
          }

          .pdf-page img {
            width: 100% !important;
            height: ${printFormat === "a4-storybook" ? "60% !important" : "100% !important"};
            object-fit: cover !important;
          }

          .pdf-text-page p {
            font-size: ${printFormat === "a5-booklet" ? "14pt" : "24pt"} !important;
            line-height: 1.5 !important;
          }

          .pdf-marketing-page {
            background: linear-gradient(135deg, #1a1a2e 0%, #2d2d44 50%, #1a1a2e 100%) !important;
          }
        }
      `}</style>
    </>
  );
}
