"use client";

import React from "react";
import { AlertTriangle, Info, ShieldAlert, ShieldCheck, ShieldOff, type LucideIcon } from "lucide-react";
import type { Level, SignalStatus } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";

type Props = ({ status: SignalStatus; level?: never } | { level: Level; status?: never }) & {
  size?: "sm" | "lg";
};

const TONES = {
  clear: "bg-clear-50 text-clear",
  lost: "bg-lost-50 text-lost",
  disputed: "bg-disputed-50 text-disputed",
  muted: "bg-paper text-muted",
};

export function StatusChip(props: Props) {
  const { strings } = useLanguage();
  let tone: keyof typeof TONES;
  let Icon: LucideIcon;
  let label: string;

  if (props.status) {
    if (props.status === "DISPUTED") {
      tone = "disputed";
      Icon = ShieldAlert;
      label = strings.statusDisputed;
    } else if (props.status === "LOST") {
      tone = "lost";
      Icon = ShieldOff;
      label = strings.statusLost;
    } else {
      tone = "clear";
      Icon = ShieldCheck;
      label = strings.statusClear;
    }
  } else {
    switch (props.level) {
      case "high":
        tone = "disputed";
        Icon = AlertTriangle;
        label = strings.levelHigh;
        break;
      case "medium":
        tone = "lost";
        Icon = AlertTriangle;
        label = strings.levelMedium;
        break;
      case "confirm":
        tone = "lost";
        Icon = Info;
        label = strings.levelConfirm;
        break;
      default:
        tone = "muted";
        Icon = Info;
        label = strings.levelInfo;
    }
  }

  const size =
    props.size === "lg" ? "gap-2 px-4 py-2 text-section font-bold" : "gap-1 px-2.5 py-1 text-caption font-semibold";
  const iconSize = props.size === "lg" ? "h-6 w-6" : "h-3.5 w-3.5";

  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full ${size} ${TONES[tone]}`}>
      <Icon aria-hidden className={`${iconSize} shrink-0`} />
      {label}
    </span>
  );
}
