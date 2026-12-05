"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Users,
  UserCheck,
  Building2,
  CalendarCheck,
  IndianRupee,
  Clock,
} from "lucide-react";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { formatCompactCurrency, formatCurrency, formatDateShort } from "@/utils/format";
import {
  buildCumulativeUserGrowthSeries,
  buildMonthlyBookingSeries,
} from "@/utils/analytics";

const PIE_COLORS = ["#174C3C", "#A8BBA0", "#E99B5B", "#252525", "#777777"];

export default function AdminDashboardPage() {
  const users = useStayScapeStore((s) => s.users);
  const properties = useStayScapeStore((s) => s.properties);
  const bookings = useStayScapeStore((s) => s.bookings);

  const hosts = users.filter((u) => u.role === "host");
  const pendingHosts = hosts.filter(
    (h) => h.hostVerificationStatus === "pending"
  );
  const pendingProps = properties.filter((p) => p.status === "pending");

  const totalRevenue = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + b.priceBreakdown.total, 0);

  const revenueSeries = useMemo(
    () =>
      buildMonthlyBookingSeries(bookings).map((pt) => ({
        month: pt.month,
        revenue: pt.value,
        bookings: pt.bookings,
      })),
    [bookings]
  );

  const userGrowthSeries = useMemo(
    () => buildCumulativeUserGrowthSeries(users),
    [users]
  );

  const categoryCounts = Object.entries(
    properties.reduce<Record<string, number>>((acc, p) => {
      acc[p.structure] = (acc[p.structure] || 0) + 1;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  return (
    <AdminShell>
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#252525]">
            Marketplace Overview
          </h1>
          <p className="mt-1 text-sm text-[#777777]">
            Platform health, pending approvals, and real-time simulated
            analytics.
          </p>
        </div>

        {/* Top KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {[
            { label: "Total Users", val: users.length, icon: Users, href: "/admin/users" },
            { label: "Total Hosts", val: hosts.length, icon: UserCheck, href: "/admin/hosts" },
            { label: "Properties", val: properties.length, icon: Building2, href: "/admin/properties" },
            { label: "Bookings", val: bookings.length, icon: CalendarCheck, href: "/admin/bookings" },
            {
              label: "Gross Volume",
              val: formatCompactCurrency(totalRevenue),
              icon: IndianRupee,
              href: "/admin/payments",
            },
            {
              label: "Pending Hosts",
              val: pendingHosts.length,
              icon: Clock,
              href: "/admin/hosts",
              highlight: pendingHosts.length > 0,
            },
            {
              label: "Pending Stays",
              val: pendingProps.length,
              icon: Clock,
              href: "/admin/properties",
              highlight: pendingProps.length > 0,
            },
          ].map((k) => (
            <Link
              key={k.label}
              href={k.href}
              className={`rounded-2xl border p-4 transition hover:shadow-sm ${
                k.highlight
                  ? "border-[#E99B5B] bg-[#E99B5B]/10"
                  : "border-[#E8E6E1] bg-white"
              }`}
            >
              <div className="flex items-center justify-between text-xs text-[#777777]">
                <span>{k.label}</span>
                <k.icon className="h-4 w-4 text-[#174C3C]" />
              </div>
              <p className="mt-2 text-xl font-bold text-[#252525]">{k.val}</p>
            </Link>
          ))}
        </div>

        {/* 4 Charts Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
            <h2 className="text-base font-semibold mb-4">Platform Revenue</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E6E1" />
                  <XAxis dataKey="month" fontSize={12} stroke="#777777" />
                  <YAxis
                    fontSize={12}
                    stroke="#777777"
                    tickFormatter={(v) => `₹${v / 100000}L`}
                  />
                  <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#174C3C"
                    fill="#174C3C"
                    fillOpacity={0.18}
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
            <h2 className="text-base font-semibold mb-4">Booking Trends</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E6E1" />
                  <XAxis dataKey="month" fontSize={12} stroke="#777777" />
                  <YAxis fontSize={12} stroke="#777777" />
                  <Tooltip />
                  <Bar
                    dataKey="bookings"
                    fill="#E99B5B"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
            <h2 className="text-base font-semibold mb-4">User Growth</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={userGrowthSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8E6E1" />
                  <XAxis dataKey="month" fontSize={12} stroke="#777777" />
                  <YAxis fontSize={12} stroke="#777777" />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="users"
                    stroke="#174C3C"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#174C3C" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
            <h2 className="text-base font-semibold mb-4">
              Property Distribution by Structure
            </h2>
            <div className="h-64 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryCounts}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label={({ name, value }) => `${name} (${value})`}
                  >
                    {categoryCounts.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
          <h2 className="text-base font-semibold mb-4">Recent Transactions</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[#E8E6E1] text-xs uppercase text-[#777777]">
                <tr>
                  <th className="pb-3">Booking ID</th>
                  <th className="pb-3">Property</th>
                  <th className="pb-3">Check-in</th>
                  <th className="pb-3">Nights</th>
                  <th className="pb-3">Est. Value</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E1]">
                {bookings.slice(0, 6).map((b) => {
                  const prop = properties.find((p) => p.id === b.propertyId);
                  return (
                    <tr key={b.id}>
                      <td className="py-3 font-mono text-xs">{b.id}</td>
                      <td className="py-3 font-medium">{prop?.title}</td>
                      <td className="py-3 text-xs text-[#777777]">
                        {formatDateShort(b.checkIn)}
                      </td>
                      <td className="py-3 text-xs">{b.nights}</td>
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
    </AdminShell>
  );
}
