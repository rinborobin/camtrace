"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Lock,
  Radio,
  ScanFace,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Zap,
} from "lucide-react";
import type { BankSignalResponse, PersonProfile, SimulateCheckResult } from "@/lib/types";
import {
  fetchBankSignal,
  getDemoPersonas,
  resetDemoState,
  simulateBankCheck,
  SIMULATOR_INSTITUTIONS,
} from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { AlertLevelBadge, SignalBadge } from "@/components/ui/Badges";

type BankTab = "check" | "simulate";

function BankPortalContent() {
  const searchParams = useSearchParams();
  const { lang, strings } = useLanguage();

  const initialTab: BankTab = searchParams.get("tab") === "simulate" ? "simulate" : "check";
  const [tab, setTab] = useState<BankTab>(initialTab);
  const [personas, setPersonas] = useState<PersonProfile[]>([]);

  // Check Signal tab state
  const [idInput, setIdInput] = useState("020917463");
  const [checking, setChecking] = useState(false);
  const [signalResult, setSignalResult] = useState<BankSignalResponse | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  // Simulate Check tab state
  const [simPersonId, setSimPersonId] = useState("dara");
  const [simOrgId, setSimOrgId] = useState(SIMULATOR_INSTITUTIONS[0].id);
  const [simFacePct, setSimFacePct] = useState(42);
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<SimulateCheckResult | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  useEffect(() => {
    setPersonas(getDemoPersonas());
  }, []);

  useEffect(() => {
    if (searchParams.get("tab") === "simulate") {
      setTab("simulate");
    }
  }, [searchParams]);

  const runSignalCheck = async (targetId: string) => {
    const trimmed = targetId.trim();
    if (!trimmed) return;
    setChecking(true);
    setCheckError(null);
    try {
      const res = await fetchBankSignal(trimmed);
      setSignalResult(res);
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : "Could not check signal.");
    } finally {
      setChecking(false);
    }
  };

  const handleCheckSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSignalCheck(idInput);
  };

  const handleQuickPick = (idNumber: string) => {
    setIdInput(idNumber);
    void runSignalCheck(idNumber);
  };

  const handleSimulate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulating(true);
    setSimError(null);
    setSimResult(null);
    try {
      const org =
        SIMULATOR_INSTITUTIONS.find((o) => o.id === simOrgId) ?? SIMULATOR_INSTITUTIONS[0];
      const result = await simulateBankCheck({
        personId: simPersonId,
        requesterId: org.id,
        requesterName: org.name,
        requesterKind: org.kind,
        purpose: org.kind === "E_WALLET" ? "E_WALLET" : "ACCOUNT_OPENING",
        faceScore: Number((simFacePct / 100).toFixed(2)),
      });
      setSimResult(result);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : "Simulation failed.");
    } finally {
      setSimulating(false);
    }
  };

  const handleReset = () => {
    resetDemoState();
    setPersonas(getDemoPersonas());
    setSignalResult(null);
    setSimResult(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <AppHeader onResetDemo={handleReset} />

      <main className="mx-auto max-w-lg space-y-4 px-4 py-5">
        {/* Bank Portal Header */}
        <section className="rounded-3xl bg-navy-900 p-5 text-white shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-600/30 text-teal-300 ring-1 ring-teal-400/40">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                Bank / E-Wallet Onboarding API
              </span>
              <h1 className="text-base font-extrabold leading-tight">{strings.bankPageTitle}</h1>
            </div>
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{strings.bankPageSub}</p>

          {/* Segmented Mobile Tabs */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-white/10 p-1">
            <button
              type="button"
              onClick={() => setTab("check")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors ${
                tab === "check"
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-slate-200 hover:text-white"
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              {strings.bankTabCheck}
            </button>
            <button
              type="button"
              onClick={() => setTab("simulate")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-colors ${
                tab === "simulate"
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-slate-200 hover:text-white"
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              {strings.bankTabSimulate}
            </button>
          </div>
        </section>

        {/* TAB 1: CHECK ID SIGNAL */}
        {tab === "check" && (
          <div className="animate-fade-in-up space-y-4">
            <form
              onSubmit={handleCheckSubmit}
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <label htmlFor="bank-id-input" className="block text-xs font-bold text-navy-900">
                {strings.bankIdLabel}
              </label>

              <div className="mt-2 flex flex-col gap-2.5">
                <input
                  id="bank-id-input"
                  type="text"
                  inputMode="numeric"
                  value={idInput}
                  onChange={(e) => setIdInput(e.target.value)}
                  placeholder={strings.bankIdPlaceholder}
                  className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 font-mono text-base font-bold tracking-wider text-navy-900 placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:border-navy-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-100"
                />

                <button
                  type="submit"
                  disabled={checking || !idInput.trim()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-navy-900 px-4 py-3.5 text-sm font-extrabold text-white shadow-xs transition-colors hover:bg-navy-800 disabled:opacity-60"
                >
                  <Radio className={`h-4 w-4 text-teal-300 ${checking ? "animate-ping" : ""}`} />
                  {checking ? strings.bankChecking : strings.bankCheckBtn}
                </button>
              </div>

              {/* Quick Demo ID Chips */}
              <div className="mt-4 border-t border-slate-100 pt-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {strings.bankQuickPick}
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {personas.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleQuickPick(p.id_number)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors sm:flex-col sm:items-start ${
                        idInput === p.id_number
                          ? "border-navy-900 bg-navy-100/50"
                          : "border-slate-200 bg-slate-50/70 hover:border-slate-300"
                      }`}
                    >
                      <span className="text-xs font-extrabold text-navy-900">
                        {p.full_name.split(" ")[0]}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-600">
                        {p.id_number}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </form>

            {checkError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                {checkError}
              </div>
            )}

            {/* Signal Result Verdict Card */}
            {signalResult && (
              <section
                className={`animate-fade-in-up rounded-3xl border-2 p-5 shadow-sm ${
                  signalResult.status === "DISPUTED"
                    ? "border-red-500 bg-red-50"
                    : signalResult.status === "LOST"
                      ? "border-amber-400 bg-amber-50"
                      : "border-teal-400 bg-teal-50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {signalResult.status === "DISPUTED" ? (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-600 text-white">
                        <ShieldAlert className="h-6 w-6" />
                      </div>
                    ) : signalResult.status === "LOST" ? (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white">
                        <ShieldOff className="h-6 w-6" />
                      </div>
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white">
                        <ShieldCheck className="h-6 w-6" />
                      </div>
                    )}
                    <div>
                      <p className="font-mono text-xs font-bold text-slate-600">
                        ID {signalResult.idNumber}
                      </p>
                      <h2
                        className={`text-base font-extrabold ${
                          signalResult.status === "DISPUTED"
                            ? "text-red-900"
                            : signalResult.status === "LOST"
                              ? "text-amber-950"
                              : "text-teal-950"
                        }`}
                      >
                        {signalResult.status === "DISPUTED"
                          ? strings.bankVerdictBlock
                          : signalResult.status === "LOST"
                            ? strings.bankVerdictHold
                            : strings.bankVerdictAllow}
                      </h2>
                    </div>
                  </div>
                  <SignalBadge status={signalResult.status} size="md" />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-800">
                  {signalResult.status === "DISPUTED"
                    ? strings.bankBlockDesc
                    : signalResult.status === "LOST"
                      ? strings.bankHoldDesc
                      : strings.bankAllowDesc}
                </p>

                <div className="mt-3.5 grid grid-cols-2 gap-2 rounded-2xl bg-white/80 p-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      Signal
                    </span>
                    <span className="font-mono font-extrabold text-navy-900">
                      {signalResult.status}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold uppercase text-slate-400">
                      {signalResult.since ? "Flagged since" : "Checked at"}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {formatDateTime(signalResult.since ?? signalResult.checkedAt, lang)}
                    </span>
                  </div>
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-[11px] font-medium text-slate-600">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                  <span>{strings.bankPrivacyNote}</span>
                </p>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: SIMULATE LIVE BANK CHECK */}
        {tab === "simulate" && (
          <div className="animate-fade-in-up space-y-4">
            <form
              onSubmit={handleSimulate}
              className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
            >
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">{strings.simTitle}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{strings.simSub}</p>
              </div>

              {/* Target Citizen */}
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  {strings.simPersonLabel}
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {personas.map((p) => {
                    const selected = simPersonId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSimPersonId(p.id)}
                        className={`rounded-xl border-2 px-2.5 py-2.5 text-center transition-colors ${
                          selected
                            ? "border-navy-900 bg-navy-100/50 text-navy-900"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        <span className="block text-xs font-extrabold">
                          {p.full_name.split(" ")[0]}
                        </span>
                        <span className="mt-0.5 block text-[10px] font-semibold text-slate-500">
                          {p.lost_mode ? "Lost ID" : p.family_mode ? "Family" : "Active"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Institution */}
              <div>
                <label htmlFor="sim-org" className="block text-xs font-bold text-slate-700">
                  {strings.simOrgLabel}
                </label>
                <select
                  id="sim-org"
                  value={simOrgId}
                  onChange={(e) => setSimOrgId(e.target.value)}
                  className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-sm font-bold text-navy-900 focus:border-navy-900 focus:bg-white focus:outline-none"
                >
                  {SIMULATOR_INSTITUTIONS.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name} ({org.kind.replace("_", " ")})
                    </option>
                  ))}
                </select>
              </div>

              {/* Face Match Score Slider */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="sim-face"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700"
                  >
                    <ScanFace className="h-3.5 w-3.5 text-navy-900" />
                    {strings.simFaceLabel}
                  </label>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                      simFacePct < 60
                        ? "bg-red-100 text-red-700"
                        : "bg-teal-100 text-teal-800"
                    }`}
                  >
                    {simFacePct}% {simFacePct < 60 ? "· Low Risk Trigger" : "· Pass"}
                  </span>
                </div>

                <input
                  id="sim-face"
                  type="range"
                  min={15}
                  max={99}
                  value={simFacePct}
                  onChange={(e) => setSimFacePct(Number(e.target.value))}
                  className="mt-2.5 h-2.5 w-full cursor-pointer accent-navy-900"
                />

                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSimFacePct(42)}
                    className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700"
                  >
                    Preset: 42% (Scammer)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSimFacePct(94)}
                    className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800"
                  >
                    Preset: 94% (Real Owner)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={simulating}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-red-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-red-700 disabled:opacity-60"
              >
                <Zap className="h-4 w-4" />
                {simulating ? strings.simRunning : strings.simBtn}
              </button>
            </form>

            {simError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                {simError}
              </div>
            )}

            {simResult && (
              <section className="animate-fade-in-up space-y-3 rounded-3xl border-2 border-navy-900 bg-white p-4 shadow-sm">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                  <div>
                    <h3 className="text-sm font-extrabold text-navy-900">
                      {strings.simSuccessTitle}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {simResult.alertsCreated.length} alert(s) pushed to citizen&apos;s CamTrace
                      feed.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {simResult.alertsCreated.map((al) => (
                    <div
                      key={al.id}
                      className="rounded-xl border border-red-200 bg-red-50/50 p-3"
                    >
                      <AlertLevelBadge level={al.level} />
                      <p className="mt-1.5 text-xs font-extrabold text-navy-900">
                        {lang === "km" ? al.title_kh : al.title}
                      </p>
                    </div>
                  ))}
                </div>

                <Link
                  href={`/alerts/${encodeURIComponent(simPersonId)}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-navy-900 px-4 py-3 text-xs font-extrabold text-white hover:bg-navy-800"
                >
                  <AlertTriangle className="h-4 w-4 text-amber-300" />
                  {strings.simOpenAlerts}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </section>
            )}
          </div>
        )}
      </main>

      <MobileBottomNav />
    </div>
  );
}

export default function BankPortalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <BankPortalContent />
    </Suspense>
  );
}
