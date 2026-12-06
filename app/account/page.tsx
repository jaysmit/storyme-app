"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import { createClient } from "@/lib/supabase/client";
import { showSuccess, showError } from "@/components/ui/Toast";

interface Profile {
  id: string;
  name: string | null;
  avatar_url: string | null;
}

export default function AccountPage() {
  const router = useRouter();
  const supabase = createClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // User state
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Profile editing
  const [displayName, setDisplayName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Email change
  const [newEmail, setNewEmail] = useState("");
  const [changingEmail, setChangingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Delete account
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Session management
  const [sessionInfo, setSessionInfo] = useState<{
    createdAt: string;
    lastSignIn: string;
  } | null>(null);
  const [signingOutAll, setSigningOutAll] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login?redirect=/account");
        return;
      }

      setUser(user);

      // Fetch profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      if (profileData) {
        setProfile(profileData);
        setDisplayName(profileData.name || "");
      }

      // Get session info
      setSessionInfo({
        createdAt: user.created_at,
        lastSignIn: user.last_sign_in_at || user.created_at,
      });

      setLoading(false);
    }
    fetchUser();
  }, [router, supabase]);

  // Sign out all devices
  const handleSignOutAll = async () => {
    setSigningOutAll(true);
    try {
      await supabase.auth.signOut({ scope: "global" });
      showSuccess("Signed out", "You have been signed out of all devices");
      router.push("/login");
    } catch (error) {
      showError("Sign out failed", error instanceof Error ? error.message : "Please try again");
      setSigningOutAll(false);
    }
  };

  // Profile update
  const handleSaveProfile = async () => {
    if (!user) return;

    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          name: displayName.trim() || null,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      setProfile((prev) => prev ? { ...prev, name: displayName.trim() || null } : null);
      showSuccess("Profile updated", "Your display name has been saved");
    } catch (error) {
      showError("Update failed", error instanceof Error ? error.message : "Please try again");
    } finally {
      setSavingProfile(false);
    }
  };

  // Avatar upload
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file
    if (!file.type.startsWith("image/")) {
      showError("Invalid file", "Please upload an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError("File too large", "Please upload an image under 5MB");
      return;
    }

    setUploadingAvatar(true);
    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/avatar-${Date.now()}.${fileExt}`;

      // Upload to Supabase storage (use photos bucket with avatar prefix)
      const { error: uploadError } = await supabase.storage
        .from("photos")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("photos")
        .getPublicUrl(fileName);

      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          avatar_url: publicUrl,
          updated_at: new Date().toISOString(),
        });

      if (profileError) throw profileError;

      setProfile((prev) => prev ? { ...prev, avatar_url: publicUrl } : null);
      showSuccess("Avatar updated", "Your profile picture has been saved");
    } catch (error) {
      showError("Upload failed", error instanceof Error ? error.message : "Please try again");
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Password change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      showError("Passwords do not match", "Please make sure your passwords match");
      return;
    }

    if (newPassword.length < 6) {
      showError("Password too short", "Password must be at least 6 characters");
      return;
    }

    setChangingPassword(true);
    try {
      // First verify current password by re-authenticating
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user?.email || "",
        password: currentPassword,
      });

      if (signInError) {
        showError("Current password incorrect", "Please enter your current password correctly");
        setChangingPassword(false);
        return;
      }

      // Update password
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      showSuccess("Password changed", "Your password has been updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      showError("Password change failed", error instanceof Error ? error.message : "Please try again");
    } finally {
      setChangingPassword(false);
    }
  };

  // Email change
  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newEmail || newEmail === user?.email) {
      showError("Invalid email", "Please enter a different email address");
      return;
    }

    setChangingEmail(true);
    try {
      const { error } = await supabase.auth.updateUser(
        { email: newEmail },
        { emailRedirectTo: `${window.location.origin}/account?email_changed=true` }
      );

      if (error) throw error;

      setEmailSent(true);
      showSuccess("Verification sent", "Check your new email to confirm the change");
    } catch (error) {
      showError("Email change failed", error instanceof Error ? error.message : "Please try again");
    } finally {
      setChangingEmail(false);
    }
  };

  // Delete account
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

  const initials = (profile?.name || user?.email?.split("@")[0] || "U").charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header />

      <main id="main-content" className="flex-1 py-16 px-6">
        <div className="max-w-2xl mx-auto space-y-8">
          <h1 className="text-4xl font-black text-white">Account Settings</h1>

          {/* Profile Section */}
          <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-6">Profile</h2>

            <div className="flex flex-col sm:flex-row gap-6">
              {/* Avatar */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt="Profile"
                      className="w-24 h-24 rounded-full object-cover border-2 border-brand-purple-muted"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-brand-purple-muted flex items-center justify-center text-3xl font-bold text-white">
                      {initials}
                    </div>
                  )}
                  {uploadingAvatar && (
                    <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                      <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="text-sm text-accent-gold hover:text-accent-gold-light disabled:opacity-50"
                >
                  {uploadingAvatar ? "Uploading..." : "Change photo"}
                </button>
              </div>

              {/* Name */}
              <div className="flex-1 space-y-4">
                <div>
                  <label className="block text-sm font-bold text-text-muted mb-2">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                  />
                  <p className="text-xs text-text-muted mt-1">
                    This is how your name will appear in the app
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-text-muted mb-2">
                    Email
                  </label>
                  <p className="text-white">{user?.email}</p>
                </div>

                <button
                  onClick={handleSaveProfile}
                  disabled={savingProfile || displayName === (profile?.name || "")}
                  className="px-6 py-2 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </div>
          </section>

          {/* Change Password Section */}
          <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-6">Change Password</h2>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-text-muted mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-text-muted mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                  placeholder="••••••••"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-text-muted mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                  placeholder="••••••••"
                />
                <p className="text-xs text-text-muted mt-1">
                  Password must be at least 6 characters
                </p>
              </div>

              <button
                type="submit"
                disabled={changingPassword || !currentPassword || !newPassword || !confirmPassword}
                className="px-6 py-2 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {changingPassword ? "Changing..." : "Change Password"}
              </button>
            </form>
          </section>

          {/* Change Email Section */}
          <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-6">Change Email</h2>

            {emailSent ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                </div>
                <p className="text-white font-bold mb-2">Verification email sent!</p>
                <p className="text-text-muted text-sm mb-4">
                  Check your inbox at <span className="text-white">{newEmail}</span> to confirm the change.
                </p>
                <button
                  onClick={() => {
                    setEmailSent(false);
                    setNewEmail("");
                  }}
                  className="text-accent-gold hover:text-accent-gold-light text-sm"
                >
                  Use a different email
                </button>
              </div>
            ) : (
              <form onSubmit={handleChangeEmail} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-text-muted mb-2">
                    Current Email
                  </label>
                  <p className="text-white">{user?.email}</p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-text-muted mb-2">
                    New Email
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-brand-dark border border-brand-purple-muted text-white placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-gold"
                    placeholder="new@example.com"
                  />
                  <p className="text-xs text-text-muted mt-1">
                    You will need to verify your new email address
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={changingEmail || !newEmail || newEmail === user?.email}
                  className="px-6 py-2 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {changingEmail ? "Sending..." : "Send Verification"}
                </button>
              </form>
            )}
          </section>

          {/* Security Section */}
          <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-6">Security</h2>

            {sessionInfo && (
              <div className="mb-6 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">Account created</span>
                  <span className="text-white">
                    {new Date(sessionInfo.createdAt).toLocaleDateString("en-AU", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">Last sign in</span>
                  <span className="text-white">
                    {new Date(sessionInfo.lastSignIn).toLocaleDateString("en-AU", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            )}

            <div className="border-t border-brand-purple-muted pt-6">
              <h3 className="text-sm font-bold text-text-muted mb-2">Sign out everywhere</h3>
              <p className="text-text-muted text-sm mb-4">
                Sign out of all devices and browsers where you are currently logged in.
              </p>
              <button
                onClick={handleSignOutAll}
                disabled={signingOutAll}
                className="px-6 py-2 border border-brand-purple-muted text-white font-bold rounded-full hover:bg-brand-purple-muted transition-colors disabled:opacity-50"
              >
                {signingOutAll ? "Signing out..." : "Sign Out All Devices"}
              </button>
            </div>
          </section>

          {/* Tokens & Transactions Section */}
          <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">Tokens & Transactions</h2>
            <p className="text-text-muted mb-4">
              View your token balance, purchase history, and usage details.
            </p>
            <a
              href="/account/transactions"
              className="inline-block px-6 py-2 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors"
            >
              View Transaction History
            </a>
          </section>

          {/* Your Data Section */}
          <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
            <h2 className="text-xl font-bold text-white mb-4">Your Data</h2>
            <p className="text-text-muted mb-4">
              Download a copy of all your data including your profile, characters, books, and activity history.
            </p>
            <a
              href="/api/account/export"
              download
              className="inline-block px-6 py-2 bg-accent-gold text-brand-dark font-bold rounded-full hover:bg-accent-gold-light transition-colors"
            >
              Download My Data
            </a>
          </section>

          {/* Danger Zone */}
          <section className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6">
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
          </section>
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
