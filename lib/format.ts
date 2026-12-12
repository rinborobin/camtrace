import type { Language } from "./types";

/**
 * Masks sensitive national ID / document numbers so only the prefix and last 3 chars show.
 * Example: "010928475" -> "01••••475"
 */
export function maskDocumentNumber(value: string): string {
  const cleaned = value.trim();
  if (cleaned.length <= 5) return "•••••";
  const prefix = cleaned.slice(0, 2);
  const suffix = cleaned.slice(-3);
  return `${prefix}••••${suffix}`;
}

export function formatDate(iso: string, lang: Language = "en"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "km" ? "km-KH" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(iso: string, lang: Language = "en"): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "km" ? "km-KH" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatScorePercent(score: number): string {
  const pct = Math.round(score * 100);
  return `${pct}%`;
}

export function formatKhr(amount: number): string {
  return `${new Intl.NumberFormat("en-US").format(amount)} ៛`;
}
