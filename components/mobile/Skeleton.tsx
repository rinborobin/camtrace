import React from "react";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`rounded-group bg-line/70 motion-safe:animate-pulse ${className}`} />;
}

export function ScreenSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-4 px-4 pt-4">
      <SkeletonBlock className="h-9 w-2/3" />
      <SkeletonBlock className="h-48" />
      <SkeletonBlock className="h-28" />
      <SkeletonBlock className="h-28" />
    </div>
  );
}
