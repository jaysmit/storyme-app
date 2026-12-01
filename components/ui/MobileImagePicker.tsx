"use client";

import { useRef, useState, useEffect } from "react";

interface MobileImagePickerProps {
  onImageSelected: (file: File, dataUrl: string) => void;
  accept?: string;
  maxSizeMB?: number;
  className?: string;
  children?: React.ReactNode;
  buttonText?: string;
  disabled?: boolean;
}

/**
 * MobileImagePicker - Shows separate Camera and Gallery options on mobile
 * On desktop, shows a standard file picker
 */
export default function MobileImagePicker({
  onImageSelected,
  accept = "image/*",
  maxSizeMB = 10,
  className = "",
  children,
  buttonText = "Upload Image",
  disabled = false,
}: MobileImagePickerProps) {
  const [showOptions, setShowOptions] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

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

  // Close modal when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        setShowOptions(false);
      }
    };
    if (showOptions) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showOptions]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size
    if (file.size > maxSizeMB * 1024 * 1024) {
      alert(`File is too large. Maximum size is ${maxSizeMB}MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      onImageSelected(file, dataUrl);
    };
    reader.readAsDataURL(file);

    // Reset inputs for future selections
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
    setShowOptions(false);
  };

  const handleClick = () => {
    if (disabled) return;

    if (isMobile) {
      // Show options modal on mobile
      setShowOptions(true);
    } else {
      // On desktop, just open file picker
      galleryInputRef.current?.click();
    }
  };

  return (
    <>
      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept={accept}
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Trigger element - either children or default button */}
      {children ? (
        <div onClick={handleClick} className={className}>
          {children}
        </div>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={disabled}
          className={`${className} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          {buttonText}
        </button>
      )}

      {/* Mobile options modal */}
      {showOptions && isMobile && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end justify-center">
          <div
            ref={modalRef}
            className="bg-brand-purple-light rounded-t-3xl w-full max-w-md animate-slide-up"
          >
            <div className="p-4 border-b border-brand-purple-muted">
              <div className="w-12 h-1.5 bg-brand-purple-muted rounded-full mx-auto" />
            </div>

            <div className="p-4 space-y-3">
              {/* Camera option */}
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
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
                onClick={() => galleryInputRef.current?.click()}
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
                onClick={() => setShowOptions(false)}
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
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </>
  );
}
