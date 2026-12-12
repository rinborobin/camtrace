"use client";

import React from "react";
import Link from "next/link";
import { RotateCcw, ShieldCheck, Users } from "lucide-react";
import { LanguageToggle, useLanguage } from "@/components/LanguageProvider";

interface AppHeaderProps {
  activePersonId?: string;
  onResetDemo?: () => void;
}

export function AppHeader({ activePersonId, onResetDemo }: AppHeaderProps) {
  const { strings } = useLanguage();
  const isMock = process.env.NEXT_PUBLIC_USE_FRONTEND_MOCK !== "false";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
      {isMock && (
        <div className="bg-navy-900 px-3 py-1 text-center text-[11px] font-medium text-teal-200">
          <span>{strings.mockBanner}</span>
        </div>
      )}
      <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-teal-300 shadow-xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-navy-900">
              {strings.appName}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {strings.tagline}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {activePersonId && (
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-navy-900 hover:text-navy-900"
            >
              <Users className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{strings.switchPersona}</span>
            </Link>
          )}

          {onResetDemo && isMock && (
            <button
              type="button"
              onClick={onResetDemo}
              title={strings.resetDemo}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{strings.resetDemo}</span>
            </button>
          )}

          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}
