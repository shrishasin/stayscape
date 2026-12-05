"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { UserRole } from "@/types";

export function useCurrentUser() {
  const { data: session, status } = useSession();
  const users = useStayScapeStore((s) => s.users);
  const hasHydrated = useStayScapeStore((s) => s.hasHydrated);

  const sessionUser = session?.user;
  const matchedDbUser = sessionUser?.id
    ? users.find((u) => u.id === sessionUser.id)
    : undefined;

  const user =
    matchedDbUser ??
    (sessionUser
      ? {
          id: sessionUser.id,
          name: sessionUser.name || "StayScape Member",
          email: sessionUser.email || "",
          password: "",
          phone: "",
          avatar:
            sessionUser.image ||
            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80",
          role: (sessionUser.role?.toLowerCase() || "guest") as UserRole,
          status: "active" as const,
          address: "",
          about: "",
          joinedAt: "",
          rewardPoints: 0,
          referralCode: "",
          referrals: [],
        }
      : null);

  const ready = status !== "loading" && hasHydrated;
  return { user, hasHydrated: ready, sessionStatus: status };
}

export function useRequireRole(allowedRoles: UserRole[]) {
  const router = useRouter();
  const { user, hasHydrated, sessionStatus } = useCurrentUser();

  useEffect(() => {
    if (sessionStatus === "loading" || !hasHydrated) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      if (user.role === "host") router.replace("/host/dashboard");
      else if (user.role === "admin") router.replace("/admin/dashboard");
      else router.replace("/account");
    }
  }, [sessionStatus, hasHydrated, user, allowedRoles, router]);

  const authorized =
    hasHydrated && user !== null && allowedRoles.includes(user.role);

  return { user, hasHydrated, authorized };
}
