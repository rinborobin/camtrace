import React, { Suspense } from "react";
import { StatusBar } from "./StatusBar";
import { DemoPanel } from "./DemoPanel";

/**
 * Laptop (≥ 640 px): the app runs inside a phone frame with the presenter panel beside it.
 * The frame's transform makes it the containing block for position: fixed, so tab bars and
 * sheets pin to the phone screen, not the browser window.
 * Phone (< 640 px): no frame, no panel; the app fills the screen.
 */
export function DeviceStage({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh sm:flex sm:flex-wrap sm:content-center sm:items-center sm:justify-center-safe sm:gap-10 sm:bg-stage sm:px-6 sm:py-6">
      <div className="relative min-h-dvh w-full bg-paper sm:flex sm:h-[min(844px,calc(100dvh-3rem))] sm:min-h-0 sm:w-[390px] sm:shrink-0 sm:flex-col sm:overflow-hidden sm:rounded-frame sm:border-[10px] sm:border-ink sm:shadow-lift sm:[transform:translateZ(0)]">
        <StatusBar />
        <div
          id="phone-screen"
          className="no-scrollbar sm:min-h-0 sm:flex-1 sm:overflow-y-auto sm:overscroll-contain"
        >
          {children}
        </div>
      </div>
      <aside className="hidden w-72 shrink-0 sm:block" aria-label="Presenter controls">
        <Suspense fallback={null}>
          <DemoPanel />
        </Suspense>
      </aside>
    </div>
  );
}
