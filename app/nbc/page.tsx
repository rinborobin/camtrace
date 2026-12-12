"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import type { NbcInstitutionSummary } from "@/lib/types";
import { fetchNbcSummary, resetDemoState } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { DashboardSkeleton, ErrorState } from "@/components/ui/StateViews";

export default function NbcDashboardPage() {
  const { lang, strings } = useLanguage();
  const [rows, setRows] = useState<NbcInstitutionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchNbcSummary();
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load NBC metrics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReset = () => {
    resetDemoState();
    void load();
  };

  const totalChecks = rows.reduce((sum, r) => sum + r.checks, 0);
  const totalDisputes = rows.reduce((sum, r) => sum + r.disputes, 0);
  const flaggedOrgs = rows.filter((r) => r.trend !== "NORMAL").length;

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <AppHeader onResetDemo={handleReset} />

      {loading && <DashboardSkeleton />}
      {!loading && error && (
        <main className="mx-auto max-w-lg px-4 py-10">
          <ErrorState message={error} onRetry={load} />
        </main>
      )}

      {!loading && !error && (
        <main className="mx-auto max-w-lg space-y-4 px-4 py-5">
          {/* NBC Header */}
          <section className="rounded-3xl bg-navy-900 p-5 text-white shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-600/30 text-teal-300 ring-1 ring-teal-400/40">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                    National Bank of Cambodia (NBC)
                  </span>
                  <h1 className="text-base font-extrabold leading-tight">
                    {strings.nbcPageTitle}
                  </h1>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void load()}
                aria-label={strings.refreshNow}
                className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{strings.nbcPageSub}</p>

            {/* Compact 3-Column Mobile KPIs */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/10 p-3 text-center">
                <span className="block text-lg font-extrabold text-white">
                  {totalChecks.toLocaleString()}
                </span>
                <span className="text-[10px] font-semibold text-slate-300">
                  {strings.nbcTotalChecks}
                </span>
              </div>
              <div className="rounded-2xl bg-red-500/20 p-3 text-center ring-1 ring-red-400/30">
                <span className="block text-lg font-extrabold text-red-200">{totalDisputes}</span>
                <span className="text-[10px] font-semibold text-red-200">
                  {strings.nbcTotalDisputes}
                </span>
              </div>
              <div className="rounded-2xl bg-amber-400/20 p-3 text-center ring-1 ring-amber-300/30">
                <span className="block text-lg font-extrabold text-amber-200">{flaggedOrgs}</span>
                <span className="text-[10px] font-semibold text-amber-200">
                  {strings.nbcFlaggedOrgs}
                </span>
              </div>
            </div>
          </section>

          {/* Institution Cards (Mobile-First) */}
          <section className="space-y-3">
            {rows.map((row) => {
              const name = lang === "km" ? row.institution_kh : row.institution;
              const isSpike = row.trend === "SPIKE";
              const isWatch = row.trend === "WATCH";
              const barWidth = Math.min(100, Math.max(4, Math.round(row.disputeRate * 5)));

              return (
                <article
                  key={row.institutionId}
                  className={`rounded-2xl border p-4 shadow-2xs ${
                    isSpike
                      ? "border-red-300 bg-red-50/50"
                      : isWatch
                        ? "border-amber-300 bg-amber-50/40"
                        : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isSpike
                            ? "bg-red-100 text-red-700"
                            : isWatch
                              ? "bg-amber-100 text-amber-800"
                              : "bg-navy-100 text-navy-900"
                        }`}
                      >
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="text-sm font-extrabold text-navy-900">{name}</h2>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {row.kind.replace("_", " ")}
                        </span>
                      </div>
                    </div>

                    {isSpike ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                        <ShieldAlert className="h-3 w-3" />
                        Spike
                      </span>
                    ) : isWatch ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                        <AlertTriangle className="h-3 w-3" />
                        Watch
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-800">
                        Normal
                      </span>
                    )}
                  </div>

                  {/* Dispute Rate Bar */}
                  <div className="mt-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">
                        {row.disputes} disputes / {row.checks} checks
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-extrabold ${
                          isSpike
                            ? "text-red-700"
                            : isWatch
                              ? "text-amber-800"
                              : "text-teal-800"
                        }`}
                      >
                        {isSpike && <TrendingUp className="h-3.5 w-3.5" />}
                        {row.disputeRate}% {strings.nbcDisputeRate}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isSpike
                            ? "bg-red-600"
                            : isWatch
                              ? "bg-amber-500"
                              : "bg-teal-600"
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </main>
      )}

      <MobileBottomNav />
    </div>
  );
}
