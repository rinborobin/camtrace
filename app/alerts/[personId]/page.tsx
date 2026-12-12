"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  FileCheck2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { Alert, Footprint, SignalStatus } from "@/lib/types";
import { fetchAlerts, fetchFootprint, resetDemoData } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { AlertDetailModal } from "@/components/alerts/AlertDetailModal";
import { inferAlertMinistries } from "@/components/alerts/AlertDetailFlow";
import { AlertLevelBadge, MinistryBadge, SignalBadge } from "@/components/ui/Badges";
import { DashboardSkeleton, EmptySectionState, ErrorState } from "@/components/ui/StateViews";

type AlertFilter = "all" | "open" | "reported" | "known";

function AlertsListContent() {
  const params = useParams<{ personId: string }>();
  const personId = params?.personId ?? "p-dara";
  const { lang, strings } = useLanguage();

  const [footprint, setFootprint] = useState<Footprint | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<AlertFilter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  const loadData = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      try {
        const [fp, al] = await Promise.all([fetchFootprint(personId), fetchAlerts(personId)]);
        setFootprint(fp);
        setAlerts(al);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load alerts.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [personId]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Poll every 60 seconds (docs/api.md)
  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadData(true);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [loadData]);

  const handleResponded = async () => {
    const [fp, al] = await Promise.all([fetchFootprint(personId), fetchAlerts(personId)]);
    setFootprint(fp);
    setAlerts(al);
    if (selectedAlert) {
      const updated = al.find((a) => a.id === selectedAlert.id) ?? null;
      setSelectedAlert(updated);
    }
  };

  const handleReset = async () => {
    try {
      await resetDemoData();
      setSelectedAlert(null);
      await loadData(false);
    } catch {
      // Ignore if server disallows reset
    }
  };

  const openAlerts = alerts.filter((a) => a.response === null);
  const reportedAlerts = alerts.filter((a) => a.response === "not_me");
  const knownAlerts = alerts.filter((a) => a.response === "me");

  const isLost =
    Boolean(footprint?.lostReports.length) ||
    Boolean(footprint?.documents.some((d) => d.status === "LOST"));
  const derivedSignal: SignalStatus =
    reportedAlerts.length > 0 ? "DISPUTED" : isLost ? "LOST" : "CLEAR";

  const filteredAlerts = alerts.filter((a) => {
    if (filter === "open") return a.response === null;
    if (filter === "reported") return a.response === "not_me";
    if (filter === "known") return a.response === "me";
    return true;
  });

  const filterTabs: { key: AlertFilter; label: string; count: number }[] = [
    { key: "all", label: strings.filterAll, count: alerts.length },
    { key: "open", label: strings.filterOpen, count: openAlerts.length },
    { key: "reported", label: strings.filterReported, count: reportedAlerts.length },
    { key: "known", label: strings.filterKnown, count: knownAlerts.length },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <AppHeader activePersonId={personId} onResetDemo={handleReset} />

      {loading && <DashboardSkeleton />}

      {!loading && error && (
        <main className="mx-auto max-w-lg px-4 py-10">
          <ErrorState message={error} onRetry={() => void loadData(false)} />
        </main>
      )}

      {!loading && !error && footprint && (
        <main className="mx-auto max-w-lg space-y-4 px-4 py-5">
          {/* Mobile Alerts Header */}
          <section className="rounded-3xl bg-navy-900 p-4 text-white shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-teal-300">
                  <BellRing className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-base font-extrabold leading-tight">
                    {strings.alertsPageTitle}
                  </h1>
                  <p className="text-xs text-slate-300">
                    {lang === "km" ? footprint.person.full_name_kh : footprint.person.full_name}
                  </p>
                </div>
              </div>
              <SignalBadge status={derivedSignal} size="sm" />
            </div>

            <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2 text-[11px] text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 animate-pulse rounded-full bg-teal-400" />
                {strings.pollingNotice}
              </span>
              <button
                type="button"
                onClick={() => void loadData(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-bold text-white hover:bg-white/25 disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
                {strings.refreshNow}
              </button>
            </div>
          </section>

          {/* Scrollable Filter Chips */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {filterTabs.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
                    active
                      ? "bg-navy-900 text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-navy-900 hover:text-navy-900"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Alerts Feed */}
          {alerts.length === 0 ? (
            <div className="rounded-3xl border border-teal-200 bg-teal-50/70 p-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h2 className="text-base font-extrabold text-teal-950">{strings.allClearTitle}</h2>
              <p className="mt-1 text-xs leading-relaxed text-teal-900">{strings.allClearDesc}</p>
              <Link
                href="/bank?tab=simulate"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-navy-800"
              >
                {strings.bankTabSimulate}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : filteredAlerts.length === 0 ? (
            <EmptySectionState message={strings.noAlertsFilter} />
          ) : (
            <div className="space-y-3">
              {filteredAlerts.map((alert) => {
                const ministries = inferAlertMinistries(alert.rule);
                const isDisputed = alert.response === "not_me";
                const isKnown = alert.response === "me";
                const isHigh = alert.level === "high";

                return (
                  <article
                    key={alert.id}
                    className={`rounded-2xl border p-4 shadow-2xs transition-colors ${
                      isDisputed
                        ? "border-red-200 bg-white"
                        : isKnown
                          ? "border-teal-200 bg-teal-50/40"
                          : isHigh
                            ? "border-red-300 bg-red-50/50"
                            : "border-amber-300 bg-amber-50/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AlertLevelBadge level={alert.level} />
                      {ministries.map((m) => (
                        <MinistryBadge key={m} code={m} />
                      ))}
                      {isDisputed && alert.caseId && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-navy-900 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          <FileCheck2 className="h-3 w-3 text-teal-300" />
                          {alert.caseId}
                        </span>
                      )}
                      {isKnown && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          Known
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2 text-sm font-extrabold leading-snug text-navy-900">
                      {alert.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{alert.detail}</p>
                    <p className="mt-2 text-[11px] font-medium text-slate-500">
                      {formatDateTime(alert.createdAt, lang)}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-black/5 pt-3">
                      {alert.response === null ? (
                        <button
                          type="button"
                          onClick={() => setSelectedAlert(alert)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-700"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {strings.reviewAlert}
                        </button>
                      ) : isDisputed && alert.caseId ? (
                        <>
                          <Link
                            href={`/disputes/${encodeURIComponent(alert.caseId)}`}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-teal-600"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" />
                            {strings.trackCase}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setSelectedAlert(alert)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Details
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedAlert(alert)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          View details
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </main>
      )}

      <AlertDetailModal
        alert={selectedAlert}
        footprint={footprint}
        onClose={() => setSelectedAlert(null)}
        onResponded={() => {
          void handleResponded();
        }}
      />

      <MobileBottomNav activePersonId={personId} openAlertCount={openAlerts.length} />
    </div>
  );
}

export default function AlertsListPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AlertsListContent />
    </Suspense>
  );
}
