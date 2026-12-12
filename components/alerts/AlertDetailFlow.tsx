"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileWarning,
  ScanFace,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { AlertItem, AlertRespondResult } from "@/lib/types";
import { respondToAlert } from "@/lib/api";
import { formatDate, formatDateTime, formatScorePercent } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AlertLevelBadge, MinistryBadge, SignalBadge } from "@/components/ui/Badges";
import { MaskedValue } from "@/components/ui/MaskedValue";

interface AlertDetailFlowProps {
  personId: string;
  alert: AlertItem;
  onResponded?: (updated: AlertRespondResult) => void;
  onClose?: () => void;
}

export function AlertDetailFlow({
  personId,
  alert,
  onResponded,
  onClose,
}: AlertDetailFlowProps) {
  const { lang, strings } = useLanguage();
  const [step, setStep] = useState<"review" | "confirm_not_me">("review");
  const [reason, setReason] = useState(alert.reason ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localResult, setLocalResult] = useState<AlertRespondResult | null>(null);

  const effectiveResponse = localResult?.response ?? alert.response;
  const effectiveCaseId = localResult?.caseId ?? alert.caseId;
  const effectiveRoutedTo = localResult?.routedTo ?? alert.routedTo;
  const effectiveStatus = localResult?.status ?? alert.caseStatus ?? "ROUTED";

  const title = lang === "km" ? alert.title_kh : alert.title;
  const detail = lang === "km" ? alert.detail_kh : alert.detail;
  const ev = alert.evidence;

  const handleRespond = async (decision: "me" | "not_me") => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await respondToAlert(personId, alert, {
        response: decision,
        reason: decision === "not_me" && reason.trim() ? reason.trim() : undefined,
      });
      setLocalResult(result);
      setStep("review");
      onResponded?.(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your response.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Alert header */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <AlertLevelBadge level={alert.level} />
          <MinistryBadge code={alert.routedTo} />
          {alert.alsoNotify?.map((m) => (
            <span
              key={m}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
            >
              + {m}
            </span>
          ))}
        </div>
        <h2 className="text-lg font-extrabold leading-snug text-navy-900">{title}</h2>
        <p className="text-sm leading-relaxed text-slate-600">{detail}</p>
        <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          {formatDateTime(alert.createdAt, lang)}
        </p>
      </div>

      {/* Recorded Evidence Box */}
      {ev && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <FileWarning className="h-3.5 w-3.5 text-navy-900" />
            {strings.evidenceHeading}
          </h3>

          <dl className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
            {ev.institutionName && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                <dt className="text-[11px] font-medium text-slate-500">Institution / Source</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-bold text-slate-900">
                  <Building2 className="h-3.5 w-3.5 text-teal-700" />
                  {ev.institutionName}
                </dd>
              </div>
            )}

            {ev.purpose && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                <dt className="text-[11px] font-medium text-slate-500">Purpose</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{ev.purpose}</dd>
              </div>
            )}

            {ev.documentNumber && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                <dt className="text-[11px] font-medium text-slate-500">ID Document</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  <MaskedValue value={ev.documentNumber} />
                </dd>
              </div>
            )}

            {ev.checkedAt && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                <dt className="text-[11px] font-medium text-slate-500">Checked At</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {formatDateTime(ev.checkedAt, lang)}
                </dd>
              </div>
            )}

            {ev.reportedLostAt && (
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-2.5 sm:col-span-2">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-red-700">
                  Reported Lost Earlier
                </dt>
                <dd className="mt-0.5 text-xs font-semibold text-red-900">
                  Reported lost on {formatDateTime(ev.reportedLostAt, lang)} — check occurred AFTER
                  loss report.
                </dd>
              </div>
            )}

            {typeof ev.faceMoiScore === "number" && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                <dt className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <ScanFace className="h-3.5 w-3.5" />
                    {strings.faceMatch}
                  </span>
                  <span
                    className={`font-bold ${
                      ev.faceMoiScore < 0.6 ? "text-red-600" : "text-teal-700"
                    }`}
                  >
                    {formatScorePercent(ev.faceMoiScore)}
                  </span>
                </dt>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      ev.faceMoiScore < 0.6 ? "bg-red-600" : "bg-teal-600"
                    }`}
                    style={{ width: `${Math.round(ev.faceMoiScore * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {typeof ev.livenessScore === "number" && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                <dt className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                  <span>{strings.liveness}</span>
                  <span
                    className={`font-bold ${
                      ev.livenessScore < 0.6 ? "text-red-600" : "text-teal-700"
                    }`}
                  >
                    {formatScorePercent(ev.livenessScore)}
                  </span>
                </dt>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      ev.livenessScore < 0.6 ? "bg-red-600" : "bg-teal-600"
                    }`}
                    style={{ width: `${Math.round(ev.livenessScore * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {ev.businessName && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs sm:col-span-2">
                <dt className="text-[11px] font-medium text-slate-500">Registered Business</dt>
                <dd className="mt-0.5 font-bold text-slate-900">{ev.businessName}</dd>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  {ev.registrationDate && (
                    <span>Registered: {formatDate(ev.registrationDate, lang)}</span>
                  )}
                  {ev.taxStatus && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                      Tax: {ev.taxStatus}
                    </span>
                  )}
                </div>
              </div>
            )}
          </dl>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Decision / Result Area */}
      {effectiveResponse === null && step === "review" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-sm font-bold text-navy-900">{strings.questionPrompt}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Reporting unauthorized use notifies {alert.routedTo} and immediately warns banks.
          </p>
          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep("confirm_not_me")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              <ShieldAlert className="h-4 w-4" />
              {strings.thisWasNotMe}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleRespond("me")}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {strings.itWasMe}
            </button>
          </div>
        </div>
      )}

      {effectiveResponse === null && step === "confirm_not_me" && (
        <div className="animate-fade-in-up rounded-2xl border-2 border-red-200 bg-red-50/40 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <h3 className="text-sm font-extrabold text-red-900">{strings.notMeConfirmTitle}</h3>
              <p className="mt-1 text-xs leading-relaxed text-red-800">
                {strings.notMeConfirmDesc}
              </p>
            </div>
          </div>

          <div className="mt-3.5">
            <label
              htmlFor={`reason-${alert.id}`}
              className="block text-xs font-semibold text-slate-700"
            >
              {strings.reasonLabel}
            </label>
            <textarea
              id={`reason-${alert.id}`}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={strings.reasonPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
            <span className="rounded-md bg-white px-2 py-1 shadow-2xs">
              Case → <strong className="text-navy-900">{alert.routedTo}</strong>
            </span>
            <span className="rounded-md bg-white px-2 py-1 shadow-2xs">
              Bank Signal → <strong className="text-red-700">DISPUTED</strong>
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleRespond("not_me")}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              <ShieldAlert className="h-4 w-4" />
              {submitting ? strings.submitting : strings.submitReport}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setStep("review")}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {strings.cancel}
            </button>
          </div>
        </div>
      )}

      {effectiveResponse === "me" && (
        <div className="animate-fade-in-up rounded-2xl border border-teal-200 bg-teal-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <h3 className="text-sm font-bold text-teal-900">{strings.markedAsMeTitle}</h3>
              <p className="mt-1 text-xs text-teal-800">{strings.markedAsMeDesc}</p>
            </div>
          </div>
        </div>
      )}

      {effectiveResponse === "not_me" && (
        <div className="animate-fade-in-up space-y-3 rounded-2xl border-2 border-red-200 bg-white p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
              <XCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-red-900">{strings.caseCreatedTitle}</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {strings.caseCreatedDesc}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-3">
            <div>
              <span className="block text-[11px] font-medium text-slate-500">
                {strings.caseIdLabel}
              </span>
              <span className="mt-0.5 block font-mono font-bold text-navy-900">
                {effectiveCaseId ?? "CT-MOI-2026-0412"}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-slate-500">
                {strings.routedToLabel}
              </span>
              <span className="mt-0.5 inline-flex items-center gap-1 font-bold text-navy-900">
                <MinistryBadge code={effectiveRoutedTo} />
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="block text-[11px] font-medium text-slate-500">
                {strings.caseStatusLabel}
              </span>
              <span className="mt-0.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                {effectiveStatus}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-100 bg-red-50/70 px-3 py-2.5">
            <span className="text-xs font-semibold text-red-900">{strings.bankSignalUpdated}</span>
            <SignalBadge status="DISPUTED" size="sm" />
          </div>

          {(reason || alert.reason) && (
            <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <span className="font-semibold text-slate-500">Your note: </span>
              {reason || alert.reason}
            </div>
          )}

          <p className="text-[11px] font-medium text-slate-500">{strings.proofNotice}</p>

          <div className="flex flex-col gap-2 sm:flex-row">
            {effectiveCaseId && (
              <Link
                href={`/disputes/${encodeURIComponent(effectiveCaseId)}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-600"
              >
                {strings.trackCase}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-navy-800"
              >
                {strings.backToDashboard}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
