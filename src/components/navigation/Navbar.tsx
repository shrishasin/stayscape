"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Menu,
  X,
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  Compass,
  HelpCircle,
  Briefcase,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { signOut } from "next-auth/react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { CATEGORY_LIST } from "@/data/amenities";
import { SafeImage } from "@/components/common/SafeImage";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, hasHydrated } = useCurrentUser();
  const wishlistIds = useStayScapeStore((s) => s.wishlistIds);
  const setFilters = useStayScapeStore((s) => s.setFilters);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setCategoriesOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLogout = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    toast.success("Signed out of StayScape");
    await signOut({ callbackUrl: "/" });
  };

  const dashboardHref =
    user?.role === "admin"
      ? "/admin/dashboard"
      : user?.role === "host"
        ? "/host/dashboard"
        : "/account";

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-200 ${
          scrolled
            ? "border-b border-[#E8E6E1] bg-white/95 shadow-xs backdrop-blur-md"
            : "border-b border-[#E8E6E1]/70 bg-[#FAF9F6]/90 backdrop-blur-sm"
        }`}
      >
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <BrandLogo />

            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#252525]">
              <Link
                href="/explore"
                className={`transition hover:text-[#174C3C] ${
                  pathname === "/explore" ? "text-[#174C3C] font-semibold" : ""
                }`}
              >
                Explore
              </Link>

              <div ref={catRef} className="relative">
                <button
                  type="button"
                  onClick={() => setCategoriesOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1 transition hover:text-[#174C3C]"
                >
                  Categories
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
                      categoriesOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {categoriesOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className="absolute left-0 mt-3 w-72 rounded-2xl border border-[#E8E6E1] bg-white p-2 shadow-xl"
                    >
                      <div className="grid grid-cols-1 gap-0.5">
                        {CATEGORY_LIST.map((cat) => (
                          <button
                            key={cat.name}
                            type="button"
                            onClick={() => {
                              setFilters({ category: cat.name });
                              setCategoriesOpen(false);
                              router.push("/explore");
                            }}
                            className="flex items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-[#FAF9F6]"
                          >
                            <div>
                              <p className="text-sm font-medium text-[#252525]">
                                {cat.name}
                              </p>
                              <p className="text-[11px] text-[#777777]">
                                {cat.tagline}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Link
                href={user?.role === "host" ? "/host/dashboard" : "/#become-host"}
                className="transition hover:text-[#174C3C]"
              >
                Become a Host
              </Link>

              <Link
                href="/help"
                className={`transition hover:text-[#174C3C] ${
                  pathname === "/help" ? "text-[#174C3C] font-semibold" : ""
                }`}
              >
                Help Centre
              </Link>
            </nav>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E6E1] bg-white text-[#252525] transition hover:border-[#174C3C]/30 hover:bg-[#FAF9F6]"
            >
              <Heart className="h-4.5 w-4.5" />
              {hasHydrated && wishlistIds.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#174C3C] px-1 text-[10px] font-bold text-white">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            {hasHydrated && user && <NotificationBell />}

            {!hasHydrated ? (
              <div className="h-10 w-28 animate-pulse rounded-full bg-[#E8E6E1]/70" />
            ) : user ? (
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((p) => !p)}
                  className="flex items-center gap-2 rounded-full border border-[#E8E6E1] bg-white py-1 pl-1.5 pr-3 transition hover:shadow-sm"
                >
                  <SafeImage
                    src={user.avatar}
                    alt={user.name}
                    className="h-7.5 w-7.5 rounded-full object-cover"
                  />
                  <span className="hidden sm:inline text-sm font-medium text-[#252525] max-w-28 truncate">
                    {user.name.split(" ")[0]}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#777777]" />
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white shadow-xl z-50"
                    >
                      <div className="border-b border-[#E8E6E1] bg-[#FAF9F6] px-4 py-3">
                        <p className="truncate text-sm font-semibold text-[#252525]">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-[#777777]">
                          {user.email}
                        </p>
                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#174C3C]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#174C3C]">
                          {user.role} mode
                        </span>
                      </div>

                      <div className="p-1.5 text-sm">
                        <Link
                          href={dashboardHref}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#252525] transition hover:bg-[#FAF9F6]"
                        >
                          <LayoutDashboard className="h-4 w-4 text-[#174C3C]" />
                          {user.role === "admin"
                            ? "Admin Dashboard"
                            : user.role === "host"
                              ? "Host Dashboard"
                              : "My Account & Trips"}
                        </Link>
                        {user.role !== "guest" && (
                          <Link
                            href="/account"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#252525] transition hover:bg-[#FAF9F6]"
                          >
                            <UserIcon className="h-4 w-4 text-[#777777]" />
                            Guest Account View
                          </Link>
                        )}
                        <Link
                          href="/wishlist"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#252525] transition hover:bg-[#FAF9F6]"
                        >
                          <Heart className="h-4 w-4 text-[#E99B5B]" />
                          Saved Wishlist ({wishlistIds.length})
                        </Link>
                        <Link
                          href="/help"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#252525] transition hover:bg-[#FAF9F6]"
                        >
                          <HelpCircle className="h-4 w-4 text-[#777777]" />
                          Help Centre
                        </Link>
                      </div>

                      <div className="border-t border-[#E8E6E1] p-1.5">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Log out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="rounded-full border border-[#E8E6E1] bg-white px-4 py-2 text-sm font-medium text-[#252525] transition hover:bg-[#FAF9F6]"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full bg-[#174C3C] px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-[#113a2e]"
                >
                  Sign up
                </Link>
              </div>
            )}

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              aria-label="Toggle mobile menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E6E1] bg-white text-[#252525] lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-[#E8E6E1] bg-white lg:hidden"
            >
              <div className="space-y-1 px-4 py-4">
                <Link
                  href="/explore"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#252525] hover:bg-[#FAF9F6]"
                >
                  <Compass className="h-4 w-4 text-[#174C3C]" />
                  Explore Stays
                </Link>
                <Link
                  href="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#252525] hover:bg-[#FAF9F6]"
                >
                  <Heart className="h-4 w-4 text-[#E99B5B]" />
                  Wishlist ({wishlistIds.length})
                </Link>
                <Link
                  href={user?.role === "host" ? "/host/dashboard" : "/#become-host"}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#252525] hover:bg-[#FAF9F6]"
                >
                  <Briefcase className="h-4 w-4 text-[#174C3C]" />
                  Become a Host
                </Link>
                <Link
                  href="/help"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#252525] hover:bg-[#FAF9F6]"
                >
                  <HelpCircle className="h-4 w-4 text-[#777777]" />
                  Help Centre
                </Link>

                <div className="border-t border-[#E8E6E1] pt-3 mt-2">
                  {user ? (
                    <div className="space-y-2">
                      <Link
                        href={dashboardHref}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-xl bg-[#174C3C]/10 px-3 py-2.5 text-sm font-semibold text-[#174C3C]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Open {user.role} Dashboard
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Log out
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/login"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl border border-[#E8E6E1] py-2.5 text-center text-sm font-medium text-[#252525]"
                      >
                        Log in
                      </Link>
                      <Link
                        href="/signup"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl bg-[#174C3C] py-2.5 text-center text-sm font-medium text-white"
                      >
                        Sign up
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Sticky Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-[#E8E6E1] bg-white/95 py-2 backdrop-blur-md md:hidden">
        <Link
          href="/explore"
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            pathname === "/explore" ? "text-[#174C3C]" : "text-[#777777]"
          }`}
        >
          <Compass className="h-5 w-5" />
          Explore
        </Link>
        <Link
          href="/wishlist"
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            pathname === "/wishlist" ? "text-[#174C3C]" : "text-[#777777]"
          }`}
        >
          <Heart className="h-5 w-5" />
          Wishlist
        </Link>
        <Link
          href={user ? dashboardHref : "/login"}
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            pathname === "/account" ? "text-[#174C3C]" : "text-[#777777]"
          }`}
        >
          <UserIcon className="h-5 w-5" />
          {user ? "Account" : "Log in"}
        </Link>
        <Link
          href="/help"
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            pathname === "/help" ? "text-[#174C3C]" : "text-[#777777]"
          }`}
        >
          <HelpCircle className="h-5 w-5" />
          Help
        </Link>
      </nav>
    </>
  );
}
