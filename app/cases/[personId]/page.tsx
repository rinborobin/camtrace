"use client";

import React, { Suspense, useCallback } from "react";
import { useParams } from "next/navigation";
import { FolderOpen } from "lucide-react";
import { fetchAlerts } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppBar } from "@/components/mobile/AppBar";
import { ErrorView } from "@/components/mobile/ErrorView";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { ScreenSkeleton } from "@/components/mobile/Skeleton";
import { CitizenTabBar } from "@/components/shell/CitizenTabBar";
import { casesFromAlerts } from "@/lib/ui/cases";
import { reloginSavedCitizen, retryAfterRelogin } from "@/lib/ui/relogin";
import { useDemoRefresh } from "@/lib/ui/use-demo-refresh";
import { useLoad } from "@/lib/ui/use-load";

function CasesContent() {
  const params = useParams<{ personId: string }>();
  const personId = decodeURIComponent(params?.personId ?? "");
  const { lang, strings } = useLanguage();
  const loader = useCallback(
    () => retryAfterRelogin(() => fetchAlerts(personId), reloginSavedCitizen),
    [personId],
  );
  const { data, error, loading, reload } = useLoad(loader, [personId]);
  useDemoRefresh(reload);
  const cases = casesFromAlerts(data ?? []);

  return (
    <>
      <main className="space-y-4 pb-28">
        <AppBar large title={strings.tabCases} />
        {loading && <ScreenSkeleton label={strings.loading} />}
        {!loading && error && <ErrorView message={error} onRetry={reload} />}
        {!loading && data && (
          <ListGroup>
            {cases.length === 0 ? (
              <ListRow icon={FolderOpen} iconTone="muted" title={<span className="text-muted">{strings.casesEmpty}</span>} />
            ) : (
              cases.map(({ caseId, alert }) => (
                <ListRow
                  key={caseId}
                  icon={FolderOpen}
                  title={<span className="tabular tracking-wide">{caseId}</span>}
                  detail={
                    <>
                      {alert.title}
                      <span className="tabular block">{formatDateTime(alert.createdAt, lang)}</span>
                    </>
                  }
                  href={`/disputes/${encodeURIComponent(caseId)}`}
                />
              ))
            )}
          </ListGroup>
        )}
      </main>
      <CitizenTabBar />
    </>
  );
}

export default function CasesPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <CasesContent />
    </Suspense>
  );
}
