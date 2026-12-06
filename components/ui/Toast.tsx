"use client";

import { useEffect, useState } from "react";

export interface ToastMessage {
  id: string;
  type: "error" | "success" | "warning" | "info";
  title: string;
  message?: string;
  duration?: number; // ms, 0 = persistent
}

// Global toast state
let toastListeners: ((toasts: ToastMessage[]) => void)[] = [];
let currentToasts: ToastMessage[] = [];

export function showToast(toast: Omit<ToastMessage, "id">) {
  const id = Math.random().toString(36).substring(2, 9);
  const newToast: ToastMessage = { ...toast, id };
  currentToasts = [...currentToasts, newToast];
  toastListeners.forEach((listener) => listener(currentToasts));

  // Auto-dismiss after duration (default 5s, 0 = persistent)
  const duration = toast.duration ?? 5000;
  if (duration > 0) {
    setTimeout(() => {
      dismissToast(id);
    }, duration);
  }
}

export function dismissToast(id: string) {
  currentToasts = currentToasts.filter((t) => t.id !== id);
  toastListeners.forEach((listener) => listener(currentToasts));
}

// Convenience functions
export function showError(title: string, message?: string, duration?: number) {
  showToast({ type: "error", title, message, duration: duration ?? 8000 });
}

export function showSuccess(title: string, message?: string) {
  showToast({ type: "success", title, message, duration: 4000 });
}

export function showWarning(title: string, message?: string) {
  showToast({ type: "warning", title, message, duration: 6000 });
}

// Toast container component
export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const listener = (newToasts: ToastMessage[]) => setToasts([...newToasts]);
    toastListeners.push(listener);
    return () => {
      toastListeners = toastListeners.filter((l) => l !== listener);
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 max-w-md"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          aria-atomic="true"
          className={`
            rounded-lg p-4 shadow-lg border backdrop-blur-sm animate-slide-in
            ${toast.type === "error" ? "bg-red-900/90 border-red-500 text-red-100" : ""}
            ${toast.type === "success" ? "bg-green-900/90 border-green-500 text-green-100" : ""}
            ${toast.type === "warning" ? "bg-yellow-900/90 border-yellow-500 text-yellow-100" : ""}
            ${toast.type === "info" ? "bg-blue-900/90 border-blue-500 text-blue-100" : ""}
          `}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="font-semibold flex items-center gap-2">
                {toast.type === "error" && <span>⚠️</span>}
                {toast.type === "success" && <span>✓</span>}
                {toast.type === "warning" && <span>⚡</span>}
                {toast.type === "info" && <span>ℹ</span>}
                {toast.title}
              </div>
              {toast.message && (
                <p className="text-sm mt-1 opacity-90">{toast.message}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-white/70 hover:text-white text-xl leading-none"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
