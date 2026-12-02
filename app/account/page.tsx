"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { createClient } from "@/lib/supabase/client";
import { showSuccess, showError } from "@/components/ui/Toast";

export default function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login?redirect=/account");
        return;
      }

      setUser(user);
      setLoading(false);
    }
    fetchUser();
  }, [router]);

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== "DELETE") {
      showError("Confirmation required", "Please type DELETE to confirm");
      return;
    }

    setDeleting(true);

    try {
      const res = await fetch("/api/account/delete", {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete account");
      }

      showSuccess("Account deleted", "Your account has been permanently deleted");

      // Sign out and redirect
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/");
    } catch (error) {
      showError("Deletion failed", error instanceof Error ? error.message : "Please try again");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-dark">
        <Header />
        <main className="container mx-auto px-4 py-12">
          <div className="animate-pulse text-center text-text-muted">Loading...</div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header />

      <main className="flex-1 py-16 px-6">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-4xl font-black text-white mb-8">Account Settings</h1>

          {/* Account Info */}
          <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 mb-8">
            <h2 className="text-xl font-bold text-white mb-4">Your Account</h2>
            <div className="text-text-muted">
              <p><span className="text-white">Email:</span> {user?.email}</p>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6">
            <h2 className="text-xl font-bold text-red-400 mb-4">Danger Zone</h2>
            <p className="text-text-muted mb-4">
              Once you delete your account, there is no going back. This will permanently delete:
            </p>
            <ul className="text-text-muted mb-6 space-y-1">
              <li>• All your characters and their photos</li>
              <li>• All your books and generated images</li>
              <li>• Your token balance</li>
              <li>• Your account and login</li>
            </ul>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="px-6 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-colors"
            >
              Delete My Account
            </button>
          </div>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-brand-purple rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-4">Delete Account?</h3>
            <p className="text-text-muted mb-6">
              This action cannot be undone. All your data will be permanently deleted.
            </p>

            <div className="mb-6">
              <label className="block text-sm text-text-muted mb-2">
                Type <span className="text-red-400 font-bold">DELETE</span> to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="DELETE"
                disabled={deleting}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmText("");
                }}
                disabled={deleting}
                className="flex-1 py-3 border border-brand-purple-muted text-white rounded-xl hover:bg-brand-purple-muted transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleting || deleteConfirmText !== "DELETE"}
                className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? "Deleting..." : "Delete Forever"}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
