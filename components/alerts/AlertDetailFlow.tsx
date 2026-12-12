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
import type { Alert, Footprint, Institution, RespondResult, RuleId } from "@/lib/types";
import { respondToAlert } from "@/lib/api";
import { formatDate, formatDateTime, formatScorePercent } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AlertLevelBadge, MinistryBadge, SignalBadge } from "@/components/ui/Badges";
import { MaskedValue } from "@/components/ui/MaskedValue";

interface AlertDetailFlowProps {
  alert: Alert;
  footprint?: Footprint | null;
  onResponded?: (result: RespondResult, response: "me" | "not_me") => void;
  onClose?: () => void;
}

export function inferAlertMinistries(rule: RuleId): Institution[] {
  switch (rule) {
    case "used_after_lost":
    case "failed_face_match":
    case "mule_pattern":
      return ["MOI", "NBC"];
    case "new_business":
    case "ghost_company":
      return ["MOC"];
    case "vehicle_transfer":
      return ["MPWT"];
    case "nssf_failed":
      return ["MLVT"];
    default:
      return ["MOI"];
  }
}

export function AlertDetailFlow({
  alert,
  footprint,
  onResponded,
  onClose,
}: AlertDetailFlowProps) {
  const { lang, strings } = useLanguage();
  const [step, setStep] = useState<"review" | "confirm_not_me">("review");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localDecision, setLocalDecision] = useState<{
    response: "me" | "not_me";
    caseId: string | null;
  } | null>(null);

  const ministries = inferAlertMinistries(alert.rule);
  const effectiveResponse = localDecision?.response ?? alert.response;
  const effectiveCaseId = localDecision ? localDecision.caseId : alert.caseId;

  const linkedCheck =
    alert.recordRef.type === "verification"
      ? footprint?.checks.find((c) => c.id === alert.recordRef.id)
      : undefined;
  const linkedBusiness =
    alert.recordRef.type === "organization"
      ? footprint?.businesses.find((b) => b.id === alert.recordRef.id)
      : undefined;
  const linkedDocument = linkedCheck?.document_id
    ? footprint?.documents.find((d) => d.id === linkedCheck.document_id)
    : footprint?.documents[0];
  const linkedLostReport = linkedDocument
    ? footprint?.lostReports.find((r) => r.document_id === linkedDocument.id)
    : footprint?.lostReports[0];

  const handleRespond = async (decision: "me" | "not_me") => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await respondToAlert(alert.id, {
        response: decision,
        reason: decision === "not_me" && reason.trim() ? reason.trim() : undefined,
      });
      setLocalDecision({ response: decision, caseId: result.caseId });
      setStep("review");
      onResponded?.(result, decision);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your response.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Alert header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <AlertLevelBadge level={alert.level} />
          {ministries.map((m) => (
            <MinistryBadge key={m} code={m} />
          ))}
        </div>
        <h2 className="text-lg font-extrabold leading-snug text-navy-900">{alert.title}</h2>
        <p className="text-sm leading-relaxed text-slate-600">{alert.detail}</p>
        <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          {formatDateTime(alert.createdAt, lang)}
        </p>
      </div>

      {/* Recorded Evidence Box (resolved from Footprint via recordRef) */}
      {(linkedCheck || linkedBusiness || linkedDocument) && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <FileWarning className="h-3.5 w-3.5 text-navy-900" />
            {strings.evidenceHeading}
          </h3>

          <dl className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
            {linkedCheck && (
              <>
                <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                  <dt className="text-[11px] font-medium text-slate-500">Institution</dt>
                  <dd className="mt-0.5 flex items-center gap-1.5 font-bold text-slate-900">
                    <Building2 className="h-3.5 w-3.5 text-teal-700" />
                    {linkedCheck.requesterName}
                  </dd>
                </div>

                <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                  <dt className="text-[11px] font-medium text-slate-500">Checked At</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {formatDateTime(linkedCheck.checked_at, lang)}
                  </dd>
                </div>

                {typeof linkedCheck.face_moi_score === "number" && (
                  <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                    <dt className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <ScanFace className="h-3.5 w-3.5" />
                        {strings.faceMatch}
                      </span>
                      <span
                        className={`font-bold ${
                          linkedCheck.face_moi_score < 0.6 ? "text-red-600" : "text-teal-700"
                        }`}
                      >
                        {formatScorePercent(linkedCheck.face_moi_score)}
                      </span>
                    </dt>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          linkedCheck.face_moi_score < 0.6 ? "bg-red-600" : "bg-teal-600"
                        }`}
                        style={{ width: `${Math.round(linkedCheck.face_moi_score * 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {typeof linkedCheck.liveness_score === "number" && (
                  <div className="rounded-xl bg-white p-2.5 shadow-2xs">
                    <dt className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                      <span>{strings.liveness}</span>
                      <span
                        className={`font-bold ${
                          linkedCheck.liveness_score < 0.6 ? "text-red-600" : "text-teal-700"
                        }`}
                      >
                        {formatScorePercent(linkedCheck.liveness_score)}
                      </span>
                    </dt>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          linkedCheck.liveness_score < 0.6 ? "bg-red-600" : "bg-teal-600"
                        }`}
                        style={{ width: `${Math.round(linkedCheck.liveness_score * 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {linkedDocument && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs sm:col-span-2">
                <dt className="text-[11px] font-medium text-slate-500">ID Document</dt>
                <dd className="mt-0.5 flex items-center justify-between font-semibold text-slate-900">
                  <MaskedValue value={linkedDocument.document_number} />
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                    {linkedDocument.status}
                  </span>
                </dd>
              </div>
            )}

            {alert.rule === "used_after_lost" && linkedLostReport && (
              <div className="rounded-xl border border-red-200 bg-red-50/70 p-2.5 sm:col-span-2">
                <dt className="text-[11px] font-bold uppercase tracking-wide text-red-700">
                  Reported Lost Earlier
                </dt>
                <dd className="mt-0.5 text-xs font-semibold text-red-900">
                  Reported lost on {formatDateTime(linkedLostReport.reported_at, lang)} — check
                  occurred after the loss report.
                </dd>
              </div>
            )}

            {linkedBusiness && (
              <div className="rounded-xl bg-white p-2.5 shadow-2xs sm:col-span-2">
                <dt className="text-[11px] font-medium text-slate-500">Registered Business</dt>
                <dd className="mt-0.5 font-bold text-slate-900">{linkedBusiness.legal_name}</dd>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  {linkedBusiness.company_registration_date && (
                    <span>
                      Registered: {formatDate(linkedBusiness.company_registration_date, lang)}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${
                      linkedBusiness.tax
                        ? "bg-teal-50 text-teal-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {linkedBusiness.tax
                      ? `TIN: ${linkedBusiness.tax.tin}`
                      : strings.noTaxWarning}
                  </span>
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
            Reporting unauthorized use routes a case to {ministries.join(" + ")} and warns banks.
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
              Case → <strong className="text-navy-900">{ministries.join(", ")}</strong>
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

          <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 p-3 text-xs">
            <div>
              <span className="block text-[11px] font-medium text-slate-500">
                {strings.caseIdLabel}
              </span>
              <span className="mt-0.5 block font-mono font-bold text-navy-900">
                {effectiveCaseId ?? "PENDING"}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-medium text-slate-500">
                {strings.routedToLabel}
              </span>
              <div className="mt-0.5 flex flex-wrap gap-1">
                {ministries.map((m) => (
                  <MinistryBadge key={m} code={m} />
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-100 bg-red-50/70 px-3 py-2.5">
            <span className="text-xs font-semibold text-red-900">{strings.bankSignalUpdated}</span>
            <SignalBadge status="DISPUTED" size="sm" />
          </div>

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
