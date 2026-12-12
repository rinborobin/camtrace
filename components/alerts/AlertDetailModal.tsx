"use client";

import React from "react";
import type { Alert, Footprint, RespondResult } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";
import { Sheet } from "@/components/mobile/Sheet";
import { AlertDetailFlow } from "./AlertDetailFlow";

interface AlertDetailModalProps {
  alert: Alert | null;
  footprint?: Footprint | null;
  onClose: () => void;
  onResponded: (result: RespondResult, response: "me" | "not_me") => void;
}

/** The alert detail as a bottom sheet over the current screen. */
export function AlertDetailModal({ alert, footprint, onClose, onResponded }: AlertDetailModalProps) {
  const { strings } = useLanguage();
  return (
    <Sheet open={alert !== null} onClose={onClose} title={strings.alertDetailTitle}>
      {alert && (
        <AlertDetailFlow
          key={alert.id}
          alert={alert}
          footprint={footprint}
          onResponded={onResponded}
          onClose={onClose}
        />
      )}
    </Sheet>
  );
}
