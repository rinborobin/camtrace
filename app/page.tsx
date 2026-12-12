"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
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
  Users,
} from "lucide-react";
import type { PersonProfile } from "@/lib/types";
import { getDemoPersonas, resetDemoState } from "@/lib/api";
import { maskDocumentNumber } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { SignalBadge } from "@/components/ui/Badges";

export default function LoginPage() {
  const router = useRouter();
  const { lang, strings } = useLanguage();
  const [personas, setPersonas] = useState<PersonProfile[]>([]);
  const [selectedId, setSelectedId] = useState<string>("dara");
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const loadPersonas = () => {
    setPersonas(getDemoPersonas());
  };

  useEffect(() => {
    loadPersonas();
  }, []);

  const handleContinue = (targetId: string) => {
    setVerifyingId(targetId);
    window.setTimeout(() => {
      router.push(`/dashboard/${encodeURIComponent(targetId)}`);
    }, 450);
  };

  const handleReset = () => {
    resetDemoState();
    loadPersonas();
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

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            {strings.tagline}
          </h1>
          <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600">
            {strings.subtitle}
          </p>
        </div>

        {/* Mock CamDigiKey Login Card */}
        <section className="mt-7 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-teal-300">
                <ScanFace className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-navy-900">{strings.loginHeading}</h2>
                <p className="text-xs text-slate-500">{strings.loginSub}</p>
              </div>
            </div>
          </div>

          {/* Demo Citizen Persona Selector */}
          <div className="mt-4 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {strings.pickPersona}
            </p>

            {personas.map((p) => {
              const isSelected = selectedId === p.id;
              const isVerifying = verifyingId === p.id;
              const name = lang === "km" ? p.full_name_kh : p.full_name;
              const secondaryName = lang === "km" ? p.full_name : p.full_name_kh;
              const tag = lang === "km" ? p.persona_tag_kh : p.persona_tag;
              const summary = lang === "km" ? p.persona_summary_kh : p.persona_summary;

              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedId(p.id);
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
                      <div
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                          p.signal_status === "DISPUTED" || p.signal_status === "LOST"
                            ? "bg-red-100 text-red-700"
                            : p.family_mode
                              ? "bg-teal-100 text-teal-800"
                              : "bg-navy-100 text-navy-900"
                        }`}
                      >
                        {p.avatar_initials}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-sm font-extrabold text-navy-900">{name}</h3>
                          <span className="text-xs text-slate-400">({secondaryName})</span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                            ID {maskDocumentNumber(p.id_number)}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              p.id === "dara"
                                ? "bg-red-100 text-red-700"
                                : p.id === "srey"
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {tag}
                          </span>
                          {p.family_mode && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-teal-100 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                              <Users className="h-3 w-3" />
                              Family
                            </span>
                          )}
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{summary}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <SignalBadge status={p.signal_status} size="sm" />
                      {isSelected && (
                        <CheckCircle2 className="h-4.5 w-4.5 text-navy-900" />
                      )}
                    </div>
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
            disabled={verifyingId !== null || !selectedId}
            onClick={() => handleContinue(selectedId)}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-navy-900 px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-navy-800 disabled:opacity-70"
          >
            <ShieldCheck className="h-4.5 w-4.5 text-teal-300" />
            {verifyingId ? strings.verifying : strings.loginButton}
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>

        {/* Quick Demo Shortcuts for Bank & NBC */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <Link
            href="/bank"
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-xs font-bold text-navy-900 shadow-2xs transition-colors hover:border-navy-900"
          >
            <Building2 className="h-4 w-4 text-teal-700" />
            {strings.bankPortal}
          </Link>
          <Link
            href="/nbc"
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-xs font-bold text-navy-900 shadow-2xs transition-colors hover:border-navy-900"
          >
            <BarChart3 className="h-4 w-4 text-teal-700" />
            NBC Monitor
          </Link>
        </div>

        {/* Ministry Trust Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2 text-center text-[11px] font-semibold text-slate-600 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
            <strong className="block text-navy-900">MOI</strong>
            IDs & eKYC Checks
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
            <strong className="block text-navy-900">MOC · MEF</strong>
            Businesses & Tax
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
            <strong className="block text-navy-900">MPWT</strong>
            Vehicles
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white px-2.5 py-2">
            <strong className="block text-navy-900">MLVT</strong>
            Employers & NSSF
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
