"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Building2, Landmark, RotateCcw, Smartphone, UserRound, Zap } from "lucide-react";
import { loginSession, resetDemoData, simulateBankCheck } from "@/lib/api";
import { useLanguage } from "@/components/LanguageProvider";
import { Button } from "@/components/mobile/Button";
import {
  appForPath,
  DEMO_REFRESH_EVENT,
  loadCitizen,
  personIdFromPath,
  planSwitch,
  saveCitizen,
  type AppKind,
} from "@/lib/ui/demo-nav";
import { useSession } from "./use-session";

const APPS: { kind: AppKind; label: string; icon: typeof Smartphone }[] = [
  { kind: "citizen", label: "Citizen", icon: Smartphone },
  { kind: "bank", label: "Bank", icon: Building2 },
  { kind: "nbc", label: "NBC", icon: Landmark },
];

const WALLET_X = "org-wallet-x";
const FACE_SCORE = 0.42;

/** Presenter controls beside the phone frame. English only: judges never read it. */
export function DemoPanel() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang } = useLanguage();
  const { session } = useSession(pathname);
  const current = appForPath(pathname);
  const viewedPersonId = current === "citizen" ? personIdFromPath(pathname) : null;

  const [busy, setBusy] = useState<null | "switch" | "simulate" | "reset">(null);
  const [message, setMessage] = useState<string | null>(null);
  const [armReset, setArmReset] = useState(false);

  useEffect(() => {
    if (!armReset) return;
    const id = window.setTimeout(() => setArmReset(false), 3000);
    return () => window.clearTimeout(id);
  }, [armReset]);

  const rememberCitizen = () => {
    if (current !== "citizen") return;
    const signedIn = session?.role === "citizen" ? session.personId : loadCitizen()?.signedInPersonId;
    if (signedIn) saveCitizen({ signedInPersonId: signedIn, path: pathname });
  };

  const switchTo = async (target: AppKind) => {
    // Tapping the current app re-runs its login: recovers a screen left on another role's session.
    setBusy("switch");
    setMessage(null);
    if (target !== current) rememberCitizen();
    const saved = loadCitizen();
    const stay = target === current && target === "citizen" && saved;
    const plan = planSwitch(target, stay ? { ...saved, path: pathname } : saved);
    try {
      if (plan.login) await loginSession(plan.login);
      if (plan.href === pathname) {
        window.dispatchEvent(new Event(DEMO_REFRESH_EVENT));
      } else {
        router.push(plan.href);
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Couldn't switch app.");
    } finally {
      setBusy(null);
    }
  };

  const simulate = async () => {
    if (!viewedPersonId) return;
    setBusy("simulate");
    setMessage(null);
    try {
      const result = await simulateBankCheck({
        personId: viewedPersonId,
        requesterId: WALLET_X,
        faceScore: FACE_SCORE,
      });
      const n = result.newAlerts.length;
      setMessage(`Wallet X checked this ID. ${n} new alert${n === 1 ? "" : "s"}.`);
      window.dispatchEvent(new Event(DEMO_REFRESH_EVENT));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Simulation failed.");
    } finally {
      setBusy(null);
    }
  };

  const reset = async () => {
    if (!armReset) {
      setArmReset(true);
      return;
    }
    setArmReset(false);
    setBusy("reset");
    setMessage(null);
    try {
      await resetDemoData();
      setMessage("Demo data reset.");
      window.dispatchEvent(new Event(DEMO_REFRESH_EVENT));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Reset failed.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6 text-ink">
      <div>
        <p className="text-section font-bold">CamTrace demo</p>
        <p className="text-secondary text-muted">Presenter controls. Not part of the app.</p>
      </div>

      <div>
        <p className="mb-2 text-secondary font-semibold text-muted">App on the phone</p>
        <div role="group" aria-label="App on the phone" className="grid grid-cols-3 gap-1 rounded-2xl bg-card p-1">
          {APPS.map(({ kind, label, icon: Icon }) => (
            <button
              key={kind}
              type="button"
              aria-pressed={current === kind}
              disabled={busy !== null}
              onClick={() => void switchTo(kind)}
              className={`press flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-caption font-semibold disabled:cursor-wait ${
                current === kind ? "bg-royal text-white" : "text-ink hover:bg-paper"
              }`}
            >
              <Icon aria-hidden className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Button
          variant="secondary"
          block
          disabled={busy !== null}
          onClick={() => router.push("/")}
        >
          <UserRound aria-hidden className="h-5 w-5" />
          Switch person
        </Button>
        {viewedPersonId && (
          <Button variant="primary" block pending={busy === "simulate"} disabled={busy !== null} onClick={() => void simulate()}>
            <Zap aria-hidden className="h-5 w-5" />
            Simulate Wallet X check
          </Button>
        )}
        <Button
          variant={armReset ? "destructive" : "secondary"}
          block
          pending={busy === "reset"}
          disabled={busy !== null && busy !== "reset"}
          onClick={() => void reset()}
        >
          <RotateCcw aria-hidden className="h-5 w-5" />
          {armReset ? "Tap again to reset" : "Reset demo"}
        </Button>
      </div>

      <div>
        <p className="mb-2 text-secondary font-semibold text-muted">Language</p>
        <div role="group" aria-label="Language" className="grid grid-cols-2 gap-1 rounded-2xl bg-card p-1">
          {(["en", "km"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
              className={`press min-h-11 cursor-pointer rounded-xl text-secondary font-semibold ${
                l === "km" ? "font-khmer" : ""
              } ${lang === l ? "bg-royal text-white" : "text-ink hover:bg-paper"}`}
            >
              {l === "en" ? "English" : "ខ្មែរ"}
            </button>
          ))}
        </div>
      </div>

      <p role="status" aria-live="polite" className="min-h-10 text-secondary text-muted">
        {message}
      </p>
    </div>
  );
}
