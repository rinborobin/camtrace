"use client";

import React from "react";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  Car,
  CreditCard,
  FileText,
  ScanFace,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { Alert, Footprint } from "@/lib/types";
import { formatDate, formatDateTime, formatScorePercent, formatUsd } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { StatusPill } from "@/components/ui/Badges";
import { MaskedValue } from "@/components/ui/MaskedValue";
import { EmptySectionState } from "@/components/ui/StateViews";

interface FootprintSectionsProps {
  footprint: Footprint;
  alerts: Alert[];
  onSelectAlert: (alert: Alert) => void;
}

function SectionCard({
  icon,
  title,
  orgLabel,
  count,
  alertHighlight = false,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  orgLabel: string;
  count: number;
  alertHighlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`flex flex-col rounded-2xl border bg-white p-4 shadow-2xs transition-colors sm:p-5 ${
        alertHighlight ? "border-red-200 ring-1 ring-red-100" : "border-slate-200/90"
      }`}
    >
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              alertHighlight ? "bg-red-50 text-red-600" : "bg-navy-100/80 text-navy-900"
            }`}
          >
            {icon}
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-navy-900">{title}</h2>
            <span className="text-[11px] font-semibold text-slate-500">{orgLabel}</span>
          </div>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
          {count}
        </span>
      </div>
      <div className="flex-1 space-y-2.5">{children}</div>
    </section>
  );
}

export function FootprintSections({
  footprint,
  alerts,
  onSelectAlert,
}: FootprintSectionsProps) {
  const { lang, strings } = useLanguage();

  const findAlertForRecord = (recordId: string) =>
    alerts.find((a) => a.recordRef.id === recordId);

  const hasFlaggedCheck = footprint.checks.some(
    (c) =>
      (typeof c.face_moi_score === "number" && c.face_moi_score < 0.6) ||
      (typeof c.liveness_score === "number" && c.liveness_score < 0.6) ||
      c.incorrect_fields.length > 0 ||
      Boolean(findAlertForRecord(c.id))
  );
  const hasGhostBusiness = footprint.businesses.some(
    (b) => b.status === "ACTIVE" && b.tax === null
  );
  const hasFailedPayment = footprint.payments.some((p) => p.status === "FAILED");

  return (
    <div className="grid grid-cols-1 gap-3.5">
      {/* 1. ID Documents (MOI) */}
      <SectionCard
        icon={<CreditCard className="h-4.5 w-4.5" />}
        title={strings.sectionDocuments}
        orgLabel={strings.sectionDocumentsOrg}
        count={footprint.documents.length}
        alertHighlight={footprint.documents.some(
          (d) => d.status === "LOST" || d.status === "REVOKED"
        )}
      >
        {footprint.documents.length === 0 ? (
          <EmptySectionState message={strings.emptyDocuments} />
        ) : (
          footprint.documents.map((doc) => {
            const tone =
              doc.status === "VALID"
                ? "good"
                : doc.status === "LOST" || doc.status === "REVOKED"
                  ? "danger"
                  : "warn";

            return (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      {doc.document_type.replaceAll("_", " ")}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-navy-900">
                      <MaskedValue value={doc.document_number} />
                    </p>
                  </div>
                  <StatusPill status={doc.status} tone={tone} />
                </div>
              </div>
            );
          })
        )}

        {footprint.lostReports.length > 0 && (
          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs text-red-900">
            <p className="font-bold">Lost ID Report ({footprint.lostReports[0].status})</p>
            <p className="mt-0.5 text-red-800">
              Reported {formatDateTime(footprint.lostReports[0].reported_at, lang)}
            </p>
          </div>
        )}
      </SectionCard>

      {/* 2. Who Checked My ID (MOI / CamDX) */}
      <SectionCard
        icon={<ScanFace className="h-4.5 w-4.5" />}
        title={strings.sectionChecks}
        orgLabel={strings.sectionChecksOrg}
        count={footprint.checks.length}
        alertHighlight={hasFlaggedCheck}
      >
        {footprint.checks.length === 0 ? (
          <EmptySectionState message={strings.emptyChecks} />
        ) : (
          footprint.checks.map((chk) => {
            const isLowFace =
              (typeof chk.face_moi_score === "number" && chk.face_moi_score < 0.6) ||
              (typeof chk.liveness_score === "number" && chk.liveness_score < 0.6) ||
              chk.incorrect_fields.length > 0;
            const linkedAlert = findAlertForRecord(chk.id);

            return (
              <div
                key={chk.id}
                className={`rounded-xl border p-3 ${
                  isLowFace || linkedAlert
                    ? "border-red-200 bg-red-50/50"
                    : "border-slate-100 bg-slate-50/70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-bold text-navy-900">{chk.requesterName}</p>
                      {chk.simulated && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-navy-900 px-2 py-0.5 text-[10px] font-bold text-teal-300">
                          <Sparkles className="h-2.5 w-2.5" />
                          Simulated
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      {chk.check_type} · {formatDateTime(chk.checked_at, lang)}
                    </p>
                  </div>
                  {isLowFace ? (
                    <StatusPill status={strings.flaggedCheck} tone="danger" />
                  ) : chk.requesterKind ? (
                    <StatusPill status={chk.requesterKind} tone="neutral" />
                  ) : null}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                  <span
                    className={`font-semibold ${
                      typeof chk.face_moi_score === "number" && chk.face_moi_score < 0.6
                        ? "text-red-700"
                        : "text-teal-800"
                    }`}
                  >
                    {strings.faceMatch}: {formatScorePercent(chk.face_moi_score)}
                  </span>
                  <span
                    className={`font-semibold ${
                      typeof chk.liveness_score === "number" && chk.liveness_score < 0.6
                        ? "text-red-700"
                        : "text-slate-600"
                    }`}
                  >
                    {strings.liveness}: {formatScorePercent(chk.liveness_score)}
                  </span>
                </div>

                {linkedAlert && (
                  <button
                    type="button"
                    onClick={() => onSelectAlert(linkedAlert)}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-red-700"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {linkedAlert.response === "not_me" ? strings.viewCase : strings.reviewAlert}
                  </button>
                )}
              </div>
            );
          })
        )}
      </SectionCard>

      {/* 3. Businesses & Tax (MOC + MEF) */}
      <SectionCard
        icon={<Building2 className="h-4.5 w-4.5" />}
        title={strings.sectionBusinesses}
        orgLabel={strings.sectionBusinessesOrg}
        count={footprint.businesses.length}
        alertHighlight={hasGhostBusiness}
      >
        {footprint.businesses.length === 0 ? (
          <EmptySectionState message={strings.emptyBusinesses} />
        ) : (
          footprint.businesses.map((biz) => {
            const missingTax = biz.tax === null;
            const linkedAlert = findAlertForRecord(biz.id);

            return (
              <div
                key={biz.id}
                className={`rounded-xl border p-3 ${
                  missingTax
                    ? "border-amber-300 bg-amber-50/50"
                    : "border-slate-100 bg-slate-50/70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-navy-900">{biz.legal_name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {biz.kind}
                      {biz.company_registration_date
                        ? ` · ${formatDate(biz.company_registration_date, lang)}`
                        : ""}
                    </p>
                  </div>
                  <StatusPill
                    status={biz.status}
                    tone={biz.status === "ACTIVE" ? "good" : "neutral"}
                  />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {missingTax ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {strings.noTaxWarning}
                    </span>
                  ) : (
                    <span className="font-medium text-slate-700">
                      {strings.tinLabel}: {biz.tax?.tin} ({biz.tax?.status})
                    </span>
                  )}
                </div>

                {linkedAlert && (
                  <button
                    type="button"
                    onClick={() => onSelectAlert(linkedAlert)}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-2.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-navy-800"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {linkedAlert.response === "not_me" ? strings.viewCase : strings.reviewAlert}
                  </button>
                )}
              </div>
            );
          })
        )}
      </SectionCard>

      {/* 4. Vehicles (MPWT) */}
      <SectionCard
        icon={<Car className="h-4.5 w-4.5" />}
        title={strings.sectionVehicles}
        orgLabel={strings.sectionVehiclesOrg}
        count={footprint.vehicles.length}
        alertHighlight={footprint.vehicles.some((v) => v.status === "TRANSFER_PENDING")}
      >
        {footprint.vehicles.length === 0 ? (
          <EmptySectionState message={strings.emptyVehicles} />
        ) : (
          footprint.vehicles.map((veh) => {
            const linkedAlert = findAlertForRecord(veh.id);
            return (
              <div
                key={veh.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block rounded-md border border-navy-900/20 bg-white px-2.5 py-1 font-mono text-xs font-extrabold tracking-wider text-navy-900">
                    {veh.plate_number}
                  </span>
                  <StatusPill
                    status={veh.status.replaceAll("_", " ")}
                    tone={
                      veh.status === "REGISTERED"
                        ? "good"
                        : veh.status === "TRANSFER_PENDING"
                          ? "warn"
                          : "danger"
                    }
                  />
                </div>
                {linkedAlert && (
                  <button
                    type="button"
                    onClick={() => onSelectAlert(linkedAlert)}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {strings.reviewAlert}
                  </button>
                )}
              </div>
            );
          })
        )}
      </SectionCard>

      {/* 5. Employers & NSSF (MLVT) */}
      <SectionCard
        icon={<Briefcase className="h-4.5 w-4.5" />}
        title={strings.sectionEmployment}
        orgLabel={strings.sectionEmploymentOrg}
        count={footprint.employment.length}
        alertHighlight={hasFailedPayment}
      >
        {footprint.employment.length === 0 && footprint.payments.length === 0 ? (
          <EmptySectionState message={strings.emptyEmployment} />
        ) : (
          <>
            {footprint.employment.map((emp) => (
              <div
                key={emp.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-navy-900">
                      {emp.programme_code} Coverage
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Valid until {formatDate(emp.valid_until, lang)}
                    </p>
                  </div>
                  <StatusPill
                    status={emp.status}
                    tone={emp.status === "ACTIVE" ? "good" : "warn"}
                  />
                </div>
              </div>
            ))}

            {footprint.payments.map((pay) => (
              <div
                key={pay.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-xs"
              >
                <span className="font-semibold text-slate-700">
                  NSSF Contribution · {formatUsd(pay.amount)}
                </span>
                <StatusPill
                  status={pay.status}
                  tone={
                    pay.status === "PAID"
                      ? "good"
                      : pay.status === "FAILED"
                        ? "danger"
                        : "warn"
                  }
                />
              </div>
            ))}
          </>
        )}
      </SectionCard>

      {/* 6. Government Service Applications */}
      <SectionCard
        icon={<FileText className="h-4.5 w-4.5" />}
        title={strings.sectionApplications}
        orgLabel={strings.sectionApplicationsOrg}
        count={footprint.applications.length}
      >
        {footprint.applications.length === 0 ? (
          <EmptySectionState message={strings.emptyApplications} />
        ) : (
          footprint.applications.map((app) => (
            <div
              key={app.id}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-navy-900">
                    {app.service_id.replaceAll("_", " ")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Submitted {formatDate(app.submitted_at, lang)}
                  </p>
                </div>
                <StatusPill
                  status={app.status.replaceAll("_", " ")}
                  tone={
                    app.status === "APPROVED"
                      ? "good"
                      : app.status === "REJECTED"
                        ? "danger"
                        : "warn"
                  }
                />
              </div>
            </div>
          ))
        )}
      </SectionCard>
    </div>
  );
}
