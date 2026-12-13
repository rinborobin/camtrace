"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { Button } from "./Button";

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { strings } = useLanguage();
  return (
    <div role="alert" className="mx-4 mt-6 rounded-group border border-line bg-card p-5 text-center">
      <AlertTriangle aria-hidden className="mx-auto h-8 w-8 text-disputed" />
      <h2 className="mt-2 text-row font-bold text-ink">{strings.errorTitle}</h2>
      <p className="mt-1 text-secondary text-muted [overflow-wrap:anywhere]">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          {strings.tryAgain}
        </Button>
      )}
    </div>
  );
}
