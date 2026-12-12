"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import type { Alert, Footprint, RespondResult } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";
import { AlertDetailFlow } from "./AlertDetailFlow";

interface AlertDetailModalProps {
  alert: Alert | null;
  footprint?: Footprint | null;
  onClose: () => void;
  onResponded: (result: RespondResult, response: "me" | "not_me") => void;
}

export function AlertDetailModal({
  alert,
  footprint,
  onClose,
  onResponded,
}: AlertDetailModalProps) {
  const { strings } = useLanguage();

  useEffect(() => {
    if (!alert) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [alert, onClose]);

  if (!alert) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={strings.alertDetailTitle}
      onClick={onClose}
    >
      <div
        className="animate-fade-in-up max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {strings.alertDetailTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <AlertDetailFlow
          alert={alert}
          footprint={footprint}
          onResponded={onResponded}
          onClose={onClose}
        />
      </div>
    </div>
  );
}
