"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

/**
 * Bottom sheet. Uses position: fixed, which the phone frame (a transformed
 * ancestor) turns into "pinned to the phone screen" on the laptop.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const { strings } = useLanguage();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div
        aria-hidden
        onClick={onClose}
        className="animate-scrim-in absolute inset-0 bg-ink/50"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="animate-sheet-in relative flex max-h-[92%] w-full flex-col rounded-t-sheet bg-paper shadow-lift outline-none"
      >
        <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-2">
          <span aria-hidden className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-line" />
          <h2 className="pt-3 text-section font-bold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={strings.close}
            className="press mt-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-card text-muted hover:text-ink"
          >
            <X aria-hidden className="h-5 w-5" />
          </button>
        </div>
        <div className="no-scrollbar overflow-y-auto overscroll-contain pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}
