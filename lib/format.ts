import type { Language } from "./i18n";

/**
 * Masks sensitive national ID / document numbers so only the prefix and last 3 chars show.
 * Example: "010000002" -> "01••••002"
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

export function formatScorePercent(score: number | null | undefined): string {
  if (typeof score !== "number") return "—";
  return `${Math.round(score * 100)}%`;
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
