"use client";

import React, { Suspense, useCallback, useLayoutEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, Bell, Lock, ShieldCheck, ShieldOff, Users } from "lucide-react";
import { fetchAlerts, fetchFootprint } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppBar } from "@/components/mobile/AppBar";
import { ErrorView } from "@/components/mobile/ErrorView";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { ScreenSkeleton } from "@/components/mobile/Skeleton";
import { StatusChip } from "@/components/mobile/StatusChip";
import { CitizenTabBar } from "@/components/shell/CitizenTabBar";
import { useSession } from "@/components/shell/use-session";
import { viewingAs } from "@/lib/ui/guardian";
import { IdPass } from "@/components/citizen/IdPass";
import { FootprintSections } from "@/components/dashboard/FootprintSections";
import { AlertDetailModal } from "@/components/alerts/AlertDetailModal";
import { inferAlertMinistries } from "@/components/alerts/AlertDetailFlow";
import { reloginSavedCitizen, retryAfterRelogin } from "@/lib/ui/relogin";
import { firstName } from "@/lib/ui/names";
import { deriveSignal } from "@/lib/ui/signal";
import { useDemoRefresh } from "@/lib/ui/use-demo-refresh";
import { useLoad } from "@/lib/ui/use-load";

function HomeContent() {
  const params = useParams<{ personId: string }>();
  const personId = decodeURIComponent(params?.personId ?? "");
  const { lang, strings } = useLanguage();
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  // Next keeps this screen alive (hidden) after navigating away; close the alert sheet
  // when it hides so coming back shows the screen, not a stale sheet.
  useLayoutEffect(() => () => setSelectedAlertId(null), []);
  const { session } = useSession(personId);
  const { signedInPersonId, isGuardianView } = viewingAs(session, personId);

  const loader = useCallback(
    () =>
      retryAfterRelogin(
        () => Promise.all([fetchFootprint(personId), fetchAlerts(personId)]),
        reloginSavedCitizen,
      ),
    [personId],
  );
  const { data, error, loading, reload } = useLoad(loader, [personId]);
  useDemoRefresh(reload);

  if (loading) return <ScreenSkeleton label={strings.loading} />;
  if (error || !data) return <ErrorView message={error ?? strings.errorTitle} onRetry={reload} />;

  const [footprint, alerts] = data;
  const signal = deriveSignal(footprint, alerts);
  const openAlerts = alerts.filter((a) => a.response === null);
  const selectedAlert = alerts.find((a) => a.id === selectedAlertId) ?? null;
  const name = lang === "km" ? footprint.person.full_name_kh : firstName(footprint.person.full_name);
  const doc = footprint.documents[0];

  return (
    <>
      <main className="space-y-6 pb-28">
        {isGuardianView && signedInPersonId ? (
          <>
            <AppBar
              title={lang === "km" ? footprint.person.full_name_kh : footprint.person.full_name}
              back={`/family/${encodeURIComponent(signedInPersonId)}`}
              backLabel={strings.tabFamily}
            />
            <p className="mx-4 flex items-center gap-2 rounded-group bg-royal-50 px-4 py-3 text-secondary font-semibold text-royal">
              <Users aria-hidden className="h-5 w-5 shrink-0" />
              {strings.viewingAsGuardian} {lang === "km" ? footprint.person.full_name_kh : footprint.person.full_name}
            </p>
          </>
        ) : (
          <AppBar large title={`${strings.hello} ${name}`} />
        )}

        <IdPass
          nameEn={footprint.person.full_name}
          nameKh={footprint.person.full_name_kh}
          idNumber={doc?.document_number}
          status={signal}
        />

        {openAlerts.length > 0 ? (
          <ListGroup header={strings.activeAlertsHeading}>
            {openAlerts.map((a) => (
              <ListRow
                key={a.id}
                icon={AlertTriangle}
                iconTone={a.level === "high" ? "disputed" : "lost"}
                title={a.title}
                detail={
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <StatusChip level={a.level} />
                    <span className="tabular">
                      {formatDateTime(a.createdAt, lang)} · {inferAlertMinistries(a.rule).join(", ")}
                    </span>
                  </span>
                }
                onClick={() => setSelectedAlertId(a.id)}
              />
            ))}
            <ListRow icon={Bell} iconTone="muted" title={strings.seeAllAlerts} href={`/alerts/${encodeURIComponent(personId)}`} />
          </ListGroup>
        ) : signal === "CLEAR" && alerts.length === 0 ? (
          <ListGroup>
            <ListRow icon={ShieldCheck} iconTone="clear" title={strings.allClearTitle} detail={strings.allClearDesc} />
          </ListGroup>
        ) : alerts.length > 0 ? (
          <ListGroup>
            <ListRow icon={Bell} iconTone="muted" title={strings.seeAllAlerts} href={`/alerts/${encodeURIComponent(personId)}`} />
          </ListGroup>
        ) : null}

        {signal === "LOST" && (
          <ListGroup>
            <ListRow icon={ShieldOff} iconTone="lost" title={strings.lostModeTitle} detail={strings.lostModeDesc} />
          </ListGroup>
        )}

        <FootprintSections
          footprint={footprint}
          alerts={alerts}
          onSelectAlert={(a) => setSelectedAlertId(a.id)}
        />

        <p className="flex items-start gap-2 px-5 text-caption text-muted">
          <Lock aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {strings.liveNotice}
        </p>
      </main>

      <AlertDetailModal
        alert={selectedAlert}
        footprint={footprint}
        onClose={() => setSelectedAlertId(null)}
        onResponded={() => reload()}
      />

      <CitizenTabBar openAlertCount={isGuardianView ? 0 : openAlerts.length} />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
