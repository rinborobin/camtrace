"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { AlertItem } from "@/lib/types";
import { fetchAlertById } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { AlertDetailFlow } from "@/components/alerts/AlertDetailFlow";
import { DashboardSkeleton, ErrorState } from "@/components/ui/StateViews";

export default function AlertDetailPage() {
  const params = useParams<{ personId: string; alertId: string }>();
  const personId = params?.personId ?? "";
  const alertId = params?.alertId ?? "";
  const { strings } = useLanguage();

  const [alert, setAlert] = useState<AlertItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const found = await fetchAlertById(personId, alertId);
      if (!found) {
        setError("Alert record not found for this citizen.");
      }
      setAlert(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load alert.");
    } finally {
      setLoading(false);
    }
  }, [personId, alertId]);

  useEffect(() => {
    if (personId && alertId) {
      void load();
    }
  }, [personId, alertId, load]);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <AppHeader activePersonId={personId} />

      <main className="mx-auto max-w-lg px-4 py-5">
        <Link
          href={`/dashboard/${encodeURIComponent(personId)}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          {strings.backToDashboard}
        </Link>

        {loading && <DashboardSkeleton />}
        {!loading && error && <ErrorState message={error} onRetry={load} />}
        {!loading && !error && alert && (
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <AlertDetailFlow
              personId={personId}
              alert={alert}
              onResponded={() => {
                void load();
              }}
            />
          </div>
        )}
      </main>

      <MobileBottomNav activePersonId={personId} />
    </div>
  );
}
