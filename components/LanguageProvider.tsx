"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import { t, type Language } from "@/lib/i18n";

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  strings: ReturnType<typeof t>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const LANG_KEY = "camtrace_lang";

// The chosen language lives in localStorage (with an in-memory fallback when storage is blocked).
let memoryLang: Language = "en";
const listeners = new Set<() => void>();

function readLang(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "km") return saved;
  } catch {
    // Storage blocked: fall through to memory.
  }
  return memoryLang;
}

function writeLang(next: Language) {
  memoryLang = next;
  try {
    window.localStorage.setItem(LANG_KEY, next);
  } catch {
    // Storage blocked: memory still holds it for this tab.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as Language);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang: writeLang,
        toggleLang: () => writeLang(lang === "en" ? "km" : "en"),
        strings: t(lang),
      }}
    >
      <div lang={lang === "km" ? "km" : "en"} className={lang === "km" ? "font-khmer" : "font-sans"}>
        {children}
      </div>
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
