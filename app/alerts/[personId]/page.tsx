"use client";

import React, { Suspense, useCallback, useLayoutEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, BellOff, CheckCircle2, ShieldAlert } from "lucide-react";
import type { Alert } from "@/lib/types";
import { fetchAlerts, fetchFootprint } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AlertDetailModal } from "@/components/alerts/AlertDetailModal";
import { inferAlertMinistries } from "@/components/alerts/AlertDetailFlow";
import { AppBar } from "@/components/mobile/AppBar";
import { ErrorView } from "@/components/mobile/ErrorView";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { ScreenSkeleton } from "@/components/mobile/Skeleton";
import { StatusChip } from "@/components/mobile/StatusChip";
import { CitizenTabBar } from "@/components/shell/CitizenTabBar";
import { reloginSavedCitizen, retryAfterRelogin } from "@/lib/ui/relogin";
import { useDemoRefresh } from "@/lib/ui/use-demo-refresh";
import { useLoad } from "@/lib/ui/use-load";

function AlertsContent() {
  const params = useParams<{ personId: string }>();
  const personId = decodeURIComponent(params?.personId ?? "");
  const { lang, strings } = useLanguage();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Next keeps this screen alive (hidden) after navigating away; close the alert sheet
  // when it hides so coming back shows the screen, not a stale sheet.
  useLayoutEffect(() => () => setSelectedId(null), []);

  const loader = useCallback(
    () =>
      retryAfterRelogin(
        () => Promise.all([fetchAlerts(personId), fetchFootprint(personId)]),
        reloginSavedCitizen,
      ),
    [personId],
  );
  const { data, error, loading, reload } = useLoad(loader, [personId]);
  useDemoRefresh(reload);

  const alerts = data?.[0] ?? [];
  const open = alerts.filter((a) => a.response === null);
  const answered = alerts.filter((a) => a.response !== null);
  const selected = alerts.find((a) => a.id === selectedId) ?? null;

  const row = (a: Alert) => (
    <ListRow
      key={a.id}
      icon={a.response === "not_me" ? ShieldAlert : a.response === "me" ? CheckCircle2 : AlertTriangle}
      iconTone={a.response === "me" ? "clear" : a.level === "high" || a.response === "not_me" ? "disputed" : "lost"}
      title={a.title}
      detail={
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          {a.response === null ? (
            <StatusChip level={a.level} />
          ) : (
            <span className="font-semibold text-ink">
              {a.response === "me" ? strings.answeredMe : strings.answeredNotMe}
              {a.caseId && <span className="tabular"> · {a.caseId}</span>}
            </span>
          )}
          <span className="tabular">
            {formatDateTime(a.createdAt, lang)} · {inferAlertMinistries(a.rule).join(", ")}
          </span>
        </span>
      }
      onClick={() => setSelectedId(a.id)}
    />
  );

  return (
    <>
      <main className="space-y-6 pb-28">
        <AppBar large title={strings.tabAlerts} />
        {loading && <ScreenSkeleton label={strings.loading} />}
        {!loading && error && <ErrorView message={error} onRetry={reload} />}
        {!loading && data && alerts.length === 0 && (
          <ListGroup>
            <ListRow icon={BellOff} iconTone="muted" title={<span className="text-muted">{strings.alertsEmpty}</span>} />
          </ListGroup>
        )}
        {open.length > 0 && <ListGroup header={strings.activeAlertsHeading}>{open.map(row)}</ListGroup>}
        {answered.length > 0 && <ListGroup header={strings.answered}>{answered.map(row)}</ListGroup>}
      </main>

      <AlertDetailModal
        alert={selected}
        footprint={data?.[1] ?? null}
        onClose={() => setSelectedId(null)}
        onResponded={() => reload()}
      />
      <CitizenTabBar openAlertCount={open.length} />
    </>
  );
}

export default function AlertsPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <AlertsContent />
    </Suspense>
  );
}
