import React from "react";

/** Hypotrochoid rosette: the fine interlaced line pattern printed on identity documents. */
function rosette(R: number, r: number, d: number, cx: number, cy: number, steps = 1400): string {
  const turns = r / gcd(R, r);
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 * turns;
    const x = cx + (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = cy + (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

const OUTER = rosette(120, 33, 70, 150, 150);
const INNER = rosette(80, 21, 44, 150, 150);

export function Guilloche({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 300 300" className={className} fill="none">
      <path d={OUTER} stroke="var(--color-gold)" strokeOpacity="0.55" strokeWidth="0.6" />
      <path d={INNER} stroke="#ffffff" strokeOpacity="0.28" strokeWidth="0.5" />
    </svg>
  );
}
