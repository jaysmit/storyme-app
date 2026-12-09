"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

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

export default function BookPDFPage() {
  const params = useParams();
  const router = useRouter();
  const bookId = params.id as string;

  const [book, setBook] = useState<BookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imagesLoaded, setImagesLoaded] = useState(0);

  useEffect(() => {
    const fetchBook = async () => {
      try {
        const res = await fetch(`/api/books/${bookId}/editor-regenerate`);
        if (!res.ok) {
          throw new Error("Failed to load book");
        }
        const data = await res.json();

        setBook({
          id: data.bookId,
          title: data.title || "My Storybook",
          previewPages: data.previewPages || [],
          personalizedPages: data.personalizedPages || [],
          isCustomStory: data.isCustomStory || false,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load book");
      } finally {
        setLoading(false);
      }
    };

    fetchBook();
  }, [bookId]);

  const getPageText = (pageNumber: number): string => {
    const page = book?.personalizedPages.find((p) => p.page_number === pageNumber);
    return page?.story_text || "";
  };

  const handlePrint = () => {
    window.print();
  };

  const totalImages = book?.previewPages.length || 0;
  const allImagesLoaded = imagesLoaded >= totalImages;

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

  return (
    <>
      {/* Print controls - hidden when printing */}
      <div className="print:hidden fixed top-0 left-0 right-0 bg-white border-b shadow-sm z-50 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href={`/book/${bookId}/editor`}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-1"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to Editor
            </Link>
            <h1 className="text-lg font-semibold text-gray-900">{book.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            {!allImagesLoaded && (
              <span className="text-sm text-gray-500">
                Loading images... ({imagesLoaded}/{totalImages})
              </span>
            )}
            <button
              onClick={handlePrint}
              disabled={!allImagesLoaded}
              className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 ${
                allImagesLoaded
                  ? "bg-purple-600 text-white hover:bg-purple-700"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              {allImagesLoaded ? "Print / Save as PDF" : "Loading..."}
            </button>
          </div>
        </div>
      </div>

      {/* Spacer for fixed header */}
      <div className="print:hidden h-16" />

      {/* Book pages for printing */}
      <div className="bg-white min-h-screen">
        <div className="max-w-4xl mx-auto py-8 px-4 print:p-0 print:max-w-none">
          {sortedPages.map((page, index) => {
            const isCover = page.page_number === 0;
            const pageText = getPageText(page.page_number);

            return (
              <div
                key={page.page_number}
                className={`bg-white mb-8 print:mb-0 print:page-break-after-always ${
                  index === sortedPages.length - 1 ? "print:page-break-after-auto" : ""
                }`}
              >
                {/* Page content */}
                <div className="print:h-screen print:flex print:flex-col print:justify-center print:items-center print:p-8">
                  {/* Image */}
                  <div className={`${isCover ? "max-w-md mx-auto" : "max-w-2xl mx-auto"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={page.url}
                      alt={isCover ? "Cover" : `Page ${page.page_number}`}
                      className="w-full h-auto rounded-lg shadow-lg print:shadow-none print:rounded-none"
                      onLoad={() => setImagesLoaded((prev) => prev + 1)}
                      onError={() => setImagesLoaded((prev) => prev + 1)}
                    />
                  </div>

                  {/* Story text (not on cover) */}
                  {!isCover && pageText && (
                    <div className="max-w-2xl mx-auto mt-6 print:mt-8">
                      <p
                        className="text-lg md:text-xl text-gray-800 leading-relaxed text-center"
                        style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
                      >
                        {pageText}
                      </p>
                    </div>
                  )}

                  {/* Page number (not on cover) */}
                  {!isCover && (
                    <div className="text-center mt-6 print:mt-auto print:pt-4">
                      <span className="text-sm text-gray-400 print:text-gray-600">
                        {page.page_number}
                      </span>
                    </div>
                  )}
                </div>

                {/* Preview separator (hidden when printing) */}
                {index < sortedPages.length - 1 && (
                  <div className="print:hidden border-b border-gray-200 my-8" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Print styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 0;
          }

          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .print\\:page-break-after-always {
            page-break-after: always;
          }

          .print\\:page-break-after-auto {
            page-break-after: auto;
          }
        }
      `}</style>
    </>
  );
}
