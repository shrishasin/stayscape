"use client";

import { ReactNode, useEffect } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { useStayScapeStore } from "@/store/useStayScapeStore";

function BackendSync() {
  const { data: session, status } = useSession();
  const hydrateFromBackend = useStayScapeStore((s) => s.hydrateFromBackend);

  useEffect(() => {
    if (status === "loading") return;
    void hydrateFromBackend(session?.user?.id ?? null);
  }, [status, session?.user?.id, hydrateFromBackend]);

  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <BackendSync />
      {children}
    </SessionProvider>
  );
}
