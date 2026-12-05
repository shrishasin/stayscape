"use client";

import { ReactNode } from "react";
import {
  LayoutDashboard,
  Building2,
  PlusCircle,
  CalendarCheck,
  CalendarDays,
  IndianRupee,
  MessageSquare,
  UserCog,
} from "lucide-react";
import { DashboardShell, SidebarNavItem } from "@/components/navigation/DashboardShell";
import { useRequireRole } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";

export function HostShell({ children }: { children: ReactNode }) {
  const { user, hasHydrated, authorized } = useRequireRole(["host", "admin"]);
  const bookings = useStayScapeStore((s) => s.bookings);
  const messages = useStayScapeStore((s) => s.messages);

  if (!hasHydrated || !authorized || !user) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] p-8">
        <div className="mx-auto max-w-6xl h-96 animate-pulse rounded-3xl bg-[#E8E6E1]" />
      </div>
    );
  }

  const pendingBookings = bookings.filter(
    (b) => b.hostId === user.id && b.status === "pending"
  ).length;
  const unreadMsgs = messages.filter(
    (m) => m.receiverId === user.id && !m.read
  ).length;

  const navItems: SidebarNavItem[] = [
    {
      label: "Overview",
      href: "/host/dashboard",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      label: "My Properties",
      href: "/host/properties",
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      label: "Add Property",
      href: "/host/add-property",
      icon: <PlusCircle className="h-4 w-4" />,
    },
    {
      label: "Bookings",
      href: "/host/bookings",
      icon: <CalendarCheck className="h-4 w-4" />,
      badge: pendingBookings,
    },
    {
      label: "Calendar",
      href: "/host/calendar",
      icon: <CalendarDays className="h-4 w-4" />,
    },
    {
      label: "Listing Stats",
      href: "/host/earnings",
      icon: <IndianRupee className="h-4 w-4" />,
    },
    {
      label: "Messages",
      href: "/host/messages",
      icon: <MessageSquare className="h-4 w-4" />,
      badge: unreadMsgs,
    },
    {
      label: "Host Profile",
      href: "/host/profile",
      icon: <UserCog className="h-4 w-4" />,
    },
  ];

  return (
    <DashboardShell portalTitle="Host Studio" navItems={navItems}>
      {children}
    </DashboardShell>
  );
}
