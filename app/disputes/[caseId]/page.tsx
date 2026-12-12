"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { DisputeCase } from "@/lib/types";
import { fetchDisputeCase, getLastActivePersonId } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";
import { AppHeader } from "@/components/layout/AppHeader";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CaseStatusView } from "@/components/cases/CaseStatusView";
import { DashboardSkeleton, ErrorState } from "@/components/ui/StateViews";

export default function DisputeCasePage() {
  const params = useParams<{ caseId: string }>();
  const caseId = params?.caseId ?? "";
  const { strings } = useLanguage();

  const [dispute, setDispute] = useState<DisputeCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fallbackPersonId, setFallbackPersonId] = useState("dara");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const found = await fetchDisputeCase(caseId);
      if (!found) {
        setError(
          `Case "${caseId}" was not found. In mock mode, file a "This was not me" report first.`
        );
      }
      setDispute(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load case.");
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    setFallbackPersonId(getLastActivePersonId());
    if (caseId) {
      void load();
    }
  }, [caseId, load]);

  const activePersonId = dispute?.personId ?? fallbackPersonId;

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <AppHeader activePersonId={activePersonId} />

      <main className="mx-auto max-w-lg px-4 py-5">
        <Link
          href={`/alerts/${encodeURIComponent(activePersonId)}`}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 hover:text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" />
          {strings.navAlerts}
        </Link>

        {loading && <DashboardSkeleton />}
        {!loading && error && <ErrorState message={error} onRetry={load} />}
        {!loading && !error && dispute && <CaseStatusView dispute={dispute} />}
      </main>

      <MobileBottomNav activePersonId={activePersonId} />
    </div>
  );
}
