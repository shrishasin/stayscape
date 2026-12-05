"use client";

import { ReactNode } from "react";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Building2,
  CalendarCheck,
  CreditCard,
  MessageSquareWarning,
  BarChart3,
  Settings,
} from "lucide-react";
import {
  DashboardShell,
  SidebarNavItem,
} from "@/components/navigation/DashboardShell";
import { useRequireRole } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";

export function AdminShell({ children }: { children: ReactNode }) {
  const { user, hasHydrated, authorized } = useRequireRole(["admin"]);
  const users = useStayScapeStore((s) => s.users);
  const properties = useStayScapeStore((s) => s.properties);
  const reviews = useStayScapeStore((s) => s.reviews);

  if (!hasHydrated || !authorized || !user) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] p-8">
        <div className="mx-auto max-w-6xl h-96 animate-pulse rounded-3xl bg-[#E8E6E1]" />
      </div>
    );
  }

  const pendingHosts = users.filter(
    (u) => u.role === "host" && u.hostVerificationStatus === "pending"
  ).length;
  const pendingProps = properties.filter((p) => p.status === "pending").length;
  const reportedReviews = reviews.filter((r) => r.reported).length;

  const navItems: SidebarNavItem[] = [
    {
      label: "Overview",
      href: "/admin/dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      label: "Users",
      href: "/admin/users",
      icon: <Users className="h-4 w-4" />,
    },
    {
      label: "Hosts",
      href: "/admin/hosts",
      icon: <UserCheck className="h-4 w-4" />,
      badge: pendingHosts,
    },
    {
      label: "Properties",
      href: "/admin/properties",
      icon: <Building2 className="h-4 w-4" />,
      badge: pendingProps,
    },
    {
      label: "Bookings",
      href: "/admin/bookings",
      icon: <CalendarCheck className="h-4 w-4" />,
    },
    {
      label: "Stay Value Ledger",
      href: "/admin/payments",
      icon: <CreditCard className="h-4 w-4" />,
    },
    {
      label: "Reviews",
      href: "/admin/reviews",
      icon: <MessageSquareWarning className="h-4 w-4" />,
      badge: reportedReviews,
    },
    {
      label: "Reports & Analytics",
      href: "/admin/reports",
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      label: "Settings",
      href: "/admin/settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <DashboardShell portalTitle="Admin Console" navItems={navItems}>
      {children}
    </DashboardShell>
  );
}
