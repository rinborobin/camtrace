"use client";

import React, { useState } from "react";
import { Building2, Lock, Search, Zap } from "lucide-react";
import type { Signal, SimulateCheckResult } from "@/lib/types";
import {
  fetchBankSignal,
  fetchDemoPeople,
  loginSession,
  simulateBankCheck,
  SIMULATOR_INSTITUTIONS,
} from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { AppBar } from "@/components/mobile/AppBar";
import { Button } from "@/components/mobile/Button";
import { ListGroup } from "@/components/mobile/ListGroup";
import { StatusChip } from "@/components/mobile/StatusChip";
import { quickPicks } from "@/lib/ui/bank-picks";
import { retryAfterRelogin } from "@/lib/ui/relogin";
import { useLoad } from "@/lib/ui/use-load";

const asBank = async () => {
  await loginSession({ role: "bank" });
  return true;
};

const PANEL = {
  CLEAR: "border-clear/30 bg-clear-50",
  LOST: "border-lost/30 bg-lost-50",
  DISPUTED: "border-disputed/30 bg-disputed-50",
} as const;

const fieldCls =
  "w-full min-h-12 rounded-2xl border border-line bg-card px-4 text-body text-ink placeholder:text-muted/70";

export default function BankPage() {
  const { lang, strings } = useLanguage();
  const { data: people } = useLoad(fetchDemoPeople, []);
  const picks = quickPicks(people ?? []);

  const [idInput, setIdInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ id: string; signal: Signal } | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  const [simPerson, setSimPerson] = useState<string | null>(null);
  const [simOrg, setSimOrg] = useState<string>(SIMULATOR_INSTITUTIONS[0].id);
  const [simFace, setSimFace] = useState(42);
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<SimulateCheckResult | null>(null);
  const [simError, setSimError] = useState<string | null>(null);
  const simPersonId = simPerson ?? people?.[0]?.personId ?? "";

  const check = async (raw: string) => {
    const id = raw.trim();
    if (!id) return;
    setIdInput(id);
    setChecking(true);
    setCheckError(null);
    try {
      const signal = await retryAfterRelogin(() => fetchBankSignal(id), asBank);
      setResult({ id, signal });
    } catch (err) {
      setResult(null);
      setCheckError(err instanceof Error ? err.message : "Couldn't check this ID.");
    } finally {
      setChecking(false);
    }
  };

  const simulate = async () => {
    if (!simPersonId) return;
    setSimulating(true);
    setSimError(null);
    setSimResult(null);
    try {
      const res = await retryAfterRelogin(
        () =>
          simulateBankCheck({
            personId: simPersonId,
            requesterId: simOrg,
            faceScore: Number((simFace / 100).toFixed(2)),
          }),
        asBank,
      );
      setSimResult(res);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : "Simulation failed.");
    } finally {
      setSimulating(false);
    }
  };

  const status = result?.signal.status;
  const verdict =
    status === "DISPUTED"
      ? strings.bankResultDisputed
      : status === "LOST"
        ? strings.bankResultLost
        : strings.bankResultClear;

  return (
    <main className="space-y-6 pb-12">
      <div className="flex items-center gap-2 px-4 pt-4 text-secondary font-bold text-royal">
        <Building2 aria-hidden className="h-5 w-5" />
        {strings.bankAppName}
      </div>
      <AppBar large title={strings.bankPageTitle} />

      <form
        className="mx-4 space-y-3 rounded-group border border-line bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void check(idInput);
        }}
      >
        <label htmlFor="bank-id" className="block text-secondary font-semibold text-ink">
          {strings.bankIdLabel}
        </label>
        <input
          id="bank-id"
          value={idInput}
          onChange={(e) => setIdInput(e.target.value)}
          placeholder={strings.bankIdPlaceholder}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className={`${fieldCls} tabular tracking-wide`}
        />
        {picks.length > 0 && (
          <div>
            <p className="mb-1.5 text-caption font-semibold text-muted">{strings.bankQuickPick}</p>
            <div className="flex flex-wrap gap-2">
              {picks.map((p) => (
                <button
                  key={p.idNumber}
                  type="button"
                  onClick={() => void check(p.idNumber)}
                  disabled={checking}
                  className="press min-h-11 cursor-pointer rounded-full border border-line bg-paper px-3.5 text-secondary font-semibold text-ink hover:border-royal disabled:opacity-50"
                >
                  {p.label} <span className="tabular text-muted">{p.idNumber}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <Button type="submit" block pending={checking} disabled={!idInput.trim()}>
          {!checking && <Search aria-hidden className="h-5 w-5" />}
          {checking ? strings.bankChecking : strings.bankCheckBtn}
        </Button>
      </form>

      {checkError && (
        <p role="alert" className="mx-4 rounded-group border border-disputed/30 bg-disputed-50 p-4 text-secondary text-disputed">
          {checkError}
        </p>
      )}

      {result && status && (
        <section aria-live="polite" className={`mx-4 space-y-3 rounded-group border p-5 ${PANEL[status]}`}>
          <StatusChip status={status} size="lg" />
          <p className="text-row font-semibold text-ink">{verdict}</p>
          <dl className="grid grid-cols-2 gap-3 text-secondary">
            <div>
              <dt className="text-muted">{strings.idChecked}</dt>
              <dd className="tabular font-semibold text-ink [overflow-wrap:anywhere]">{result.id}</dd>
            </div>
            {result.signal.since && (
              <div>
                <dt className="text-muted">{strings.since}</dt>
                <dd className="tabular font-semibold text-ink">{formatDate(result.signal.since, lang)}</dd>
              </div>
            )}
          </dl>
        </section>
      )}

      <p className="flex items-start gap-2 px-5 text-caption text-muted">
        <Lock aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        {strings.bankPrivacyNote}
      </p>

      <ListGroup header={strings.simTitle} footer={strings.simSub}>
        <div className="space-y-4 p-4">
          <div>
            <label htmlFor="sim-person" className="mb-1.5 block text-secondary font-semibold text-ink">
              {strings.simPersonLabel}
            </label>
            <select
              id="sim-person"
              value={simPersonId}
              onChange={(e) => setSimPerson(e.target.value)}
              className={fieldCls}
            >
              {(people ?? []).map((p) => (
                <option key={p.personId} value={p.personId}>
                  {lang === "km" ? p.nameKh : p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sim-org" className="mb-1.5 block text-secondary font-semibold text-ink">
              {strings.simOrgLabel}
            </label>
            <select id="sim-org" value={simOrg} onChange={(e) => setSimOrg(e.target.value)} className={fieldCls}>
              {SIMULATOR_INSTITUTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sim-face" className="mb-1.5 flex justify-between text-secondary font-semibold text-ink">
              <span>{strings.simFaceLabel}</span>
              <span className={`tabular ${simFace < 60 ? "text-disputed" : "text-clear"}`}>
                {simFace}% · {simFace < 60 ? strings.faceLow : strings.facePass}
              </span>
            </label>
            <input
              id="sim-face"
              type="range"
              min={0}
              max={100}
              value={simFace}
              onChange={(e) => setSimFace(Number(e.target.value))}
              className="h-11 w-full cursor-pointer accent-royal"
            />
          </div>
          <Button variant="secondary" block pending={simulating} disabled={!simPersonId} onClick={() => void simulate()}>
            {!simulating && <Zap aria-hidden className="h-5 w-5" />}
            {simulating ? strings.simRunning : strings.simBtn}
          </Button>
          {simError && (
            <p role="alert" className="text-secondary text-disputed">
              {simError}
            </p>
          )}
          {simResult && (
            <p role="status" className="text-secondary font-semibold text-ink">
              <span className="tabular">{simResult.newAlerts.length}</span> {strings.simNewAlerts}
            </p>
          )}
        </div>
      </ListGroup>
    </main>
  );
}
