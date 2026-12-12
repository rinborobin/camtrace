"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ChevronRight,
  Lock,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Users,
} from "lucide-react";
import type { AlertItem, FootprintResponse } from "@/lib/types";
import { fetchAlerts, fetchFootprint, resetDemoState, toggleLostMode } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { AlertLevelBadge, MinistryBadge, SignalBadge } from "@/components/ui/Badges";
import { MaskedValue } from "@/components/ui/MaskedValue";
import { DashboardSkeleton, ErrorState } from "@/components/ui/StateViews";
import { FootprintSections } from "@/components/dashboard/FootprintSections";
import { AlertDetailModal } from "@/components/alerts/AlertDetailModal";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export default function DashboardPage() {
  const params = useParams<{ personId: string }>();
  const personId = params?.personId ?? "";
  const { lang, strings } = useLanguage();

  const [footprint, setFootprint] = useState<FootprintResponse | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [togglingLost, setTogglingLost] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fp, al] = await Promise.all([fetchFootprint(personId), fetchAlerts(personId)]);
      if (!fp) {
        setError(`Citizen profile "${personId}" was not found.`);
        setFootprint(null);
        setAlerts([]);
      } else {
        setFootprint(fp);
        setAlerts(al);
      }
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

  const handleToggleLostMode = async () => {
    if (!footprint) return;
    setTogglingLost(true);
    try {
      await toggleLostMode(personId, !footprint.person.lost_mode);
      await loadData();
    } finally {
      setTogglingLost(false);
    }
  };

  const handleResetDemo = () => {
    resetDemoState();
    setSelectedAlert(null);
    void loadData();
  };

  const handleAlertResponded = async () => {
    const [fp, al] = await Promise.all([fetchFootprint(personId), fetchAlerts(personId)]);
    if (fp) setFootprint(fp);
    setAlerts(al);
    if (selectedAlert) {
      const refreshed = al.find((a) => a.id === selectedAlert.id) ?? null;
      setSelectedAlert(refreshed);
    }
  };

  const openAlerts = alerts.filter((a) => a.response === null);
  const disputedAlerts = alerts.filter((a) => a.response === "not_me");

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <AppHeader activePersonId={personId} onResetDemo={handleResetDemo} />

      {loading && <DashboardSkeleton />}

      {!loading && error && (
        <main className="px-4 py-10">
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
          {/* Family Mode Context Banner (Grandma Srey) */}
          {footprint.person.family_mode && (
            <div className="animate-fade-in-up flex flex-col gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3.5 text-teal-950 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                    {strings.familyModeTitle}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold">
                    {strings.familyModeWatching}{" "}
                    <span className="underline decoration-teal-400 underline-offset-2">
                      {lang === "km"
                        ? footprint.person.full_name_kh
                        : footprint.person.full_name}
                    </span>
                  </p>
                  <p className="text-xs text-teal-800">
                    {strings.familyModeHelper}:{" "}
                    <strong>
                      {lang === "km"
                        ? footprint.person.family_mode.helper_name_kh
                        : footprint.person.family_mode.helper_name}
                    </strong>{" "}
                    (
                    {lang === "km"
                      ? footprint.person.family_mode.relationship_kh
                      : footprint.person.family_mode.relationship}
                    )
                  </p>
                </div>
              </div>
              <span className="self-start rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 shadow-2xs sm:self-center">
                Consent Verified
              </span>
            </div>
          )}

          {/* Lost ID Mode Banner (Dara) */}
          {footprint.person.lost_mode && (
            <div className="animate-fade-in-up flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-amber-950">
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
          <section className="rounded-3xl bg-navy-900 p-5 text-white shadow-md sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600/30 text-base font-extrabold text-teal-200 ring-1 ring-teal-400/40">
                  {footprint.person.avatar_initials}
                </div>
                <div>
                  <h1 className="text-lg font-extrabold leading-tight sm:text-xl">
                    {lang === "km"
                      ? footprint.person.full_name_kh
                      : footprint.person.full_name}
                  </h1>
                  <p className="text-xs font-medium text-slate-300">
                    {lang === "km"
                      ? footprint.person.full_name
                      : footprint.person.full_name_kh}{" "}
                    · DOB {formatDate(footprint.person.dob, lang)}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-200">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2 py-0.5">
                      ID:{" "}
                      <MaskedValue
                        value={footprint.person.id_number}
                        className="text-white [&_button]:text-teal-300 [&_button:hover]:bg-white/10"
                      />
                    </span>
                    <span className="text-slate-300">{footprint.person.phone_masked}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={togglingLost}
                onClick={handleToggleLostMode}
                className={`inline-flex items-center justify-center gap-1.5 self-start rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                  footprint.person.lost_mode
                    ? "bg-amber-400 text-navy-950 hover:bg-amber-300"
                    : "border border-white/20 bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                <ShieldOff className="h-3.5 w-3.5" />
                {footprint.person.lost_mode
                  ? strings.lostModeToggleOn
                  : strings.lostModeToggleOff}
              </button>
            </div>

            {/* Bank Signal Status Strip */}
            <div className="mt-5 flex flex-col gap-2.5 rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    {strings.signalLabel}
                  </span>
                  <SignalBadge status={footprint.person.signal_status} size="sm" />
                </div>
                <p className="text-xs text-slate-200">
                  {footprint.person.signal_status === "DISPUTED"
                    ? strings.signalDisputedDesc
                    : footprint.person.signal_status === "LOST"
                      ? strings.signalLostDesc
                      : strings.signalClearDesc}
                </p>
              </div>
              <div className="shrink-0 text-[11px] text-slate-300">
                Synced {formatDateTime(footprint.lastSyncedAt, lang)}
              </div>
            </div>
          </section>

          {/* Active Alerts / Action Needed Strip */}
          {alerts.length > 0 ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BellRing
                    className={`h-4.5 w-4.5 ${
                      openAlerts.length > 0 ? "text-red-600" : "text-teal-700"
                    }`}
                  />
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-navy-900">
                    {strings.activeAlertsHeading} ({openAlerts.length} open
                    {disputedAlerts.length > 0 ? ` · ${disputedAlerts.length} reported` : ""})
                  </h2>
                </div>
              </div>

              <div className="space-y-2.5">
                {alerts.map((alert) => {
                  const title = lang === "km" ? alert.title_kh : alert.title;
                  const detail = lang === "km" ? alert.detail_kh : alert.detail;
                  const isHigh = alert.level === "HIGH";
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
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <AlertLevelBadge level={alert.level} />
                            <MinistryBadge code={alert.routedTo} />
                            {isDisputed && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                                <ShieldAlert className="h-3 w-3 text-red-400" />
                                Case {alert.caseId}
                              </span>
                            )}
                            {isConfirmedMe && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[11px] font-bold text-white">
                                <CheckCircle2 className="h-3 w-3" />
                                Marked as known
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-extrabold text-navy-900 sm:text-base">
                            {title}
                          </h3>
                          <p className="text-xs leading-relaxed text-slate-600">{detail}</p>
                        </div>

                        <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-navy-900" />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-2.5">
                        <span className="text-[11px] font-medium text-slate-500">
                          {formatDateTime(alert.createdAt, lang)}
                        </span>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/alerts/${encodeURIComponent(personId)}/${encodeURIComponent(alert.id)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="text-xs font-semibold text-slate-500 hover:text-navy-900 hover:underline"
                          >
                            Full page
                          </Link>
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

          {/* 6-Section Footprint Grid */}
          <FootprintSections
            footprint={footprint}
            alerts={alerts}
            onSelectAlert={(al) => setSelectedAlert(al)}
          />

          {/* Privacy Guarantee Footer */}
          <footer className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-center text-xs font-medium text-slate-500">
            <Lock className="h-3.5 w-3.5 shrink-0 text-teal-700" />
            <span>{strings.liveNotice}</span>
          </footer>
        </main>
      )}

      {/* Reusable Alert Detail & "This was not me" Modal */}
      <AlertDetailModal
        personId={personId}
        alert={selectedAlert}
        onClose={() => setSelectedAlert(null)}
        onResponded={() => {
          void handleAlertResponded();
        }}
      />

      <MobileBottomNav activePersonId={personId} openAlertCount={openAlerts.length} />
    </div>
  );
}
