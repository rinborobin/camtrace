"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

export function ListGroup({
  header,
  footer,
  children,
  className = "",
}: {
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`px-4 ${className}`}>
      {header && <h2 className="mb-2 px-1 text-section font-bold text-ink">{header}</h2>}
      <div className="divide-y divide-line overflow-hidden rounded-group border border-line bg-card">
        {children}
      </div>
      {footer && <p className="mt-2 px-1 text-caption text-muted">{footer}</p>}
    </section>
  );
}

export interface ListRowProps {
  icon?: LucideIcon;
  iconTone?: "royal" | "clear" | "lost" | "disputed" | "muted";
  leading?: React.ReactNode;
  title: React.ReactNode;
  detail?: React.ReactNode;
  trailing?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  tone?: "default" | "danger";
  chevron?: boolean;
}

const ICON_TONES = {
  royal: "bg-royal-50 text-royal",
  clear: "bg-clear-50 text-clear",
  lost: "bg-lost-50 text-lost",
  disputed: "bg-disputed-50 text-disputed",
  muted: "bg-paper text-muted",
};

export function ListRow({
  icon: Icon,
  iconTone = "royal",
  leading,
  title,
  detail,
  trailing,
  href,
  onClick,
  tone = "default",
  chevron,
}: ListRowProps) {
  const interactive = Boolean(href || onClick);
  const showChevron = chevron ?? interactive;
  const body = (
    <>
      {leading ??
        (Icon && (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ICON_TONES[iconTone]}`}
          >
            <Icon aria-hidden className="h-5 w-5" />
          </span>
        ))}
      <span className="min-w-0 flex-1">
        <span
          className={`block text-row font-semibold [overflow-wrap:anywhere] ${
            tone === "danger" ? "text-disputed" : "text-ink"
          }`}
        >
          {title}
        </span>
        {detail && (
          <span className="mt-0.5 block text-secondary text-muted [overflow-wrap:anywhere]">{detail}</span>
        )}
      </span>
      {trailing && <span className="shrink-0">{trailing}</span>}
      {showChevron && <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-muted" />}
    </>
  );
  const cls = `flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left ${
    interactive ? "press cursor-pointer hover:bg-paper" : ""
  }`;

  if (href) {
    return (
      <Link href={href} className={cls}>
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    );
  }
  return <div className={cls}>{body}</div>;
}
