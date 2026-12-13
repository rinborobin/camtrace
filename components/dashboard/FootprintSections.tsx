"use client";

import React from "react";
import {
  Briefcase,
  Building2,
  Car,
  CreditCard,
  FileText,
  ScanFace,
  type LucideIcon,
} from "lucide-react";
import type { Alert, Footprint } from "@/lib/types";
import {
  formatDate,
  formatDateTime,
  formatScorePercent,
  formatUsd,
} from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { MaskedValue } from "@/components/ui/MaskedValue";

interface FootprintSectionsProps {
  footprint: Footprint;
  alerts: Alert[];
  onSelectAlert: (alert: Alert) => void;
}

type Tone = "clear" | "lost" | "disputed" | "muted";

/** "TRANSFER_PENDING" → "Transfer pending" */
export function humanize(value: string): string {
  const s = value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\bid\b/g, "ID")
    .replace(/\bnssf\b/g, "NSSF");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const TONE_TEXT: Record<Tone, string> = {
  clear: "text-clear",
  lost: "text-lost",
  disputed: "text-disputed",
  muted: "text-muted",
};

function RecordStatus({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span className={`text-secondary font-semibold ${TONE_TEXT[tone]}`}>
      {label}
    </span>
  );
}

function Section({
  title,
  org,
  icon,
  empty,
  children,
}: {
  title: string;
  org: string;
  icon: LucideIcon;
  empty: string;
  children: React.ReactNode[];
}) {
  const items = children.filter(Boolean);
  return (
    <ListGroup
      header={
        <span className="flex items-baseline justify-between gap-2">
          <span>{title}</span>
          <span className="text-secondary font-semibold text-muted">{org}</span>
        </span>
      }
    >
      {items.length > 0 ? (
        items
      ) : (
        <ListRow
          icon={icon}
          iconTone="muted"
          title={<span className="text-muted">{empty}</span>}
        />
      )}
    </ListGroup>
  );
}

export function FootprintSections({
  footprint,
  alerts,
  onSelectAlert,
}: FootprintSectionsProps) {
  const { lang, strings } = useLanguage();
  const alertFor = (recordId: string) =>
    alerts.find((a) => a.recordRef.id === recordId);
  const open = (recordId: string) => {
    const a = alertFor(recordId);
    return a ? () => onSelectAlert(a) : undefined;
  };

  return (
    <div className="space-y-6">
      <Section
        title={strings.sectionDocuments}
        org={strings.sectionDocumentsOrg}
        icon={CreditCard}
        empty={strings.emptyDocuments}
      >
        {[
          ...footprint.documents.map((doc) => {
            const bad = doc.status === "LOST" || doc.status === "REVOKED";
            return (
              <ListRow
                key={doc.id}
                icon={CreditCard}
                iconTone={bad ? "lost" : "royal"}
                title={humanize(doc.document_type)}
                detail={<MaskedValue value={doc.document_number} />}
                trailing={
                  <RecordStatus
                    label={humanize(doc.status)}
                    tone={
                      bad ? "lost" : doc.status === "VALID" ? "clear" : "muted"
                    }
                  />
                }
              />
            );
          }),
          ...footprint.lostReports.map((r) => (
            <ListRow
              key={r.id}
              icon={CreditCard}
              iconTone="lost"
              title={strings.lostReported}
              detail={formatDateTime(r.reported_at, lang)}
              trailing={<RecordStatus label={humanize(r.status)} tone="lost" />}
            />
          )),
        ]}
      </Section>

      <Section
        title={strings.sectionChecks}
        org={strings.sectionChecksOrg}
        icon={ScanFace}
        empty={strings.emptyChecks}
      >
        {footprint.checks.map((chk) => {
          const low =
            (typeof chk.face_moi_score === "number" &&
              chk.face_moi_score < 0.6) ||
            (typeof chk.liveness_score === "number" &&
              chk.liveness_score < 0.6) ||
            chk.incorrect_fields.length > 0;
          const flagged = low || Boolean(alertFor(chk.id));
          return (
            <ListRow
              key={chk.id}
              icon={ScanFace}
              iconTone={flagged ? "disputed" : "royal"}
              title={chk.requesterName}
              detail={
                <>
                  {flagged && (
                    <span className="block font-semibold text-disputed">
                      {strings.flaggedCheck}
                    </span>
                  )}
                  <span className="tabular block">
                    {formatDateTime(chk.checked_at, lang)}
                  </span>
                  <span className="tabular block">
                    {[
                      typeof chk.face_moi_score === "number" &&
                        `${strings.faceMatch} ${formatScorePercent(chk.face_moi_score)}`,
                      typeof chk.liveness_score === "number" &&
                        `${strings.liveness} ${formatScorePercent(chk.liveness_score)}`,
                      chk.simulated && strings.simulatedCheck,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </>
              }
              onClick={open(chk.id)}
            />
          );
        })}
      </Section>

      <Section
        title={strings.sectionBusinesses}
        org={strings.sectionBusinessesOrg}
        icon={Building2}
        empty={strings.emptyBusinesses}
      >
        {footprint.businesses.map((biz) => (
          <ListRow
            key={biz.id}
            icon={Building2}
            iconTone={biz.tax === null ? "lost" : "royal"}
            title={biz.legal_name}
            detail={
              <>
                {humanize(biz.kind)}
                {biz.company_registration_date &&
                  ` · ${strings.registered} ${formatDate(biz.company_registration_date, lang)}`}
                <br />
                {biz.tax ? (
                  <span className="tabular">
                    {strings.tinLabel} {biz.tax.tin}
                  </span>
                ) : (
                  <span className="font-semibold text-lost">
                    {strings.noTaxShort}
                  </span>
                )}
              </>
            }
            trailing={
              <RecordStatus
                label={humanize(biz.status)}
                tone={biz.status === "ACTIVE" ? "clear" : "muted"}
              />
            }
            onClick={open(biz.id)}
          />
        ))}
      </Section>

      <Section
        title={strings.sectionVehicles}
        org={strings.sectionVehiclesOrg}
        icon={Car}
        empty={strings.emptyVehicles}
      >
        {footprint.vehicles.map((v) => (
          <ListRow
            key={v.id}
            icon={Car}
            iconTone={v.status === "REGISTERED" ? "royal" : "lost"}
            title={
              <span className="tabular tracking-wide">{v.plate_number}</span>
            }
            trailing={
              <RecordStatus
                label={humanize(v.status)}
                tone={
                  v.status === "REGISTERED"
                    ? "clear"
                    : v.status === "TRANSFER_PENDING"
                      ? "lost"
                      : "disputed"
                }
              />
            }
            onClick={open(v.id)}
          />
        ))}
      </Section>

      <Section
        title={strings.sectionEmployment}
        org={strings.sectionEmploymentOrg}
        icon={Briefcase}
        empty={strings.emptyEmployment}
      >
        {[
          ...footprint.employment.map((emp) => (
            <ListRow
              key={emp.id}
              icon={Briefcase}
              title={`${emp.programme_code} ${strings.coverage}`}
              detail={`${strings.validUntil} ${formatDate(emp.valid_until, lang)}`}
              trailing={
                <RecordStatus
                  label={humanize(emp.status)}
                  tone={emp.status === "ACTIVE" ? "clear" : "lost"}
                />
              }
            />
          )),
          ...footprint.payments.map((pay) => (
            <ListRow
              key={pay.id}
              icon={Briefcase}
              iconTone={pay.status === "FAILED" ? "disputed" : "royal"}
              title={strings.contribution}
              detail={<span className="tabular">{formatUsd(pay.amount)}</span>}
              trailing={
                <RecordStatus
                  label={humanize(pay.status)}
                  tone={
                    pay.status === "PAID"
                      ? "clear"
                      : pay.status === "FAILED"
                        ? "disputed"
                        : "lost"
                  }
                />
              }
              onClick={open(pay.id)}
            />
          )),
        ]}
      </Section>

      <Section
        title={strings.sectionApplications}
        org={strings.sectionApplicationsOrg}
        icon={FileText}
        empty={strings.emptyApplications}
      >
        {footprint.applications.map((app) => (
          <ListRow
            key={app.id}
            icon={FileText}
            title={humanize(app.service_id)}
            detail={`${strings.submitted} ${formatDate(app.submitted_at, lang)}`}
            trailing={
              <RecordStatus
                label={humanize(app.status)}
                tone={
                  app.status === "APPROVED"
                    ? "clear"
                    : app.status === "REJECTED"
                      ? "disputed"
                      : "muted"
                }
              />
            }
            onClick={open(app.id)}
          />
        ))}
      </Section>
    </div>
  );
}
