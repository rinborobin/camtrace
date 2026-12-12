"use client";

import React from "react";
import { Loader2 } from "lucide-react";

type Variant = "primary" | "secondary" | "destructive" | "plain";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-royal text-white hover:bg-royal-700",
  secondary: "border border-line bg-card text-ink hover:bg-paper",
  destructive: "bg-disputed text-white hover:brightness-95",
  plain: "text-royal hover:bg-royal-50",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  pending?: boolean;
  block?: boolean;
}

export function Button({
  variant = "primary",
  pending = false,
  block = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={`press inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 text-body font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
        block ? "w-full" : ""
      } ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {pending && <Loader2 aria-hidden className="h-4 w-4 motion-safe:animate-spin" />}
      {children}
    </button>
  );
}
