"use client";

import React, { useEffect, useState } from "react";
import { BatteryFull, Signal, Wifi } from "lucide-react";

function clock(): string {
  return new Date().toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" });
}

/** Phone status bar, shown only inside the laptop frame. */
export function StatusBar() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const first = window.setTimeout(() => setTime(clock()), 0);
    const id = window.setInterval(() => setTime(clock()), 15_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="tabular relative z-30 hidden h-11 shrink-0 items-center justify-between bg-paper px-7 text-secondary font-bold text-ink sm:flex"
    >
      <span className="w-12">{time}</span>
      <span className="h-6 w-24 rounded-full bg-ink" />
      <span className="flex w-12 items-center justify-end gap-1">
        <Signal className="h-3.5 w-3.5" />
        <Wifi className="h-3.5 w-3.5" />
        <BatteryFull className="h-4 w-4" />
      </span>
    </div>
  );
}
