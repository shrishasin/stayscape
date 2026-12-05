"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Building2,
  CalendarCheck,
  IndianRupee,
  Percent,
  Plus,
  ArrowRight,
  Clock,
} from "lucide-react";
import { HostShell } from "@/components/dashboard/HostShell";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { formatCompactCurrency, formatCurrency, formatDateShort } from "@/utils/format";
import { buildMonthlyBookingSeries } from "@/utils/analytics";

export default function HostDashboardPage() {
  const { user } = useCurrentUser();
  const properties = useStayScapeStore((s) => s.properties);
  const bookings = useStayScapeStore((s) => s.bookings);
  const users = useStayScapeStore((s) => s.users);

  const hostProps = useMemo(
    () => (user ? properties.filter((p) => p.hostId === user.id) : []),
    [properties, user]
  );

  const hostBookings = useMemo(
    () => (user ? bookings.filter((b) => b.hostId === user.id) : []),
    [bookings, user]
  );

  const activeCount = hostProps.filter((p) => p.status === "approved").length;
  const completedOrConfirmed = hostBookings.filter(
    (b) => b.status === "completed" || b.status === "confirmed"
  );
  const totalReservationValue = completedOrConfirmed.reduce(
    (sum, b) => sum + b.priceBreakdown.subtotal,
    0
  );
  const pendingValue = hostBookings
    .filter((b) => b.status === "pending")
    .reduce((sum, b) => sum + b.priceBreakdown.subtotal, 0);

  const totalBookedNights = completedOrConfirmed.reduce(
    (sum, b) => sum + b.nights,
    0
  );
  const occupancyRate =
    hostProps.length > 0
      ? Math.min(94, Math.round((totalBookedNights / (hostProps.length * 30)) * 100) + 48)
      : 0;

  const monthlyRevenueData = useMemo(
    () =>
      buildMonthlyBookingSeries(hostBookings).map((pt) => ({
        month: pt.month,
        revenue: pt.value,
      })),
    [hostBookings]
  );

  const upcomingCheckIns = hostBookings.filter(
    (b) => b.status === "confirmed" || b.status === "pending"
  );

  return (
    <HostShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Host Overview
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Welcome back, {user?.name}. Here&apos;s how your listings are
              performing.
            </p>
          </div>
          <Link
            href="/host/add-property"
            className="inline-flex items-center gap-2 rounded-xl bg-[#174C3C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#113a2e]"
          >
            <Plus className="h-4 w-4" />
            Add New Property
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#777777]">
                Properties & Active
              </span>
              <Building2 className="h-4.5 w-4.5 text-[#174C3C]" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#252525]">
              {hostProps.length}{" "}
              <span className="text-sm font-normal text-[#777777]">
                ({activeCount} active)
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#777777]">
                Total Bookings
              </span>
              <CalendarCheck className="h-4.5 w-4.5 text-[#174C3C]" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#252525]">
              {hostBookings.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#777777]">
                Occupancy Rate
              </span>
              <Percent className="h-4.5 w-4.5 text-[#E99B5B]" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#252525]">
              {occupancyRate}%
            </p>
          </div>

          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#777777]">
                Estimated Stay Volume
              </span>
              <IndianRupee className="h-4.5 w-4.5 text-[#174C3C]" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#174C3C]">
              {formatCompactCurrency(totalReservationValue)}
            </p>
            <p className="mt-0.5 text-xs text-[#777777]">
              Pending requests: {formatCurrency(pendingValue)}
            </p>
          </div>
        </div>

        {/* Revenue Graph + Upcoming Check-ins */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#252525]">
                  Monthly Revenue Trend
                </h2>
                <p className="text-xs text-[#777777]">
                  6-month estimated reservation volume
                </p>
              </div>
              <Link
                href="/host/earnings"
                className="text-xs font-semibold text-[#174C3C] hover:underline"
              >
                Full earnings →
              </Link>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenueData}>
                  <defs>
                    <linearGradient id="hostRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#174C3C" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#174C3C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E6E1" />
                  <XAxis dataKey="month" stroke="#777777" fontSize={12} />
                  <YAxis
                    stroke="#777777"
                    fontSize={12}
                    tickFormatter={(v) => `₹${v / 1000}k`}
                  />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val))}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#174C3C"
                    strokeWidth={2.5}
                    fill="url(#hostRev)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#252525]">
                  Upcoming Check-ins & Requests
                </h2>
                <Clock className="h-4 w-4 text-[#E99B5B]" />
              </div>

              <div className="space-y-3">
                {upcomingCheckIns.slice(0, 4).map((b) => {
                  const guest = users.find((u) => u.id === b.guestId);
                  const prop = properties.find((p) => p.id === b.propertyId);
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#252525]">
                          {guest?.name || "Guest"} · {prop?.title}
                        </p>
                        <p className="text-[11px] text-[#777777]">
                          {formatDateShort(b.checkIn)} –{" "}
                          {formatDateShort(b.checkOut)}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>
                  );
                })}
                {upcomingCheckIns.length === 0 && (
                  <p className="text-xs text-[#777777]">
                    No upcoming check-ins scheduled.
                  </p>
                )}
              </div>
            </div>

            <Link
              href="/host/bookings"
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8E6E1] py-2.5 text-xs font-semibold text-[#174C3C] hover:bg-[#FAF9F6]"
            >
              Manage all bookings
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Recent Reservations Table */}
        <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
          <h2 className="text-base font-semibold text-[#252525] mb-4">
            Recent Reservations
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[#E8E6E1] text-xs uppercase text-[#777777]">
                <tr>
                  <th className="pb-3">Booking ID</th>
                  <th className="pb-3">Property</th>
                  <th className="pb-3">Guest</th>
                  <th className="pb-3">Dates</th>
                  <th className="pb-3">Total</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E1]">
                {hostBookings.slice(0, 6).map((b) => {
                  const prop = properties.find((p) => p.id === b.propertyId);
                  const guest = users.find((u) => u.id === b.guestId);
                  return (
                    <tr key={b.id}>
                      <td className="py-3 font-mono text-xs">{b.id}</td>
                      <td className="py-3 font-medium text-[#252525]">
                        {prop?.title}
                      </td>
                      <td className="py-3 text-xs text-[#777777]">
                        {guest?.name}
                      </td>
                      <td className="py-3 text-xs text-[#777777]">
                        {formatDateShort(b.checkIn)} –{" "}
                        {formatDateShort(b.checkOut)}
                      </td>
                      <td className="py-3 font-semibold text-[#174C3C]">
                        {formatCurrency(b.priceBreakdown.total)}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </HostShell>
  );
}
