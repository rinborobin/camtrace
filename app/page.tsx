"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Circle,
  Fingerprint,
  Landmark,
  RotateCcw,
} from "lucide-react";
import { fetchDemoPeople, loginSession, resetDemoData } from "@/lib/api";
import { getInitials } from "@/lib/format";
import { useLanguage } from "@/components/LanguageProvider";
import { Button } from "@/components/mobile/Button";
import { ErrorView } from "@/components/mobile/ErrorView";
import { ListGroup, ListRow } from "@/components/mobile/ListGroup";
import { SkeletonBlock } from "@/components/mobile/Skeleton";
import { saveCitizen } from "@/lib/ui/demo-nav";
import { useLoad } from "@/lib/ui/use-load";

export default function SignInPage() {
  const router = useRouter();
  const { lang, setLang, strings } = useLanguage();
  const { data: people, error, loading, reload } = useLoad(fetchDemoPeople, []);
  const [picked, setPicked] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);

  const selectedId = picked ?? people?.[0]?.personId ?? null;

  // Next keeps this screen alive (hidden) after navigating away. Clear the pending
  // sign-in when it hides, so "Switch person" never lands on a stuck "Verifying" button.
  useEffect(
    () => () => {
      setSigningIn(false);
    },
    [],
  );

  const signIn = async () => {
    if (!selectedId) return;
    setSigningIn(true);
    setSignInError(null);
    try {
      await loginSession({ role: "citizen", personId: selectedId });
      const path = `/dashboard/${encodeURIComponent(selectedId)}`;
      saveCitizen({ signedInPersonId: selectedId, path });
      router.push(path);
    } catch {
      setSignInError(strings.signInFailed);
      setSigningIn(false);
    }
  };

  const openApp = async (role: "bank" | "nbc") => {
    try {
      await loginSession({ role });
    } catch {
      // The app screen shows its own error if the login didn't stick.
    }
    router.push(role === "bank" ? "/bank" : "/nbc");
  };

  return (
    <main className="flex min-h-full flex-col pb-32">
      <div className="px-5 pb-6 pt-8">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-royal text-white shadow-lift">
          <Fingerprint aria-hidden className="h-8 w-8" strokeWidth={1.6} />
        </div>
        <p className="mt-5 text-secondary font-bold text-royal">
          {strings.appName}
        </p>
        <h1 className="mt-1 text-large font-bold tracking-tight text-ink [text-wrap:balance]">
          {strings.tagline}
        </h1>
        <p className="mt-2 max-w-[34ch] text-body text-muted">
          {strings.signInIntro}
        </p>
      </div>

      {loading && (
        <div
          className="space-y-2 px-4"
          role="status"
          aria-label={strings.loading}
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-20" />
          ))}
        </div>
      )}

      {!loading && error && <ErrorView message={error} onRetry={reload} />}

      {!loading && people && (
        <div role="radiogroup" aria-label={strings.pickPerson}>
          <ListGroup header={strings.pickPerson}>
            {people.map((p) => {
              const checked = p.personId === selectedId;
              const primary = lang === "km" ? p.nameKh : p.name;
              const secondary = lang === "km" ? p.name : p.nameKh;
              return (
                <div
                  key={p.personId}
                  role="radio"
                  aria-checked={checked}
                  tabIndex={0}
                  onClick={() => setPicked(p.personId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setPicked(p.personId);
                    }
                  }}
                  className={`press flex cursor-pointer items-start gap-3 px-4 py-3.5 ${
                    checked ? "bg-royal-50" : "hover:bg-paper"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-secondary font-bold ${
                      checked ? "bg-royal text-white" : "bg-paper text-ink"
                    }`}
                  >
                    {getInitials(p.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-row font-semibold text-ink [overflow-wrap:anywhere]">
                      {primary}
                      <span className="ml-2 text-secondary font-normal text-muted">
                        {secondary}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-secondary text-muted">
                      {p.story}
                    </span>
                  </span>
                  {checked ? (
                    <CheckCircle2
                      aria-hidden
                      className="mt-2.5 h-6 w-6 shrink-0 text-royal"
                    />
                  ) : (
                    <Circle
                      aria-hidden
                      className="mt-2.5 h-6 w-6 shrink-0 text-line"
                    />
                  )}
                </div>
              );
            })}
          </ListGroup>
        </div>
      )}

      {/* Phones only: on the laptop the presenter panel does this. */}
      <div className="mt-8 sm:hidden">
        <ListGroup header={strings.otherApps}>
          <ListRow
            icon={Building2}
            title={strings.bankApp}
            onClick={() => void openApp("bank")}
          />
          <ListRow
            icon={Landmark}
            title={strings.nbcApp}
            onClick={() => void openApp("nbc")}
          />
          <ListRow
            icon={RotateCcw}
            iconTone="muted"
            title={strings.resetDemo}
            onClick={() => void resetDemoData().then(reload, () => undefined)}
          />
          <ListRow
            title={strings.language}
            trailing={
              <span className="flex gap-1">
                {(["en", "km"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={lang === l}
                    onClick={() => setLang(l)}
                    className={`min-h-11 min-w-11 cursor-pointer rounded-full px-3 text-secondary font-semibold ${
                      lang === l ? "bg-royal text-white" : "bg-paper text-ink"
                    }`}
                  >
                    {l === "en" ? "EN" : "ខ្មែរ"}
                  </button>
                ))}
              </span>
            }
          />
        </ListGroup>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
        {signInError && (
          <p role="alert" className="mb-2 text-secondary text-disputed">
            {signInError}
          </p>
        )}
        <Button
          block
          pending={signingIn}
          disabled={!selectedId || loading}
          onClick={() => void signIn()}
        >
          {!signingIn && <Fingerprint aria-hidden className="h-5 w-5" />}
          {signingIn ? strings.verifying : strings.loginButton}
        </Button>
      </div>
    </main>
  );
}
