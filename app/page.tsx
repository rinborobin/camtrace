"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Fingerprint,
  Lock,
  ScanFace,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { DemoPerson } from "@/lib/types";
import { fetchDemoPeople, loginSession, resetDemoData } from "@/lib/api";
import { getInitials } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { ErrorState } from "@/components/ui/StateViews";

export default function LoginPage() {
  const router = useRouter();
  const { lang, strings } = useLanguage();
  const [people, setPeople] = useState<DemoPerson[]>([]);
  const [selectedId, setSelectedId] = useState<string>("p-dara");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const loadPeople = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchDemoPeople();
      setPeople(list);
      if (list.length > 0 && !list.some((p) => p.personId === selectedId)) {
        setSelectedId(list[0].personId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load demo profiles.");
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    void loadPeople();
  }, [loadPeople]);

  const handleCitizenLogin = async (personId: string) => {
    setVerifyingId(personId);
    setError(null);
    try {
      await loginSession({ role: "citizen", personId });
      router.push(`/dashboard/${encodeURIComponent(personId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
      setVerifyingId(null);
    }
  };

  const handleRoleJump = async (role: "bank" | "nbc") => {
    try {
      await loginSession({ role });
    } catch {
      // Allow navigation even while stubs ignore auth
    }
    router.push(role === "bank" ? "/bank" : "/nbc");
  };

  const handleReset = async () => {
    try {
      await resetDemoData();
      await loadPeople();
    } catch {
      // Ignore if server disallows demo reset
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <AppHeader onResetDemo={handleReset} />

      <main className="mx-auto max-w-lg px-4 pt-5 sm:pt-8">
        {/* Hero Block */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            {strings.camdxBadge}
          </div>

          <h1 className="mt-3.5 text-3xl font-extrabold tracking-tight text-navy-900">
            {strings.tagline}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            {strings.subtitle}
          </p>
        </div>

        {/* Mock CamDigiKey Login Card */}
        <section className="mt-6 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-teal-300">
              <ScanFace className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-navy-900">{strings.loginHeading}</h2>
              <p className="text-xs text-slate-500">{strings.loginSub}</p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {strings.pickPersona}
            </p>

            {loading && (
              <div className="space-y-2.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-100" />
                ))}
              </div>
            )}

            {!loading && error && <ErrorState message={error} onRetry={loadPeople} />}

            {!loading &&
              people.map((p) => {
                const isSelected = selectedId === p.personId;
                const isVerifying = verifyingId === p.personId;
                const primaryName = lang === "km" ? p.nameKh : p.name;
                const secondaryName = lang === "km" ? p.name : p.nameKh;

                return (
                  <div
                    key={p.personId}
                    onClick={() => setSelectedId(p.personId)}
                    role="radio"
                    aria-checked={isSelected}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedId(p.personId);
                      }
                    }}
                    className={`cursor-pointer rounded-2xl border-2 p-3.5 transition-all ${
                      isSelected
                        ? "border-navy-900 bg-navy-100/35 shadow-2xs"
                        : "border-slate-200/80 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-100 text-sm font-extrabold text-navy-900">
                          {getInitials(p.name)}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-sm font-extrabold text-navy-900">{primaryName}</h3>
                            <span className="text-xs text-slate-400">({secondaryName})</span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">{p.story}</p>
                        </div>
                      </div>
                      {isSelected && <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-navy-900" />}
                    </div>

                    {isVerifying && (
                      <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-navy-900 px-3 py-2 text-xs font-semibold text-teal-200">
                        <Fingerprint className="h-4 w-4 animate-pulse" />
                        {strings.verifying}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          <button
            type="button"
            disabled={verifyingId !== null || !selectedId || loading}
            onClick={() => void handleCitizenLogin(selectedId)}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-navy-900 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-navy-800 disabled:opacity-60"
          >
            <ShieldCheck className="h-4.5 w-4.5 text-teal-300" />
            {verifyingId ? strings.verifying : strings.loginButton}
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>

        {/* Quick Demo Shortcuts for Bank & NBC */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void handleRoleJump("bank")}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-xs font-bold text-navy-900 shadow-2xs transition-colors hover:border-navy-900"
          >
            <Building2 className="h-4 w-4 text-teal-700" />
            {strings.bankPortal}
          </button>
          <button
            type="button"
            onClick={() => void handleRoleJump("nbc")}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-xs font-bold text-navy-900 shadow-2xs transition-colors hover:border-navy-900"
          >
            <BarChart3 className="h-4 w-4 text-teal-700" />
            NBC Monitor
          </button>
        </div>

        {/* Ministry Trust Strip */}
        <div className="mt-4 grid grid-cols-2 gap-2 text-center text-[11px] font-semibold text-slate-600 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
            <strong className="block text-navy-900">MOI</strong>
            IDs & eKYC
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
            <strong className="block text-navy-900">MOC · MEF</strong>
            Businesses
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
            <strong className="block text-navy-900">MPWT</strong>
            Vehicles
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
            <strong className="block text-navy-900">MLVT</strong>
            NSSF
          </div>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
          <Lock className="h-3.5 w-3.5 text-teal-700" />
          {strings.liveNotice}
        </p>
      </main>
    </div>
  );
}
