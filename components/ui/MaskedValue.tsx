"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { maskDocumentNumber } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";

export function MaskedValue({
  value,
  className = "",
}: {
  value: string;
  className?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const { strings } = useLanguage();

  return (
    <span className={`inline-flex items-center gap-1.5 font-mono ${className}`}>
      <span>{revealed ? value : maskDocumentNumber(value)}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setRevealed((prev) => !prev);
        }}
        className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-sans text-[11px] font-medium text-teal-700 hover:bg-teal-50"
        aria-label={revealed ? strings.hideId : strings.revealId}
      >
        {revealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
        <span className="sr-only sm:not-sr-only">
          {revealed ? strings.hideId : strings.revealId}
        </span>
      </button>
    </span>
  );
}
