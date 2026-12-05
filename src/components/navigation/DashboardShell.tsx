"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X, LogOut, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { signOut } from "next-auth/react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { SafeImage } from "@/components/common/SafeImage";
import { useCurrentUser } from "@/hooks/useAuth";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: ReactNode;
  badge?: string | number;
}

interface DashboardShellProps {
  portalTitle: string;
  navItems: SidebarNavItem[];
  children: ReactNode;
}

export function DashboardShell({
  portalTitle,
  navItems,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    toast.success("Logged out successfully");
    await signOut({ callbackUrl: "/login" });
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-[#E8E6E1]">
      <div>
        <div className="flex h-18 items-center justify-between border-b border-[#E8E6E1] px-5">
          <BrandLogo href="/" subtitle={portalTitle} />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-[#777777] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#174C3C] text-white shadow-xs"
                    : "text-[#252525]/80 hover:bg-[#FAF9F6] hover:text-[#174C3C]"
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#E99B5B]/20 text-[#252525]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E8E6E1] p-3 space-y-2">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl border border-[#E8E6E1] px-3.5 py-2 text-xs font-medium text-[#252525] transition hover:bg-[#FAF9F6]"
        >
          <span>Public Marketplace</span>
          <ExternalLink className="h-3.5 w-3.5 text-[#777777]" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF9F6]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-68 lg:shrink-0">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/40"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.2 }}
              className="relative z-10 h-full w-72"
            >
              {SidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-18 items-center justify-between border-b border-[#E8E6E1] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-xl border border-[#E8E6E1] p-2 text-[#252525] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-[#174C3C] uppercase tracking-wider">
              {portalTitle}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />
            {user && (
              <div className="flex items-center gap-2.5 rounded-full border border-[#E8E6E1] bg-[#FAF9F6] py-1 pl-1.5 pr-3">
                <SafeImage
                  src={user.avatar}
                  alt={user.name}
                  className="h-7 w-7 rounded-full object-cover"
                />
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-[#252525]">
                    {user.name}
                  </p>
                  <p className="text-[10px] capitalize text-[#777777]">
                    {user.role}
                  </p>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
