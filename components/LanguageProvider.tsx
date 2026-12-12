"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { Language } from "@/lib/types";
import { t } from "@/lib/i18n";

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  strings: ReturnType<typeof t>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const LANG_KEY = "camtrace_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_KEY);
      if (saved === "en" || saved === "km") {
        setLangState(saved);
      }
    } catch {
      // Ignore storage access failures
    }
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      // Ignore
    }
  };

  const toggleLang = () => setLang(lang === "en" ? "km" : "en");

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        strings: t(lang),
      }}
    >
      <div className={lang === "km" ? "font-khmer" : "font-sans"}>{children}</div>
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}

export function LanguageToggle() {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 text-xs font-semibold shadow-2xs"
      role="group"
      aria-label="Language switcher"
    >
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-full px-2.5 py-1 transition-colors ${
          lang === "en"
            ? "bg-navy-900 text-white"
            : "text-slate-600 hover:text-navy-900"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("km")}
        className={`font-khmer rounded-full px-2.5 py-1 transition-colors ${
          lang === "km"
            ? "bg-navy-900 text-white"
            : "text-slate-600 hover:text-navy-900"
        }`}
      >
        ខ្មែរ
      </button>
    </div>
  );
}
