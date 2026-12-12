"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  FileWarning,
  FolderOpen,
  ScanFace,
  ShieldAlert,
} from "lucide-react";
import type { Alert, Footprint, Institution, RespondResult, RuleId } from "@/lib/types";
import { respondToAlert } from "@/lib/api";
import { formatDate, formatDateTime, formatScorePercent } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { Button } from "@/components/mobile/Button";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { StatusChip } from "@/components/mobile/StatusChip";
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

function MinistryChips({ codes }: { codes: Institution[] }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {codes.map((m) => (
        <span key={m} className="rounded-full bg-royal-50 px-2.5 py-1 text-caption font-bold text-royal">
          {m}
        </span>
      ))}
    </span>
  );
}

export function AlertDetailFlow({ alert, footprint, onResponded }: AlertDetailFlowProps) {
  const { lang, strings } = useLanguage();
  const [step, setStep] = useState<"review" | "reason">("review");
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState<null | "me" | "not_me">(null);
  const [error, setError] = useState<string | null>(null);
  const [local, setLocal] = useState<{ response: "me" | "not_me"; caseId: string | null } | null>(null);

  const ministries = inferAlertMinistries(alert.rule);
  const response = local?.response ?? alert.response;
  const caseId = local ? local.caseId : alert.caseId;

  const check =
    alert.recordRef.type === "verification"
      ? footprint?.checks.find((c) => c.id === alert.recordRef.id)
      : undefined;
  const business =
    alert.recordRef.type === "organization"
      ? footprint?.businesses.find((b) => b.id === alert.recordRef.id)
      : undefined;
  const document = check?.document_id
    ? footprint?.documents.find((d) => d.id === check.document_id)
    : check
      ? footprint?.documents[0]
      : undefined;
  const lostReport = document
    ? footprint?.lostReports.find((r) => r.document_id === document.id)
    : undefined;

  const respond = async (decision: "me" | "not_me") => {
    setPending(decision);
    setError(null);
    try {
      const result = await respondToAlert(alert.id, {
        response: decision,
        reason: decision === "not_me" && reason.trim() ? reason.trim() : undefined,
      });
      setLocal({ response: decision, caseId: result.caseId });
      setStep("review");
      onResponded?.(result, decision);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send your answer.");
    } finally {
      setPending(null);
    }
  };

  const lowFace = typeof check?.face_moi_score === "number" && check.face_moi_score < 0.6;
  const lowLive = typeof check?.liveness_score === "number" && check.liveness_score < 0.6;

  return (
    <div className="space-y-6">
      <div className="space-y-2 px-4">
        <StatusChip level={alert.level} />
        <h3 className="text-title font-bold leading-tight text-ink [text-wrap:balance]">{alert.title}</h3>
        <p className="text-body text-muted">{alert.detail}</p>
        <p className="tabular flex items-center gap-1.5 text-secondary text-muted">
          <Clock aria-hidden className="h-4 w-4" />
          {formatDateTime(alert.createdAt, lang)}
        </p>
      </div>

      {(check || business || document) && (
        <ListGroup header={strings.whatRecordShows}>
          {check && (
            <ListRow icon={Building2} title={check.requesterName} detail={strings.whoChecked} />
          )}
          {check && (
            <ListRow
              icon={Clock}
              title={<span className="tabular">{formatDateTime(check.checked_at, lang)}</span>}
              detail={strings.when}
            />
          )}
          {check && (typeof check.face_moi_score === "number" || typeof check.liveness_score === "number") && (
            <ListRow
              icon={ScanFace}
              iconTone={lowFace || lowLive ? "disputed" : "royal"}
              title={
                <span className="tabular">
                  {[
                    typeof check.face_moi_score === "number" &&
                      `${strings.faceMatch} ${formatScorePercent(check.face_moi_score)}${lowFace ? ` (${strings.lowScore})` : ""}`,
                    typeof check.liveness_score === "number" &&
                      `${strings.liveness} ${formatScorePercent(check.liveness_score)}${lowLive ? ` (${strings.lowScore})` : ""}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              }
            />
          )}
          {check && check.incorrect_fields.length > 0 && (
            <ListRow
              icon={FileWarning}
              iconTone="disputed"
              title={check.incorrect_fields.map((f) => f.replaceAll("_", " ")).join(", ")}
              detail={strings.mismatched}
            />
          )}
          {document && (
            <ListRow
              icon={CreditCard}
              iconTone={document.status === "LOST" ? "lost" : "royal"}
              title={<MaskedValue value={document.document_number} />}
              detail={lostReport ? `${strings.lostOn} ${formatDate(lostReport.reported_at, lang)}` : strings.idUsed}
            />
          )}
          {business && (
            <ListRow
              icon={Building2}
              iconTone={business.tax ? "royal" : "lost"}
              title={business.legal_name}
              detail={
                <>
                  {business.company_registration_date &&
                    `${strings.registered} ${formatDate(business.company_registration_date, lang)} · `}
                  {business.tax ? `${strings.tinLabel} ${business.tax.tin}` : strings.noTaxShort}
                </>
              }
            />
          )}
        </ListGroup>
      )}

      <div className="space-y-2 px-5">
        <p className="text-secondary font-semibold text-muted">{strings.goesTo}</p>
        <MinistryChips codes={ministries} />
      </div>

      {response === null && step === "review" && (
        <div className="space-y-3 px-4">
          <p className="px-1 text-section font-bold text-ink">{strings.questionPrompt}</p>
          <Button variant="destructive" block disabled={pending !== null} onClick={() => setStep("reason")}>
            <ShieldAlert aria-hidden className="h-5 w-5" />
            {strings.thisWasNotMe}
          </Button>
          <Button
            variant="secondary"
            block
            pending={pending === "me"}
            disabled={pending !== null}
            onClick={() => void respond("me")}
          >
            {strings.itWasMe}
          </Button>
        </div>
      )}

      {response === null && step === "reason" && (
        <div className="space-y-3 px-4">
          <div className="rounded-group border border-disputed/30 bg-disputed-50 p-4">
            <p className="text-row font-bold text-disputed">{strings.notMeConfirmTitle}</p>
            <p className="mt-1 text-secondary text-ink">{strings.notMeConfirmDesc}</p>
          </div>
          <label htmlFor={`reason-${alert.id}`} className="block px-1 text-secondary font-semibold text-ink">
            {strings.reasonLabel}
          </label>
          <textarea
            id={`reason-${alert.id}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            placeholder={strings.reasonPlaceholder}
            className="w-full rounded-group border border-line bg-card px-4 py-3 text-body text-ink placeholder:text-muted/70"
          />
          <Button
            variant="destructive"
            block
            pending={pending === "not_me"}
            disabled={pending !== null}
            onClick={() => void respond("not_me")}
          >
            {pending === "not_me" ? strings.submitting : strings.submitReport}
          </Button>
          <Button variant="plain" block disabled={pending !== null} onClick={() => setStep("review")}>
            {strings.cancel}
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="px-5 text-secondary text-disputed">
          {error}
        </p>
      )}

      {response === "me" && (
        <ListGroup>
          <ListRow
            icon={CheckCircle2}
            iconTone="clear"
            title={strings.markedAsMeTitle}
            detail={strings.markedAsMeDesc}
          />
        </ListGroup>
      )}

      {response === "not_me" && (
        <div className="space-y-4 px-4" role="status">
          <div className="rounded-group border border-line bg-card p-5">
            <p className="text-row font-bold text-ink">{strings.caseCreatedTitle}</p>
            <p className="mt-1 text-secondary text-muted">{strings.caseCreatedDesc}</p>
            {caseId && (
              <>
                <p className="mt-4 text-caption font-semibold text-muted">{strings.caseIdLabel}</p>
                <p className="tabular text-title font-bold tracking-wide text-ink [overflow-wrap:anywhere]">{caseId}</p>
              </>
            )}
            <p className="mt-4 text-caption font-semibold text-muted">{strings.routedToLabel}</p>
            <div className="mt-1">
              <MinistryChips codes={ministries} />
            </div>
            <p className="mt-4 text-caption font-semibold text-muted">{strings.bankSignalUpdated}</p>
            <div className="mt-1">
              <StatusChip status="DISPUTED" />
            </div>
            <p className="mt-4 text-caption text-muted">{strings.proofNotice}</p>
          </div>
          {caseId && (
            <Link
              href={`/disputes/${encodeURIComponent(caseId)}`}
              className="press flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-royal px-5 text-body font-semibold text-white hover:bg-royal-700"
            >
              <FolderOpen aria-hidden className="h-5 w-5" />
              {strings.trackCase}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
