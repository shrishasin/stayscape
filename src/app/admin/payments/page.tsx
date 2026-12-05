"use client";

import { useMemo, useState } from "react";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { formatCurrency, formatDateShort } from "@/utils/format";

export default function AdminReservationOverviewPage() {
  const bookings = useStayScapeStore((s) => s.bookings);
  const properties = useStayScapeStore((s) => s.properties);
  const users = useStayScapeStore((s) => s.users);

  const [filter, setFilter] = useState("all");

  const filtered = useMemo(() => {
    return bookings.filter((b) => filter === "all" || b.status === filter);
  }, [bookings, filter]);

  const totalConfirmedVolume = bookings
    .filter((b) => b.status === "confirmed" || b.status === "completed")
    .reduce((sum, b) => sum + b.priceBreakdown.total, 0);

  const pendingVolume = bookings
    .filter((b) => b.status === "pending")
    .reduce((sum, b) => sum + b.priceBreakdown.total, 0);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Reservation Value Ledger
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Platform-wide estimated reservation values across confirmed and
              pending stays.
            </p>
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-[#E8E6E1] bg-white px-3.5 py-2 text-xs font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
            <p className="text-xs text-[#777777]">Confirmed & Completed Value</p>
            <p className="mt-2 text-2xl font-bold text-[#174C3C]">
              {formatCurrency(totalConfirmedVolume)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
            <p className="text-xs text-[#777777]">Pending Request Value</p>
            <p className="mt-2 text-2xl font-bold text-[#E99B5B]">
              {formatCurrency(pendingVolume)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
            <p className="text-xs text-[#777777]">Total Reservations</p>
            <p className="mt-2 text-2xl font-bold text-[#252525]">
              {bookings.length}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-[#E8E6E1] bg-[#FAF9F6] text-xs uppercase text-[#777777]">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Property / Host</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Nights</th>
                  <th className="px-4 py-3">Estimated Stay Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E1]">
                {filtered.map((b) => {
                  const prop = properties.find((p) => p.id === b.propertyId);
                  const host = users.find((u) => u.id === b.hostId);
                  return (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-mono text-xs">{b.id}</td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-semibold">{prop?.title}</p>
                        <p className="text-[11px] text-[#777777]">
                          Host: {host?.name}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#777777]">
                        {formatDateShort(b.checkIn)} –{" "}
                        {formatDateShort(b.checkOut)}
                      </td>
                      <td className="px-4 py-3 text-xs">{b.nights}</td>
                      <td className="px-4 py-3 font-semibold text-[#174C3C]">
                        {formatCurrency(b.priceBreakdown.total)}
                      </td>
                      <td className="px-4 py-3">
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
