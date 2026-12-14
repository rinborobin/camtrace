"use client";

import React, { useState } from "react";
import { Fingerprint, ShieldAlert, ShieldCheck, ShieldOff } from "lucide-react";
import type { SignalStatus } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";
import { MaskedValue } from "@/components/ui/MaskedValue";
import { Guilloche } from "./Guilloche";

const BAND = {
  CLEAR: { cls: "bg-clear", icon: ShieldCheck },
  LOST: { cls: "bg-lost", icon: ShieldOff },
  DISPUTED: { cls: "bg-disputed", icon: ShieldAlert },
} as const;

export interface IdPassProps {
  nameEn: string;
  nameKh: string;
  idNumber?: string;
  status: SignalStatus;
}

/** The one bold element: an ID-card-shaped pass whose bottom band is the bank signal. */
export function IdPass({ nameEn, nameKh, idNumber, status }: IdPassProps) {
  const { lang, strings } = useLanguage();
  const [initialStatus] = useState(status);
  const band = BAND[status];
  const BandIcon = band.icon;
  const word =
    status === "DISPUTED" ? strings.statusDisputed : status === "LOST" ? strings.statusLost : strings.statusClear;
  const desc =
    status === "DISPUTED"
      ? strings.signalDisputedDesc
      : status === "LOST"
        ? strings.signalLostDesc
        : strings.signalClearDesc;

  return (
    <section
      aria-label={`${strings.idPassLabel}: ${word}`}
      className="relative mx-4 overflow-hidden rounded-pass bg-royal text-white shadow-lift"
    >
      <Guilloche className="pointer-events-none absolute -right-16 -top-20 h-72 w-72" />
      <div className="relative flex aspect-[1.9/1] flex-col justify-between p-5">
        <div className="flex items-center justify-between">
          <span className="text-secondary font-semibold text-white/80">{strings.idPassLabel}</span>
          <Fingerprint aria-hidden className="h-6 w-6 text-white/70" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-title font-bold leading-tight [overflow-wrap:anywhere]">
            {lang === "km" ? nameKh : nameEn}
          </p>
          <p className="mt-0.5 text-secondary text-white/80 [overflow-wrap:anywhere]">
            {lang === "km" ? nameEn : nameKh}
          </p>
          {idNumber && (
            <MaskedValue
              value={idNumber}
              className="tabular mt-2 text-body tracking-wider text-white [&_button]:text-white/80 [&_button:hover]:bg-white/10"
            />
          )}
        </div>
      </div>
      <div
        key={status}
        role="status"
        className={`relative flex items-start gap-3 px-5 py-3.5 ${band.cls} ${
          status !== initialStatus ? "animate-band-reveal" : ""
        }`}
      >
        <BandIcon aria-hidden className="mt-0.5 h-6 w-6 shrink-0" />
        <div className="min-w-0">
          <p className="text-row font-bold">{word}</p>
          <p className="text-secondary text-white/90">{desc}</p>
        </div>
      </div>
    </section>
  );
}
