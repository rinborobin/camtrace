"use client";

import React from "react";
import { Building2, CheckCircle2, Circle, MessageSquare, Clock } from "lucide-react";
import type { Dispute } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { StatusChip } from "@/components/mobile/StatusChip";

const STEPS = ["RECEIVED", "ROUTED", "UNDER_REVIEW", "RESOLVED"] as const;

export function CaseStatusView({ dispute }: { dispute: Dispute }) {
  const { lang, strings } = useLanguage();

  const stepLabel: Record<(typeof STEPS)[number], string> = {
    RECEIVED: strings.stReceived,
    ROUTED: strings.stRouted,
    UNDER_REVIEW: strings.stUnderReview,
    RESOLVED: strings.stResolved,
  };
  const recordLabel = {
    verification: strings.recVerification,
    organization: strings.recOrganization,
    vehicle: strings.recVehicle,
    application: strings.recApplication,
    payment: strings.recPayment,
  }[dispute.recordRef.type];

  return (
    <div className="space-y-6">
      <section className="mx-4 rounded-group border border-line bg-card p-5">
        <p className="text-caption font-semibold text-muted">{strings.caseIdLabel}</p>
        <p className="tabular text-title font-bold tracking-wide text-ink [overflow-wrap:anywhere]">
          {dispute.caseId}
        </p>
        <p className="mt-1 text-secondary font-semibold text-royal">{stepLabel[dispute.status]}</p>
        <p className="mt-4 text-caption font-semibold text-muted">{strings.routedToLabel}</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {dispute.routedTo.map((m) => (
            <span key={m} className="rounded-full bg-royal-50 px-2.5 py-1 text-caption font-bold text-royal">
              {m}
            </span>
          ))}
        </div>
        <p className="mt-4 text-caption font-semibold text-muted">{strings.bankSignalUpdated}</p>
        <div className="mt-1">
          <StatusChip status="DISPUTED" />
        </div>
      </section>

      <ListGroup header={strings.whatWasReported}>
        <ListRow icon={Building2} title={dispute.requesterName ?? recordLabel} detail={recordLabel} />
        <ListRow
          icon={Clock}
          title={<span className="tabular">{formatDateTime(dispute.createdAt, lang)}</span>}
          detail={strings.filed}
        />
        {dispute.reason && <ListRow icon={MessageSquare} title={dispute.reason} detail={strings.yourNote} />}
      </ListGroup>

      <section className="px-4">
        <h2 className="mb-2 px-1 text-section font-bold text-ink">{strings.caseTimelineHeading}</h2>
        <ol className="rounded-group border border-line bg-card px-4 py-2">
          {STEPS.map((step, i) => {
            const done = dispute.history.find((h) => h.status === step);
            const last = i === STEPS.length - 1;
            return (
              <li key={step} className="relative flex gap-3 py-3">
                {!last && (
                  <span
                    aria-hidden
                    className={`absolute left-[11px] top-9 h-[calc(100%-1.5rem)] w-0.5 ${done ? "bg-royal" : "bg-line"}`}
                  />
                )}
                {done ? (
                  <CheckCircle2 aria-hidden className="relative h-6 w-6 shrink-0 text-royal" />
                ) : (
                  <Circle aria-hidden className="relative h-6 w-6 shrink-0 text-line" />
                )}
                <div className="min-w-0">
                  <p className={`text-row font-semibold ${done ? "text-ink" : "text-muted"}`}>{stepLabel[step]}</p>
                  {done && (
                    <p className="text-secondary text-muted">
                      {done.note}
                      <span className="tabular block">{formatDateTime(done.at, lang)}</span>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <p className="px-5 text-caption text-muted">{strings.proofNotice}</p>
    </div>
  );
}
