"use client";

import React, { Suspense, useCallback } from "react";
import { useParams } from "next/navigation";
import { Users } from "lucide-react";
import { fetchHousehold } from "@/lib/api";
import { getInitials } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppBar } from "@/components/mobile/AppBar";
import { ErrorView } from "@/components/mobile/ErrorView";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { ScreenSkeleton } from "@/components/mobile/Skeleton";
import { CitizenTabBar } from "@/components/shell/CitizenTabBar";
import { reloginSavedCitizen, retryAfterRelogin } from "@/lib/ui/relogin";
import { useLoad } from "@/lib/ui/use-load";

function FamilyContent() {
  const params = useParams<{ personId: string }>();
  const personId = decodeURIComponent(params?.personId ?? "");
  const { strings } = useLanguage();
  const loader = useCallback(
    () => retryAfterRelogin(() => fetchHousehold(personId), reloginSavedCitizen),
    [personId],
  );
  const { data, error, loading, reload } = useLoad(loader, [personId]);

  const relationship = (type: string) =>
    type === "GUARDIAN" ? strings.relGuardian : type === "PARENT" ? strings.relParent : strings.relOther;
  const status = (s: string) => (s === "ACTIVE" || s === "VERIFIED" ? strings.verified : s.toLowerCase());

  return (
    <>
      <main className="space-y-4 pb-28">
        <AppBar large title={strings.familyTitle} />
        {loading && <ScreenSkeleton label={strings.loading} />}
        {!loading && error && <ErrorView message={error} onRetry={reload} />}
        {!loading && data && (
          <>
            <p className="px-5 text-body text-muted">{strings.familyIntro}</p>
            {data.length === 0 ? (
              <ListGroup>
                <ListRow icon={Users} iconTone="muted" title={<span className="text-muted">{strings.familyEmpty}</span>} />
              </ListGroup>
            ) : (
              <ListGroup>
                {data.map((m) => (
                  <ListRow
                    key={m.personId}
                    leading={
                      <span
                        aria-hidden
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-royal-50 text-secondary font-bold text-royal"
                      >
                        {getInitials(m.name)}
                      </span>
                    }
                    title={m.name}
                    detail={`${relationship(m.type)} · ${status(m.authorityStatus)}`}
                    href={`/dashboard/${encodeURIComponent(m.personId)}`}
                  />
                ))}
              </ListGroup>
            )}
          </>
        )}
      </main>
      <CitizenTabBar />
    </>
  );
}

export default function FamilyPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <FamilyContent />
    </Suspense>
  );
}
