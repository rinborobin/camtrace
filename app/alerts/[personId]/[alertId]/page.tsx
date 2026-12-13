"use client";

import React, { Suspense, useCallback } from "react";
import { useParams } from "next/navigation";
import { fetchAlertById, fetchFootprint } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";
import { AlertDetailFlow } from "@/components/alerts/AlertDetailFlow";
import { AppBar } from "@/components/mobile/AppBar";
import { ErrorView } from "@/components/mobile/ErrorView";
import { ScreenSkeleton } from "@/components/mobile/Skeleton";
import { CitizenTabBar } from "@/components/shell/CitizenTabBar";
import { reloginSavedCitizen, retryAfterRelogin } from "@/lib/ui/relogin";
import { useDemoRefresh } from "@/lib/ui/use-demo-refresh";
import { useLoad } from "@/lib/ui/use-load";

function AlertDetailContent() {
  const params = useParams<{ personId: string; alertId: string }>();
  const personId = decodeURIComponent(params?.personId ?? "");
  const alertId = decodeURIComponent(params?.alertId ?? "");
  const { strings } = useLanguage();

  const loader = useCallback(
    () =>
      retryAfterRelogin(
        () => Promise.all([fetchAlertById(personId, alertId), fetchFootprint(personId)]),
        reloginSavedCitizen,
      ),
    [personId, alertId],
  );
  const { data, error, loading, reload } = useLoad(loader, [personId, alertId]);
  useDemoRefresh(reload);

  return (
    <>
      <AppBar
        title={strings.alertDetailTitle}
        back={`/alerts/${encodeURIComponent(personId)}`}
        backLabel={strings.tabAlerts}
      />
      <main className="pb-28 pt-2">
        {loading && <ScreenSkeleton label={strings.loading} />}
        {!loading && error && <ErrorView message={error} onRetry={reload} />}
        {!loading && data && !data[0] && <ErrorView message={strings.alertNotFound} />}
        {!loading && data?.[0] && (
          <AlertDetailFlow key={data[0].id} alert={data[0]} footprint={data[1]} onResponded={() => reload()} />
        )}
      </main>
      <CitizenTabBar />
    </>
  );
}

export default function AlertDetailPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <AlertDetailContent />
    </Suspense>
  );
}
