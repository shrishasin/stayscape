"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  LayoutDashboard,
  Briefcase,
  CalendarClock,
  History,
  Heart,
  MessageSquare,
  Bell,
  User as UserIcon,
  HelpCircle,
  LogOut,
  Search,
  Download,
  Copy,
  Gift,
  Trash2,
  CheckCheck,
  MapPin,
  Menu,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { PropertyCard } from "@/components/property/PropertyCard";
import { MessagingInbox } from "@/components/messaging/MessagingInbox";
import { StatusBadge, EmptyState } from "@/components/common/StatusBadge";
import { ConfirmDialog, Modal } from "@/components/common/Modal";
import { SafeImage } from "@/components/common/SafeImage";
import { useRequireRole } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { Booking } from "@/types";
import { downloadTextFile } from "@/utils/booking";
import { formatCurrency, formatDateShort, formatTimeAgo } from "@/utils/format";

type AccountTab =
  | "overview"
  | "trips"
  | "upcoming"
  | "past"
  | "wishlist"
  | "rewards"
  | "messages"
  | "notifications"
  | "profile";

const profileSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(6, "Phone number is required"),
  address: z.string().min(2, "Address is required"),
  about: z.string().max(500),
  avatar: z.string().url("Provide a valid image URL"),
});

type ProfileForm = z.infer<typeof profileSchema>;

function AccountContent() {
  const urlParams = useSearchParams();
  const { user, hasHydrated, authorized } = useRequireRole([
    "guest",
    "host",
    "admin",
  ]);

  const properties = useStayScapeStore((s) => s.properties);
  const bookings = useStayScapeStore((s) => s.bookings);
  const wishlistIds = useStayScapeStore((s) => s.wishlistIds);
  const notifications = useStayScapeStore((s) => s.notifications);
  const cancelBooking = useStayScapeStore((s) => s.cancelBooking);
  const updateProfile = useStayScapeStore((s) => s.updateProfile);
  const markAllRead = useStayScapeStore((s) => s.markAllNotificationsRead);
  const markRead = useStayScapeStore((s) => s.markNotificationRead);
  const deleteNotif = useStayScapeStore((s) => s.deleteNotification);
  const sendMessage = useStayScapeStore((s) => s.sendMessage);

  const urlTab = urlParams.get("tab") as AccountTab | null;
  const [manualTab, setManualTab] = useState<AccountTab | null>(null);
  const tab: AccountTab = manualTab ?? urlTab ?? "overview";
  const setTab = (next: AccountTab) => setManualTab(next);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [tripSearch, setTripSearch] = useState("");
  const [tripStatusFilter, setTripStatusFilter] = useState<string>("all");
  const [tripSort, setTripSort] = useState<"newest" | "amount">("newest");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        about: user.about,
        avatar: user.avatar,
      });
    }
  }, [user, reset]);

  const userBookings = useMemo(() => {
    if (!user) return [];
    return bookings.filter((b) => b.guestId === user.id);
  }, [bookings, user]);

  const upcomingBookings = useMemo(
    () =>
      userBookings.filter(
        (b) => b.status === "confirmed" || b.status === "pending"
      ),
    [userBookings]
  );

  const pastBookings = useMemo(
    () =>
      userBookings.filter(
        (b) => b.status === "completed" || b.status === "cancelled"
      ),
    [userBookings]
  );

  const savedProperties = useMemo(
    () => properties.filter((p) => wishlistIds.includes(p.id)),
    [properties, wishlistIds]
  );

  const userNotifications = useMemo(
    () => (user ? notifications.filter((n) => n.userId === user.id) : []),
    [notifications, user]
  );

  const filteredTrips = useMemo(() => {
    let base = userBookings;
    if (tab === "upcoming") base = upcomingBookings;
    else if (tab === "past") base = pastBookings;
    else if (tripStatusFilter !== "all") {
      base = base.filter((b) => b.status === tripStatusFilter);
    }

    if (tripSearch.trim()) {
      const q = tripSearch.trim().toLowerCase();
      base = base.filter((b) => {
        const prop = properties.find((p) => p.id === b.propertyId);
        return (
          b.id.toLowerCase().includes(q) ||
          (prop?.title || "").toLowerCase().includes(q) ||
          (prop?.location.city || "").toLowerCase().includes(q)
        );
      });
    }

    return [...base].sort((a, b) => {
      if (tripSort === "amount") {
        return b.priceBreakdown.total - a.priceBreakdown.total;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    userBookings,
    upcomingBookings,
    pastBookings,
    tab,
    tripStatusFilter,
    tripSearch,
    tripSort,
    properties,
  ]);

  if (!hasHydrated || !authorized || !user) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] p-8">
        <div className="mx-auto max-w-6xl h-96 animate-pulse rounded-3xl bg-[#E8E6E1]" />
      </div>
    );
  }

  const nextTrip = upcomingBookings[0];
  const nextTripProperty = nextTrip
    ? properties.find((p) => p.id === nextTrip.propertyId)
    : undefined;

  const handleDownloadSummary = (booking: Booking) => {
    const prop = properties.find((p) => p.id === booking.propertyId);
    const content = [
      "STAYSCAPE RESERVATION SUMMARY",
      "=====================================",
      `Reservation ID: ${booking.id}`,
      `Guest: ${user.name} (${user.email})`,
      `Property: ${prop?.title || booking.propertyId}`,
      `City: ${prop?.location.city || ""}`,
      `Dates: ${formatDateShort(booking.checkIn)} to ${formatDateShort(booking.checkOut)}`,
      `Nights: ${booking.nights}`,
      `Subtotal: ${formatCurrency(booking.priceBreakdown.subtotal)}`,
      `Cleaning: ${formatCurrency(booking.priceBreakdown.cleaningFee)}`,
      `Service Fee: ${formatCurrency(booking.priceBreakdown.serviceFee)}`,
      `Taxes: ${formatCurrency(booking.priceBreakdown.taxes)}`,
      `Discount: -${formatCurrency(booking.priceBreakdown.discount)}`,
      `Estimated Total: ${formatCurrency(booking.priceBreakdown.total)}`,
      `Status: ${booking.status}`,
    ].join("\n");
    downloadTextFile(`StayScape-Reservation-${booking.id}.txt`, content);
    toast.success(`Summary ${booking.id} downloaded`);
  };

  const handleSaveProfile = async (data: ProfileForm) => {
    const res = await updateProfile(user.id, data);
    if (res.success) {
      toast.success("Profile saved to database");
    } else {
      toast.error(res.error || "Could not update profile");
    }
  };

  const navItems: { id: AccountTab; label: string; icon: React.ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "trips", label: "My Trips", icon: <Briefcase className="h-4 w-4" /> },
    { id: "upcoming", label: "Upcoming Bookings", icon: <CalendarClock className="h-4 w-4" /> },
    { id: "past", label: "Past Bookings", icon: <History className="h-4 w-4" /> },
    { id: "wishlist", label: "Wishlist", icon: <Heart className="h-4 w-4" /> },
    { id: "rewards", label: "Rewards & Referrals", icon: <Gift className="h-4 w-4" /> },
    { id: "messages", label: "Messages", icon: <MessageSquare className="h-4 w-4" /> },
    { id: "notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
    { id: "profile", label: "Profile Settings", icon: <UserIcon className="h-4 w-4" /> },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <h1 className="font-serif text-2xl font-semibold text-[#252525]">
            Guest Account
          </h1>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((p) => !p)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E8E6E1] bg-white px-3.5 py-2 text-xs font-semibold"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            Account Menu
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside
            className={`lg:col-span-3 ${
              mobileMenuOpen ? "block" : "hidden lg:block"
            }`}
          >
            <div className="sticky top-24 rounded-3xl border border-[#E8E6E1] bg-white p-4 shadow-xs space-y-4">
              <div className="flex items-center gap-3 border-b border-[#E8E6E1] pb-4">
                <SafeImage
                  src={user.avatar}
                  alt={user.name}
                  className="h-12 w-12 rounded-full object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#252525]">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-[#777777]">{user.email}</p>
                </div>
              </div>

              <nav className="space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      tab === item.id
                        ? "bg-[#174C3C] text-white"
                        : "text-[#252525]/85 hover:bg-[#FAF9F6]"
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
                <Link
                  href="/help"
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#252525]/85 hover:bg-[#FAF9F6]"
                >
                  <HelpCircle className="h-4 w-4" />
                  Help & Support
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    toast.success("Logged out");
                    await signOut({ callbackUrl: "/" });
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </nav>
            </div>
          </aside>

          <div className="lg:col-span-9 space-y-6">
            {tab === "overview" && (
              <div className="space-y-6">
                <div className="rounded-3xl bg-[#174C3C] p-6 sm:p-8 text-white">
                  <h1 className="font-serif text-3xl font-semibold">
                    Welcome back, {user.name.split(" ")[0]}
                  </h1>
                  <p className="mt-1 text-sm text-white/80">
                    Manage your reservations, saved villas, messages, and
                    StayScape points.
                  </p>
                  <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div className="rounded-2xl bg-white/10 p-4">
                      <p className="text-xs text-white/75">Total Trips</p>
                      <p className="mt-1 text-2xl font-bold">
                        {userBookings.length}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-4">
                      <p className="text-xs text-white/75">Upcoming</p>
                      <p className="mt-1 text-2xl font-bold">
                        {upcomingBookings.length}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-4">
                      <p className="text-xs text-white/75">Saved Stays</p>
                      <p className="mt-1 text-2xl font-bold">
                        {savedProperties.length}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-4">
                      <p className="text-xs text-white/75">Reward Points</p>
                      <p className="mt-1 text-2xl font-bold text-[#E99B5B]">
                        {user.rewardPoints}
                      </p>
                    </div>
                  </div>
                </div>

                {nextTrip && nextTripProperty && (
                  <div className="rounded-3xl border border-[#E8E6E1] bg-white p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-serif text-xl font-semibold">
                        Your Next Trip
                      </h2>
                      <StatusBadge status={nextTrip.status} />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-5">
                      <SafeImage
                        src={nextTripProperty.coverImage}
                        alt={nextTripProperty.title}
                        className="h-40 w-full sm:w-56 rounded-2xl object-cover"
                      />
                      <div className="flex-1 space-y-2">
                        <span className="text-xs font-mono text-[#777777]">
                          {nextTrip.id}
                        </span>
                        <h3 className="text-lg font-semibold text-[#252525]">
                          {nextTripProperty.title}
                        </h3>
                        <p className="flex items-center gap-1 text-xs text-[#777777]">
                          <MapPin className="h-3.5 w-3.5 text-[#174C3C]" />
                          {nextTripProperty.location.address},{" "}
                          {nextTripProperty.location.city}
                        </p>
                        <p className="text-sm font-medium text-[#252525]">
                          {formatDateShort(nextTrip.checkIn)} →{" "}
                          {formatDateShort(nextTrip.checkOut)} ({nextTrip.nights}{" "}
                          nights)
                        </p>
                        <div className="pt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(nextTrip)}
                            className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
                          >
                            View Trip Details
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadSummary(nextTrip)}
                            className="rounded-xl border border-[#E8E6E1] px-4 py-2 text-xs font-semibold text-[#252525]"
                          >
                            Download Summary
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="rounded-3xl border border-[#E8E6E1] bg-white p-6">
                  <h2 className="font-serif text-xl font-semibold mb-4">
                    Recent Activity
                  </h2>
                  {userNotifications.slice(0, 4).length === 0 ? (
                    <p className="text-sm text-[#777777]">No recent updates.</p>
                  ) : (
                    <div className="divide-y divide-[#E8E6E1]">
                      {userNotifications.slice(0, 4).map((n) => (
                        <div
                          key={n.id}
                          className="flex items-center justify-between py-3 text-sm"
                        >
                          <div>
                            <p className="font-medium text-[#252525]">
                              {n.title}
                            </p>
                            <p className="text-xs text-[#777777]">
                              {n.message}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs text-[#777777]">
                            {formatTimeAgo(n.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {(tab === "trips" || tab === "upcoming" || tab === "past") && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-serif text-2xl font-semibold">
                    {tab === "upcoming"
                      ? "Upcoming Reservations"
                      : tab === "past"
                        ? "Past & Cancelled Trips"
                        : "My Trips"}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777777]" />
                      <input
                        type="text"
                        value={tripSearch}
                        onChange={(e) => setTripSearch(e.target.value)}
                        placeholder="Search booking ID or city..."
                        className="rounded-xl border border-[#E8E6E1] bg-white py-2 pl-8 pr-3 text-xs focus:border-[#174C3C] focus:outline-none"
                      />
                    </div>
                    {tab === "trips" && (
                      <select
                        value={tripStatusFilter}
                        onChange={(e) => setTripStatusFilter(e.target.value)}
                        className="rounded-xl border border-[#E8E6E1] bg-white px-3 py-2 text-xs font-medium"
                      >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    )}
                    <select
                      value={tripSort}
                      onChange={(e) =>
                        setTripSort(e.target.value as "newest" | "amount")
                      }
                      className="rounded-xl border border-[#E8E6E1] bg-white px-3 py-2 text-xs font-medium"
                    >
                      <option value="newest">Sort: Newest</option>
                      <option value="amount">Sort: Highest Estimate</option>
                    </select>
                  </div>
                </div>

                {filteredTrips.length === 0 ? (
                  <EmptyState
                    icon={<Briefcase className="h-6 w-6" />}
                    title="No reservations found"
                    description="Explore our curated stays to plan your next memorable getaway."
                    action={
                      <Link
                        href="/explore"
                        className="rounded-xl bg-[#174C3C] px-5 py-2.5 text-xs font-semibold text-white"
                      >
                        Explore stays
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-4">
                    {filteredTrips.map((b) => {
                      const prop = properties.find((p) => p.id === b.propertyId);
                      return (
                        <div
                          key={b.id}
                          className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-[#E8E6E1] bg-white p-4 shadow-2xs"
                        >
                          <SafeImage
                            src={prop?.coverImage || ""}
                            alt={prop?.title || "Stay"}
                            className="h-32 w-full sm:w-44 rounded-xl object-cover shrink-0"
                          />
                          <div className="flex flex-1 flex-col justify-between">
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-xs text-[#777777]">
                                  {b.id}
                                </span>
                                <StatusBadge status={b.status} />
                              </div>
                              <h3 className="mt-1 text-base font-semibold text-[#252525]">
                                {prop?.title || "Property"}
                              </h3>
                              <p className="text-xs text-[#777777]">
                                {prop?.location.city}, {prop?.location.country} ·{" "}
                                {formatDateShort(b.checkIn)} –{" "}
                                {formatDateShort(b.checkOut)} (
                                {b.guests.adults + b.guests.children} guests)
                              </p>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E6E1]/70 pt-3">
                              <span className="text-sm font-bold text-[#174C3C]">
                                Est. {formatCurrency(b.priceBreakdown.total)}
                              </span>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedBooking(b)}
                                  className="rounded-xl bg-[#174C3C] px-3.5 py-1.5 text-xs font-semibold text-white"
                                >
                                  View Details
                                </button>
                                {b.status === "completed" && prop && (
                                  <Link
                                    href={`/property/${prop.id}#reviews`}
                                    className="rounded-xl border border-[#E8E6E1] px-3.5 py-1.5 text-xs font-semibold text-[#252525]"
                                  >
                                    Leave Review
                                  </Link>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === "wishlist" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold">
                    Saved Wishlist ({savedProperties.length})
                  </h2>
                  <Link
                    href="/wishlist"
                    className="text-xs font-semibold text-[#174C3C] hover:underline"
                  >
                    Open full wishlist page →
                  </Link>
                </div>
                {savedProperties.length === 0 ? (
                  <EmptyState
                    icon={<Heart className="h-6 w-6" />}
                    title="Your wishlist is empty"
                    description="Tap the heart icon on any stay to save it here."
                    action={
                      <Link
                        href="/explore"
                        className="rounded-xl bg-[#174C3C] px-5 py-2.5 text-xs font-semibold text-white"
                      >
                        Discover stays
                      </Link>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {savedProperties.map((p) => (
                      <PropertyCard key={p.id} property={p} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "rewards" && (
              <div className="space-y-6">
                <div className="rounded-3xl border border-[#E8E6E1] bg-white p-6">
                  <h2 className="font-serif text-2xl font-semibold">
                    StayScape Loyalty & Referrals
                  </h2>
                  <p className="mt-1 text-sm text-[#777777]">
                    Earn points on confirmed reservations and apply them to
                    future stay estimates.
                  </p>
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl bg-[#FAF9F6] p-4 border border-[#E8E6E1]">
                      <p className="text-xs text-[#777777]">Available Points</p>
                      <p className="mt-1 text-3xl font-bold text-[#174C3C]">
                        {user.rewardPoints}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#FAF9F6] p-4 border border-[#E8E6E1] sm:col-span-2 flex flex-col justify-between">
                      <div>
                        <p className="text-xs text-[#777777]">
                          Your Unique Referral Code
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="rounded-xl border border-dashed border-[#174C3C] bg-white px-4 py-2 font-mono text-sm font-bold text-[#174C3C]">
                            {user.referralCode}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(user.referralCode);
                              toast.success("Referral code copied!");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy Code
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === "messages" && (
              <div className="space-y-4">
                <h2 className="font-serif text-2xl font-semibold">Messages</h2>
                <MessagingInbox />
              </div>
            )}

            {tab === "notifications" && (
              <div className="rounded-3xl border border-[#E8E6E1] bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold">
                    Notification Centre
                  </h2>
                  <button
                    type="button"
                    onClick={async () => {
                      await markAllRead();
                      toast.success("All notifications marked as read");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E6E1] px-3 py-1.5 text-xs font-semibold text-[#174C3C]"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                </div>
                {userNotifications.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#777777]">
                    No notifications yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E8E6E1]">
                    {userNotifications.map((n) => (
                      <div
                        key={n.id}
                        className="flex items-start justify-between gap-4 py-3.5"
                      >
                        <div
                          onClick={() => void markRead(n.id)}
                          className="cursor-pointer flex-1"
                        >
                          <div className="flex items-center gap-2">
                            {!n.read && (
                              <span className="h-2 w-2 rounded-full bg-[#E99B5B]" />
                            )}
                            <p className="text-sm font-semibold text-[#252525]">
                              {n.title}
                            </p>
                          </div>
                          <p className="mt-0.5 text-xs text-[#777777]">
                            {n.message}
                          </p>
                          <span className="mt-1 block text-[11px] text-[#777777]">
                            {formatTimeAgo(n.createdAt)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void deleteNotif(n.id)}
                          className="rounded-lg p-1.5 text-[#777777] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "profile" && (
              <form
                onSubmit={handleSubmit(handleSaveProfile)}
                className="rounded-3xl border border-[#E8E6E1] bg-white p-6 space-y-5"
              >
                <h2 className="font-serif text-2xl font-semibold">
                  Profile Settings
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      {...register("name")}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.name.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Email (Account Identifier)
                    </label>
                    <input
                      type="email"
                      disabled
                      {...register("email")}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6]/60 px-3.5 py-2.5 text-sm text-[#777777]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Phone
                    </label>
                    <input
                      type="text"
                      {...register("phone")}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Address / City
                    </label>
                    <input
                      type="text"
                      {...register("address")}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">
                      Profile Photo URL
                    </label>
                    <input
                      type="url"
                      {...register("avatar")}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">
                      About me
                    </label>
                    <textarea
                      rows={3}
                      {...register("about")}
                      className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-xl bg-[#174C3C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#113a2e]"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={`Reservation ${selectedBooking?.id || ""}`}
        subtitle="Stay & estimated cost summary"
      >
        {selectedBooking && (() => {
          const prop = properties.find(
            (p) => p.id === selectedBooking.propertyId
          );
          return (
            <div className="space-y-5 text-sm">
              <div className="flex gap-4">
                <SafeImage
                  src={prop?.coverImage || ""}
                  alt={prop?.title || ""}
                  className="h-20 w-28 rounded-xl object-cover shrink-0"
                />
                <div>
                  <StatusBadge status={selectedBooking.status} />
                  <h4 className="mt-1 font-semibold text-[#252525]">
                    {prop?.title}
                  </h4>
                  <p className="text-xs text-[#777777]">
                    {prop?.location.address}, {prop?.location.city}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#FAF9F6] p-4 text-xs">
                <div>
                  <span className="text-[#777777]">Check-in</span>
                  <p className="font-semibold text-[#252525]">
                    {formatDateShort(selectedBooking.checkIn)}
                  </p>
                </div>
                <div>
                  <span className="text-[#777777]">Check-out</span>
                  <p className="font-semibold text-[#252525]">
                    {formatDateShort(selectedBooking.checkOut)}
                  </p>
                </div>
                <div>
                  <span className="text-[#777777]">Guests</span>
                  <p className="font-semibold text-[#252525]">
                    {selectedBooking.guests.adults} adults,{" "}
                    {selectedBooking.guests.children} children
                  </p>
                </div>
                <div>
                  <span className="text-[#777777]">Nights</span>
                  <p className="font-semibold text-[#252525]">
                    {selectedBooking.nights} nights
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[#E8E6E1] pt-3 text-xs">
                <div className="flex justify-between">
                  <span>Stay subtotal ({selectedBooking.nights} nights)</span>
                  <span>
                    {formatCurrency(selectedBooking.priceBreakdown.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Cleaning & Service fees</span>
                  <span>
                    {formatCurrency(
                      selectedBooking.priceBreakdown.cleaningFee +
                        selectedBooking.priceBreakdown.serviceFee
                    )}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Taxes</span>
                  <span>
                    {formatCurrency(selectedBooking.priceBreakdown.taxes)}
                  </span>
                </div>
                {selectedBooking.priceBreakdown.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>
                      -{formatCurrency(selectedBooking.priceBreakdown.discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E8E6E1] pt-2 text-sm font-bold text-[#252525]">
                  <span>Estimated Total</span>
                  <span>
                    {formatCurrency(selectedBooking.priceBreakdown.total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap justify-between gap-2 pt-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadSummary(selectedBooking)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E6E1] px-3.5 py-2 text-xs font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Summary
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!prop) return;
                      await sendMessage(
                        prop.hostId,
                        `Hi! Following up regarding my reservation ${selectedBooking.id}.`,
                        prop.id
                      );
                      setSelectedBooking(null);
                      setTab("messages");
                      toast.success("Opened chat with host");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#174C3C] px-3.5 py-2 text-xs font-semibold text-[#174C3C]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Contact Host
                  </button>
                </div>

                {(selectedBooking.status === "confirmed" ||
                  selectedBooking.status === "pending") && (
                  <button
                    type="button"
                    onClick={() => setCancelTargetId(selectedBooking.id)}
                    className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                  >
                    Cancel Reservation
                  </button>
                )}
              </div>
            </div>
          );
        })()}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        onConfirm={async () => {
          if (cancelTargetId) {
            const res = await cancelBooking(cancelTargetId);
            if (res.success) {
              setSelectedBooking(null);
              toast.success("Reservation cancelled and dates released");
            } else {
              toast.error(res.error || "Could not cancel reservation");
            }
          }
        }}
        title="Cancel this reservation?"
        description="Your dates will be released back to the host calendar."
        confirmLabel="Yes, cancel reservation"
      />

      <Footer />
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F6] p-8">
          <div className="mx-auto max-w-6xl h-96 animate-pulse rounded-3xl bg-[#E8E6E1]" />
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
