"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export interface AppBarProps {
  title: string;
  back?: string | (() => void);
  backLabel?: string;
  trailing?: React.ReactNode;
  large?: boolean;
}

function BackControl({
  back,
  label,
}: {
  back: string | (() => void);
  label: string;
}) {
  const cls =
    "press -ml-2 inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-0.5 rounded-full pr-2 text-body font-semibold text-royal hover:bg-royal-50";
  const content = (
    <>
      <ChevronLeft aria-hidden className="h-6 w-6" />
      <span>{label}</span>
    </>
  );
  return typeof back === "string" ? (
    <Link href={back} className={cls}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={back} className={cls}>
      {content}
    </button>
  );
}

export function AppBar({
  title,
  back,
  backLabel = "Back",
  trailing,
  large = false,
}: AppBarProps) {
  return (
    <header
      className={
        large ? "bg-paper" : "sticky top-0 z-20 bg-paper/90 backdrop-blur-md"
      }
    >
      {(!large || back || trailing) && (
        <div className="flex min-h-12 items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 flex-1 items-center">
            {back && <BackControl back={back} label={backLabel} />}
          </div>
          {!large && (
            <h1 className="min-w-0 flex-[2] truncate text-center text-row font-bold text-ink">
              {title}
            </h1>
          )}
          <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
            {trailing}
          </div>
        </div>
      )}
      {large && (
        <h1 className="px-4 pb-2 pt-4 text-large font-bold tracking-tight text-ink [text-wrap:balance]">
          {title}
        </h1>
      )}
    </header>
  );
}
