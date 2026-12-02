export default function Loading() {
  return (
    <div className="min-h-screen bg-brand-dark flex items-center justify-center">
      <div className="text-center">
        <div className="relative w-16 h-16 mx-auto mb-4">
          {/* Spinning star */}
          <svg
            className="w-16 h-16 animate-spin"
            viewBox="0 0 24 24"
            fill="#F4C95D"
            style={{ animationDuration: "2s" }}
          >
            <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
          </svg>
        </div>
        <p className="text-text-muted animate-pulse">Loading...</p>
      </div>
    </div>
  );
}
