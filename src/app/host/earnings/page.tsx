"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Download, IndianRupee, CalendarCheck, Clock, Building2 } from "lucide-react";
import { toast } from "sonner";
import { HostShell } from "@/components/dashboard/HostShell";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { downloadTextFile } from "@/utils/booking";
import { formatCurrency, formatDateShort } from "@/utils/format";
import { buildMonthlyBookingSeries } from "@/utils/analytics";

export default function HostListingStatsPage() {
  const { user } = useCurrentUser();
  const bookings = useStayScapeStore((s) => s.bookings);
  const properties = useStayScapeStore((s) => s.properties);

  const hostBookings = useMemo(() => {
    if (!user) return [];
    return bookings.filter(
      (b) => b.hostId === user.id && b.status !== "cancelled"
    );
  }, [bookings, user]);

  const totalEstimatedStayValue = hostBookings.reduce(
    (sum, b) => sum + b.priceBreakdown.subtotal,
    0
  );

  const completedValue = hostBookings
    .filter((b) => b.status === "completed")
    .reduce((sum, b) => sum + b.priceBreakdown.subtotal, 0);
  const upcomingValue = hostBookings
    .filter((b) => b.status === "confirmed" || b.status === "pending")
    .reduce((sum, b) => sum + b.priceBreakdown.subtotal, 0);
  const totalNights = hostBookings.reduce((sum, b) => sum + b.nights, 0);

  const chartData = useMemo(
    () => buildMonthlyBookingSeries(hostBookings),
    [hostBookings]
  );

  const handleDownloadCsv = () => {
    const header =
      "Booking ID,Property,Check-in,Check-out,Nights,Estimated Stay Total,Status";
    const rows = hostBookings.map((b) => {
      const prop = properties.find((p) => p.id === b.propertyId);
      return `${b.id},"${prop?.title || ""}",${b.checkIn},${b.checkOut},${b.nights},${b.priceBreakdown.subtotal},${b.status}`;
    });
    downloadTextFile(
      "StayScape-Host-Reservations.csv",
      [header, ...rows].join("\n"),
      "text/csv;charset=utf-8"
    );
    toast.success("Reservation statistics CSV downloaded");
  };

  return (
    <HostShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Listing Statistics & Reservation Value
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Overview of booked nights and estimated stay totals across your
              properties.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-[#174C3C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#113a2e]"
          >
            <Download className="h-4 w-4" />
            Download CSV Report
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Estimated Stay Value",
              val: formatCurrency(totalEstimatedStayValue),
              icon: IndianRupee,
            },
            {
              label: "Completed Stays Value",
              val: formatCurrency(completedValue),
              icon: CalendarCheck,
            },
            {
              label: "Upcoming / Pending Value",
              val: formatCurrency(upcomingValue),
              icon: Clock,
            },
            {
              label: "Total Booked Nights",
              val: `${totalNights} nights`,
              icon: Building2,
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-[#E8E6E1] bg-white p-4"
            >
              <div className="flex items-center justify-between text-xs text-[#777777]">
                <span>{card.label}</span>
                <card.icon className="h-4 w-4 text-[#174C3C]" />
              </div>
              <p className="mt-2 text-lg font-bold text-[#252525]">
                {card.val}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
          <h2 className="text-base font-semibold text-[#252525] mb-4">
            Monthly Reservation Value Trend
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E6E1" />
                <XAxis dataKey="month" stroke="#777777" fontSize={12} />
                <YAxis
                  stroke="#777777"
                  fontSize={12}
                  tickFormatter={(v) => `₹${v / 1000}k`}
                />
                <Tooltip formatter={(val) => formatCurrency(Number(val))} />
                <Bar
                  dataKey="value"
                  name="Estimated Stay Value"
                  fill="#174C3C"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
          <h2 className="text-base font-semibold text-[#252525] mb-4">
            Reservation Log
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[#E8E6E1] text-xs uppercase text-[#777777]">
                <tr>
                  <th className="pb-3">Booking ID</th>
                  <th className="pb-3">Property</th>
                  <th className="pb-3">Stay Dates</th>
                  <th className="pb-3">Nights</th>
                  <th className="pb-3">Stay Estimate</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E1]">
                {hostBookings.map((b) => {
                  const prop = properties.find((p) => p.id === b.propertyId);
                  return (
                    <tr key={b.id}>
                      <td className="py-3 font-mono text-xs">{b.id}</td>
                      <td className="py-3 font-medium">{prop?.title}</td>
                      <td className="py-3 text-xs text-[#777777]">
                        {formatDateShort(b.checkIn)} –{" "}
                        {formatDateShort(b.checkOut)}
                      </td>
                      <td className="py-3 text-xs">{b.nights}</td>
                      <td className="py-3 font-bold text-[#174C3C]">
                        {formatCurrency(b.priceBreakdown.subtotal)}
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
