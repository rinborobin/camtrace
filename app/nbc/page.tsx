"use client";

import React from "react";
import { AlertTriangle, Building2, Landmark } from "lucide-react";
import { fetchNbcSummary, loginSession } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";
import { AppBar } from "@/components/mobile/AppBar";
import { ErrorView } from "@/components/mobile/ErrorView";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { ScreenSkeleton } from "@/components/mobile/Skeleton";
import { retryAfterRelogin } from "@/lib/ui/relogin";
import { useDemoRefresh } from "@/lib/ui/use-demo-refresh";
import { useLoad } from "@/lib/ui/use-load";

const asNbc = async () => {
  await loginSession({ role: "nbc" });
  return true;
};
const load = () => retryAfterRelogin(fetchNbcSummary, asNbc);

function Stat({ value, label, tone = "ink" }: { value: number; label: string; tone?: "ink" | "disputed" }) {
  return (
    <div className="rounded-group border border-line bg-card p-4">
      <p className={`tabular text-large font-bold ${tone === "disputed" ? "text-disputed" : "text-ink"}`}>{value}</p>
      <p className="text-secondary text-muted">{label}</p>
    </div>
  );
}

export default function NbcPage() {
  const { strings } = useLanguage();
  const { data, error, loading, reload } = useLoad(load, []);
  useDemoRefresh(reload);

  const rows = [...(data ?? [])].sort((a, b) => b.disputeRate - a.disputeRate || b.checks - a.checks);
  const totalChecks = rows.reduce((n, r) => n + r.checks, 0);
  const totalDisputes = rows.reduce((n, r) => n + r.disputes, 0);
  const flagged = rows.filter((r) => r.disputes > 0).length;

  return (
    <main className="space-y-6 pb-12">
      <div className="flex items-center gap-2 px-4 pt-4 text-secondary font-bold text-royal">
        <Landmark aria-hidden className="h-5 w-5" />
        {strings.nbcAppName}
      </div>
      <AppBar large title={strings.nbcPageTitle} />
      <p className="-mt-4 px-5 text-body text-muted">{strings.nbcPageSub}</p>

      {loading && <ScreenSkeleton label={strings.loading} />}
      {!loading && error && <ErrorView message={error} onRetry={reload} />}
      {!loading && data && (
        <>
          <div className="grid grid-cols-3 gap-2 px-4">
            <Stat value={totalChecks} label={strings.nbcTotalChecks} />
            <Stat value={totalDisputes} label={strings.nbcTotalDisputes} tone={totalDisputes > 0 ? "disputed" : "ink"} />
            <Stat value={flagged} label={strings.nbcFlaggedOrgs} tone={flagged > 0 ? "disputed" : "ink"} />
          </div>

          <ListGroup header={strings.byInstitution}>
            {rows.length === 0 ? (
              <ListRow icon={Building2} iconTone="muted" title={<span className="text-muted">{strings.nbcEmpty}</span>} />
            ) : (
              rows.map((r) => (
                <ListRow
                  key={r.institution}
                  icon={r.disputes > 0 ? AlertTriangle : Building2}
                  iconTone={r.disputes > 0 ? "disputed" : "muted"}
                  title={r.institution}
                  detail={
                    <span className="tabular">
                      {strings.nbcTotalChecks}: {r.checks} · {strings.nbcTotalDisputes}: {r.disputes}
                    </span>
                  }
                  trailing={
                    <span
                      className={`tabular text-row font-bold ${r.disputes > 0 ? "text-disputed" : "text-muted"}`}
                      aria-label={`${strings.nbcDisputeRate} ${Math.round(r.disputeRate * 100)}%`}
                    >
                      {Math.round(r.disputeRate * 100)}%
                    </span>
                  }
                />
              ))
            )}
          </ListGroup>
        </>
      )}
    </main>
  );
}
