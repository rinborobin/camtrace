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
    <span className={`tabular inline-flex items-center gap-1.5 ${className}`}>
      <span>{revealed ? value : maskDocumentNumber(value)}</span>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setRevealed((prev) => !prev);
        }}
        className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full px-2 text-caption font-semibold tracking-normal text-royal hover:bg-royal-50"
        aria-label={revealed ? strings.hideId : strings.revealId}
      >
        {revealed ? <EyeOff aria-hidden className="h-3.5 w-3.5" /> : <Eye aria-hidden className="h-3.5 w-3.5" />}
        <span>
          {revealed ? strings.hideId : strings.revealId}
        </span>
      </button>
    </span>
  );
}
