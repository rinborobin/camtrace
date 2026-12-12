"use client";

import { fetchSession } from "@/lib/api";
import type { Session } from "@/lib/types";
import { useLoad } from "@/lib/ui/use-load";

/** Current session; refetched whenever refreshKey changes (pass the pathname). */
export function useSession(refreshKey = ""): { session: Session | null; loading: boolean } {
  const { data, loading } = useLoad(() => fetchSession().catch(() => null), [refreshKey]);
  return { session: data ?? null, loading };
}
