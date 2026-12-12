"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
} from "lucide-react";
import type { DisputeCase } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { MinistryBadge, SignalBadge } from "@/components/ui/Badges";

export function CaseStatusView({ dispute }: { dispute: DisputeCase }) {
  const { lang, strings } = useLanguage();
  const title = lang === "km" ? dispute.title_kh : dispute.title;

  return (
    <div className="space-y-4">
      {/* Top Case Summary Card */}
      <section className="rounded-3xl bg-navy-900 p-5 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-xs font-bold text-teal-200">
            <FileCheck2 className="h-3.5 w-3.5" />
            {dispute.caseId}
          </span>
          <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-navy-950">
            {dispute.status.replace("_", " ")}
          </span>
        </div>

        <h1 className="mt-3 text-lg font-extrabold leading-snug">{title}</h1>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-200">
          <span>{strings.routedToLabel}:</span>
          <MinistryBadge code={dispute.routedTo} />
          {dispute.alsoNotify?.map((m) => (
            <span
              key={m}
              className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-slate-200"
            >
              + {m}
            </span>
          ))}
        </div>

        <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-300">
          <Clock className="h-3.5 w-3.5" />
          Filed {formatDateTime(dispute.createdAt, lang)}
        </p>
      </section>

      {/* Live Fraud Shield Bank Signal Banner */}
      <section className="rounded-2xl border-2 border-red-200 bg-red-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-red-900">
              {strings.bankSignalUpdated}
            </span>
          </div>
          <SignalBadge status={dispute.signalStatus} size="sm" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-red-900">
          {strings.caseCreatedDesc}
        </p>

        <Link
          href="/bank"
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-navy-800"
        >
          <Building2 className="h-4 w-4 text-teal-300" />
          Check on Bank Onboarding Screen
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      {/* Citizen Submitted Note */}
      {dispute.reason && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Citizen statement
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-800">{dispute.reason}</p>
        </section>
      )}

      {/* Case Routing Timeline */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          {strings.caseTimelineHeading}
        </h2>

        <ol className="mt-4 space-y-4">
          {dispute.history.map((item, index) => {
            const isLast = index === dispute.history.length - 1;
            const label = lang === "km" ? item.label_kh : item.label;

            return (
              <li key={`${item.actor}-${index}`} className="relative flex gap-3">
                {!isLast && (
                  <span
                    className={`absolute left-[11px] top-6 h-full w-0.5 ${
                      item.done ? "bg-teal-200" : "bg-slate-200"
                    }`}
                    aria-hidden="true"
                  />
                )}
                <div className="relative z-10 mt-0.5 shrink-0">
                  {item.done ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-50">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 pb-1">
                  <p
                    className={`text-sm font-bold leading-snug ${
                      item.done ? "text-navy-900" : "text-slate-700"
                    }`}
                  >
                    {label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {item.actor}
                    {item.done ? ` · ${formatDateTime(item.at, lang)}` : " · In progress"}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <p className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-center text-xs font-medium text-slate-500">
        {strings.proofNotice}
      </p>
    </div>
  );
}
