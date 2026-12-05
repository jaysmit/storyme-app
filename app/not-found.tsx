import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="text-8xl font-black text-accent-gold mb-4">404</div>
          <h1 className="text-3xl font-bold text-white mb-4">
            Page not found
          </h1>
          <p className="text-text-muted mb-8">
            Looks like this page wandered off into another story. Let&apos;s get you back on track.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/"
              className="px-8 py-3 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold/90 transition-colors no-underline"
            >
              Go Home
            </Link>
            <Link
              href="/stories"
              className="px-8 py-3 border border-brand-purple-muted text-white font-bold rounded-full hover:bg-brand-purple-muted transition-colors no-underline"
            >
              Browse Stories
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
