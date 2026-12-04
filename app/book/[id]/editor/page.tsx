import { Suspense } from "react";
import BookEditorContent from "./BookEditorContent";

export default async function BookEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-dark flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-accent-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-text-muted">Loading editor...</p>
          </div>
        </div>
      }
    >
      <BookEditorContent bookId={id} />
    </Suspense>
  );
}
