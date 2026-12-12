"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, ShieldCheck, ShieldOff } from "lucide-react";
import type { AlertLevel, MinistryCode, SignalStatus } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";

export function SignalBadge({ status, size = "md" }: { status: SignalStatus; size?: "sm" | "md" }) {
  const { strings } = useLanguage();
  const sizeClass = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs";

  if (status === "DISPUTED") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 font-bold tracking-wide text-red-700 ${sizeClass}`}
      >
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        {strings.signalDisputed}
      </span>
    );
  }

  if (status === "LOST") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 font-bold tracking-wide text-amber-800 ${sizeClass}`}
      >
        <ShieldOff className="h-3.5 w-3.5 shrink-0" />
        {strings.signalLost}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 font-bold tracking-wide text-teal-800 ${sizeClass}`}
    >
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
      {strings.signalClear}
    </span>
  );
}

export function AlertLevelBadge({ level }: { level: AlertLevel }) {
  switch (level) {
    case "HIGH":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
          <AlertTriangle className="h-3 w-3" />
          High Risk
        </span>
      );
    case "MEDIUM":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
          <AlertTriangle className="h-3 w-3" />
          Medium Risk
        </span>
      );
    case "CONFIRM":
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
          <Info className="h-3 w-3" />
          Please Confirm
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
          <Info className="h-3 w-3" />
          Info
        </span>
      );
  }
}

export function MinistryBadge({ code }: { code: MinistryCode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-navy-100 bg-navy-100/70 px-2 py-0.5 text-[11px] font-bold tracking-wide text-navy-900">
      {code}
    </span>
  );
}

export function StatusPill({
  status,
  tone = "neutral",
}: {
  status: string;
  tone?: "good" | "warn" | "danger" | "neutral";
}) {
  const styles = {
    good: "border-emerald-200 bg-emerald-50 text-emerald-800",
    warn: "border-amber-200 bg-amber-50 text-amber-800",
    danger: "border-red-200 bg-red-50 text-red-700",
    neutral: "border-slate-200 bg-slate-100 text-slate-700",
  }[tone];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${styles}`}
    >
      {tone === "good" && <CheckCircle2 className="h-3 w-3" />}
      {status}
    </span>
  );
}
