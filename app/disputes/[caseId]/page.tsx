"use client";

import React, { Suspense, useCallback } from "react";
import { useParams } from "next/navigation";
import { fetchDisputeCase } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";
import { CaseStatusView } from "@/components/cases/CaseStatusView";
import { AppBar } from "@/components/mobile/AppBar";
import { ErrorView } from "@/components/mobile/ErrorView";
import { ScreenSkeleton } from "@/components/mobile/Skeleton";
import { CitizenTabBar } from "@/components/shell/CitizenTabBar";
import { reloginSavedCitizen, retryAfterRelogin } from "@/lib/ui/relogin";
import { useLoad } from "@/lib/ui/use-load";

function CaseContent() {
  const params = useParams<{ caseId: string }>();
  const caseId = decodeURIComponent(params?.caseId ?? "");
  const { strings } = useLanguage();
  const loader = useCallback(
    () => retryAfterRelogin(() => fetchDisputeCase(caseId), reloginSavedCitizen),
    [caseId],
  );
  const { data, error, loading, reload } = useLoad(loader, [caseId]);

  return (
    <>
      <AppBar
        title={strings.caseTitle}
        back={data ? `/cases/${encodeURIComponent(data.personId)}` : undefined}
        backLabel={strings.tabCases}
      />
      <main className="pb-28 pt-2">
        {loading && <ScreenSkeleton label={strings.loading} />}
        {!loading && error && <ErrorView message={error} onRetry={reload} />}
        {!loading && data && <CaseStatusView dispute={data} />}
      </main>
      <CitizenTabBar />
    </>
  );
}

export default function CasePage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <CaseContent />
    </Suspense>
  );
}
