"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChevronRight,
  Lock,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Users,
} from "lucide-react";
import type { Alert, Footprint, HouseholdMember, SignalStatus } from "@/lib/types";
import { fetchAlerts, fetchFootprint, fetchHousehold, resetDemoData } from "@/lib/api";
import { formatDate, formatDateTime, getInitials } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { AlertLevelBadge, MinistryBadge, SignalBadge } from "@/components/ui/Badges";
import { MaskedValue } from "@/components/ui/MaskedValue";
import { DashboardSkeleton, ErrorState } from "@/components/ui/StateViews";
import { FootprintSections } from "@/components/dashboard/FootprintSections";
import { AlertDetailModal } from "@/components/alerts/AlertDetailModal";
import { inferAlertMinistries } from "@/components/alerts/AlertDetailFlow";

function DashboardContent() {
  const params = useParams<{ personId: string }>();
  const personId = params?.personId ?? "p-dara";
  const { lang, strings } = useLanguage();

  const [footprint, setFootprint] = useState<Footprint | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [household, setHousehold] = useState<HouseholdMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fp, al, hh] = await Promise.all([
        fetchFootprint(personId),
        fetchAlerts(personId),
        fetchHousehold(personId),
      ]);
      setFootprint(fp);
      setAlerts(al);
      setHousehold(hh);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load footprint.");
    } finally {
      setLoading(false);
    }
  }, [personId]);

  useEffect(() => {
    if (personId) {
      void loadData();
    }
  }, [personId, loadData]);

  const handleResetDemo = async () => {
    try {
      await resetDemoData();
      setSelectedAlert(null);
      await loadData();
    } catch {
      // Ignore if reset is disabled
    }
  };

  const handleAlertResponded = async () => {
    const [fp, al] = await Promise.all([fetchFootprint(personId), fetchAlerts(personId)]);
    setFootprint(fp);
    setAlerts(al);
    if (selectedAlert) {
      const refreshed = al.find((a) => a.id === selectedAlert.id) ?? null;
      setSelectedAlert(refreshed);
    }
  };

  const openAlerts = alerts.filter((a) => a.response === null);
  const disputedAlerts = alerts.filter((a) => a.response === "not_me");
  const isLost =
    Boolean(footprint?.lostReports.length) ||
    Boolean(footprint?.documents.some((d) => d.status === "LOST"));
  const derivedSignal: SignalStatus =
    disputedAlerts.length > 0 ? "DISPUTED" : isLost ? "LOST" : "CLEAR";
  const primaryDoc = footprint?.documents[0];

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <AppHeader activePersonId={personId} onResetDemo={handleResetDemo} />

      {loading && <DashboardSkeleton />}

      {!loading && error && (
        <main className="mx-auto max-w-lg px-4 py-10">
          <ErrorState message={error} onRetry={loadData} />
          <div className="mt-4 text-center">
            <Link href="/" className="text-sm font-semibold text-teal-700 hover:underline">
              ← {strings.switchPersona}
            </Link>
          </div>
        </main>
      )}

      {!loading && !error && footprint && (
        <main className="mx-auto max-w-lg space-y-4 px-4 py-4">
          {/* Family Mode Household Switcher (e.g. Rithy -> Grandma Srey) */}
          {household.length > 0 && (
            <section className="rounded-2xl border border-teal-200 bg-teal-50 p-3.5 text-teal-950">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-teal-700" />
                <p className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                  {strings.familyModeTitle}
                </p>
              </div>
              <div className="mt-2 space-y-2">
                {household.map((member) => (
                  <Link
                    key={member.personId}
                    href={`/dashboard/${encodeURIComponent(member.personId)}`}
                    className="flex items-center justify-between rounded-xl bg-white px-3 py-2.5 text-xs font-bold text-navy-900 shadow-2xs transition-colors hover:bg-teal-100/50"
                  >
                    <div>
                      <span className="block text-sm">{member.name}</span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {member.type} · {member.authorityStatus}
                      </span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-teal-700" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Lost ID Mode Banner */}
          {isLost && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-amber-950">
              <ShieldOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div className="flex-1">
                <p className="text-sm font-extrabold text-amber-950">{strings.lostModeTitle}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
                  {strings.lostModeDesc}
                </p>
              </div>
            </div>
          )}

          {/* Citizen Hero Identity + Bank Signal Card */}
          <section className="rounded-3xl bg-navy-900 p-5 text-white shadow-md">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600/30 text-base font-extrabold text-teal-200 ring-1 ring-teal-400/40">
                {getInitials(footprint.person.full_name)}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-lg font-extrabold leading-tight">
                  {lang === "km" ? footprint.person.full_name_kh : footprint.person.full_name}
                </h1>
                <p className="text-xs font-medium text-slate-300">
                  {lang === "km" ? footprint.person.full_name : footprint.person.full_name_kh} · DOB{" "}
                  {formatDate(footprint.person.dob, lang)}
                </p>
                {primaryDoc && (
                  <div className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-0.5 text-xs text-slate-200">
                    ID:{" "}
                    <MaskedValue
                      value={primaryDoc.document_number}
                      className="text-white [&_button]:text-teal-300 [&_button:hover]:bg-white/10"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Bank Signal Status Strip */}
            <div className="mt-4 rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  {strings.signalLabel}
                </span>
                <SignalBadge status={derivedSignal} size="sm" />
              </div>
              <p className="mt-1.5 text-xs text-slate-200">
                {derivedSignal === "DISPUTED"
                  ? strings.signalDisputedDesc
                  : derivedSignal === "LOST"
                    ? strings.signalLostDesc
                    : strings.signalClearDesc}
              </p>
            </div>
          </section>

          {/* Active Alerts / Action Needed Strip */}
          {alerts.length > 0 ? (
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BellRing
                    className={`h-4.5 w-4.5 ${
                      openAlerts.length > 0 ? "text-red-600" : "text-teal-700"
                    }`}
                  />
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-navy-900">
                    {strings.activeAlertsHeading} ({openAlerts.length} open
                    {disputedAlerts.length > 0 ? ` · ${disputedAlerts.length} reported` : ""})
                  </h2>
                </div>
                <Link
                  href={`/alerts/${encodeURIComponent(personId)}`}
                  className="text-xs font-bold text-teal-700 hover:underline"
                >
                  All alerts →
                </Link>
              </div>

              <div className="space-y-2.5">
                {alerts.map((alert) => {
                  const ministries = inferAlertMinistries(alert.rule);
                  const isHigh = alert.level === "high";
                  const isDisputed = alert.response === "not_me";
                  const isConfirmedMe = alert.response === "me";

                  return (
                    <div
                      key={alert.id}
                      onClick={() => setSelectedAlert(alert)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedAlert(alert);
                        }
                      }}
                      className={`group cursor-pointer rounded-2xl border p-4 transition-all hover:shadow-sm ${
                        isDisputed
                          ? "border-red-200 bg-white"
                          : isConfirmedMe
                            ? "border-teal-200 bg-teal-50/40"
                            : isHigh
                              ? "border-red-300 bg-red-50/60 hover:border-red-400"
                              : "border-amber-300 bg-amber-50/60 hover:border-amber-400"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <AlertLevelBadge level={alert.level} />
                            {ministries.map((m) => (
                              <MinistryBadge key={m} code={m} />
                            ))}
                            {isDisputed && alert.caseId && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-navy-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                                <ShieldAlert className="h-3 w-3 text-red-400" />
                                {alert.caseId}
                              </span>
                            )}
                            {isConfirmedMe && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold text-white">
                                <CheckCircle2 className="h-3 w-3" />
                                Known
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-extrabold text-navy-900">{alert.title}</h3>
                          <p className="text-xs leading-relaxed text-slate-600">{alert.detail}</p>
                        </div>

                        <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-slate-400 group-hover:text-navy-900" />
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-black/5 pt-2.5">
                        <span className="text-[11px] font-medium text-slate-500">
                          {formatDateTime(alert.createdAt, lang)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                            alert.response === null
                              ? "bg-red-600 text-white"
                              : "bg-slate-100 text-navy-900"
                          }`}
                        >
                          {alert.response === null ? (
                            <>
                              <AlertTriangle className="h-3.5 w-3.5" />
                              {strings.reviewAlert}
                            </>
                          ) : (
                            strings.viewCase
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            <section className="flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-teal-950">{strings.allClearTitle}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-teal-900">
                  {strings.allClearDesc}
                </p>
              </div>
            </section>
          )}

          {/* 6-Section Footprint Cards */}
          <FootprintSections
            footprint={footprint}
            alerts={alerts}
            onSelectAlert={(al) => setSelectedAlert(al)}
          />

          <footer className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-center text-xs font-medium text-slate-500">
            <Lock className="h-3.5 w-3.5 shrink-0 text-teal-700" />
            <span>{strings.liveNotice}</span>
          </footer>
        </main>
      )}

      <AlertDetailModal
        alert={selectedAlert}
        footprint={footprint}
        onClose={() => setSelectedAlert(null)}
        onResponded={() => {
          void handleAlertResponded();
        }}
      />

      <MobileBottomNav activePersonId={personId} openAlertCount={openAlerts.length} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
