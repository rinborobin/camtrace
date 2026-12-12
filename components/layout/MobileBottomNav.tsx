"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BellRing, Building2, ShieldCheck } from "lucide-react";
import { getLastActivePersonId, setLastActivePersonId } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";

interface MobileBottomNavProps {
  activePersonId?: string;
  openAlertCount?: number;
}

function MobileBottomNavInner({
  activePersonId,
  openAlertCount = 0,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const { strings } = useLanguage();
  const [resolvedPersonId, setResolvedPersonId] = useState<string>(activePersonId || "p-dara");

  useEffect(() => {
    if (activePersonId) {
      setLastActivePersonId(activePersonId);
      setResolvedPersonId(activePersonId);
    } else {
      setResolvedPersonId(getLastActivePersonId());
    }
  }, [activePersonId]);

  const items = [
    {
      href: `/dashboard/${encodeURIComponent(resolvedPersonId)}`,
      label: strings.navFootprint,
      icon: ShieldCheck,
      active: pathname.startsWith("/dashboard"),
      badge: 0,
    },
    {
      href: `/alerts/${encodeURIComponent(resolvedPersonId)}`,
      label: strings.navAlerts,
      icon: BellRing,
      active: pathname.startsWith("/alerts") || pathname.startsWith("/disputes"),
      badge: openAlertCount,
    },
    {
      href: "/bank",
      label: strings.navBank,
      icon: Building2,
      active: pathname.startsWith("/bank"),
      badge: 0,
    },
    {
      href: "/nbc",
      label: strings.navNbc,
      icon: BarChart3,
      active: pathname.startsWith("/nbc"),
      badge: 0,
    },
  ];

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(11,37,69,0.06)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 px-1.5 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold transition-colors active:scale-95 ${
                item.active
                  ? "bg-navy-100/80 text-navy-900"
                  : "text-slate-500 hover:bg-slate-50 hover:text-navy-900"
              }`}
            >
              <span className="relative">
                <Icon
                  className={`h-5 w-5 ${item.active ? "text-teal-700" : "text-slate-500"}`}
                />
                {item.badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-extrabold leading-none text-white ring-2 ring-white">
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                )}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileBottomNav(props: MobileBottomNavProps) {
  return (
    <Suspense fallback={null}>
      <MobileBottomNavInner {...props} />
    </Suspense>
  );
}
