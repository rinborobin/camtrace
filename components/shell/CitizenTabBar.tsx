"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, FolderOpen, House, Users } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { personIdFromPath } from "@/lib/ui/demo-nav";
import { useSession } from "./use-session";

interface CitizenTabBarProps {
  openAlertCount?: number;
}

function TabBarInner({ openAlertCount = 0 }: CitizenTabBarProps) {
  const pathname = usePathname();
  const { strings } = useLanguage();
  const { session } = useSession(pathname);
  // Session first (fetched after mount, so server and first client render agree), then the route.
  const me = (session?.role === "citizen" ? session.personId : null) ?? personIdFromPath(pathname) ?? "";
  const id = encodeURIComponent(me);
  const home = `/dashboard/${id}`;
  const viewingOther = pathname.startsWith("/dashboard/") && pathname !== home;

  const tabs = [
    { href: home, label: strings.tabHome, icon: House, active: pathname === home, badge: 0 },
    {
      href: `/alerts/${id}`,
      label: strings.tabAlerts,
      icon: Bell,
      active: pathname.startsWith("/alerts"),
      badge: openAlertCount,
    },
    {
      href: `/family/${id}`,
      label: strings.tabFamily,
      icon: Users,
      active: pathname.startsWith("/family") || viewingOther,
      badge: 0,
    },
    {
      href: `/cases/${id}`,
      label: strings.tabCases,
      icon: FolderOpen,
      active: pathname.startsWith("/cases") || pathname.startsWith("/disputes"),
      badge: 0,
    },
  ];

  return (
    <nav
      aria-label={strings.tabsLabel}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {tabs.map(({ href, label, icon: Icon, active, badge }) => (
          <li key={label}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`press flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 text-caption font-semibold ${
                active ? "text-royal" : "text-muted hover:text-ink"
              }`}
            >
              <span className="relative">
                <Icon aria-hidden className="h-6 w-6" strokeWidth={active ? 2.4 : 1.8} />
                {badge > 0 && (
                  <span className="tabular absolute -right-2.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-disputed px-1 text-[12px] font-bold leading-none text-white ring-2 ring-card">
                    {badge > 9 ? "9+" : badge}
                    <span className="sr-only"> {strings.openAlertsSr}</span>
                  </span>
                )}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function CitizenTabBar(props: CitizenTabBarProps) {
  return (
    <Suspense fallback={null}>
      <TabBarInner {...props} />
    </Suspense>
  );
}
