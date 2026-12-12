"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { IconX } from "@tabler/icons-react";

export default function ImagePreview({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-x-0 bottom-3 top-16 z-[30] flex items-center justify-center bg-black/35 p-3 backdrop-blur-[2px] sm:bottom-5 sm:p-5 md:top-20" style={{ zIndex: 30 }}
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-full max-w-[min(94vw,960px)] items-center justify-center rounded-2xl border border-border/70 bg-background/95 p-2 shadow-2xl sm:p-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image preview"
          className="absolute right-2 top-2 z-10 flex size-10 items-center justify-center rounded-full border border-border/70 bg-background/90 text-foreground shadow-md transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <IconX size={22} />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="max-h-[calc(100dvh-8rem)] max-w-[88vw] select-none rounded-xl object-contain sm:max-h-[calc(100dvh-9rem)] sm:max-w-[min(88vw,920px)]"
        />
      </div>
    </div>,
    document.body
  );
}
