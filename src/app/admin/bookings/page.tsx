"use client";

import { useMemo, useState } from "react";
import { Search, Eye } from "lucide-react";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { Booking } from "@/types";
import { formatCurrency, formatDateShort } from "@/utils/format";

export default function AdminBookingsPage() {
  const bookings = useStayScapeStore((s) => s.bookings);
  const properties = useStayScapeStore((s) => s.properties);
  const users = useStayScapeStore((s) => s.users);

  const [searchId, setSearchId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<Booking | null>(null);

  const filtered = useMemo(() => {
    return bookings
      .filter((b) => statusFilter === "all" || b.status === statusFilter)
      .filter((b) =>
        b.id.toLowerCase().includes(searchId.trim().toLowerCase())
      );
  }, [bookings, statusFilter, searchId]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              All Platform Bookings ({filtered.length})
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Search by Booking ID and inspect guest & host reservation records.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
              <input
                type="text"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                placeholder="Search Booking ID (BK-...)"
                className="rounded-xl border border-[#E8E6E1] bg-white py-2 pl-9 pr-3 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#E8E6E1] bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[#E8E6E1] bg-[#FAF9F6] text-xs uppercase text-[#777777]">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Host</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E1]">
                {filtered.map((b) => {
                  const prop = properties.find((p) => p.id === b.propertyId);
                  const guest = users.find((u) => u.id === b.guestId);
                  const host = users.find((u) => u.id === b.hostId);
                  return (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-mono text-xs">{b.id}</td>
                      <td className="px-4 py-3 font-medium">{prop?.title}</td>
                      <td className="px-4 py-3 text-xs">{guest?.name}</td>
                      <td className="px-4 py-3 text-xs text-[#777777]">
                        {host?.name}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#777777]">
                        {formatDateShort(b.checkIn)} –{" "}
                        {formatDateShort(b.checkOut)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#174C3C]">
                        {formatCurrency(b.priceBreakdown.total)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelected(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E8E6E1] px-2.5 py-1 text-xs font-medium"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Reservation ${selected?.id || ""}`}
      >
        {selected && (() => {
          const prop = properties.find((p) => p.id === selected.propertyId);
          const guest = users.find((u) => u.id === selected.guestId);
          const host = users.find((u) => u.id === selected.hostId);
          return (
            <div className="space-y-3 text-xs">
              <p>
                <strong>Property:</strong> {prop?.title} ({prop?.location.city})
              </p>
              <p>
                <strong>Guest:</strong> {guest?.name} ({guest?.email})
              </p>
              <p>
                <strong>Host:</strong> {host?.name} ({host?.email})
              </p>
              <p>
                <strong>Dates:</strong> {formatDateShort(selected.checkIn)} –{" "}
                {formatDateShort(selected.checkOut)} ({selected.nights} nights)
              </p>
              <p>
                <strong>Status:</strong> {selected.status}
              </p>
              <p>
                <strong>Estimated Stay Value:</strong>{" "}
                {formatCurrency(selected.priceBreakdown.total)}
              </p>
            </div>
          );
        })()}
      </Modal>
    </AdminShell>
  );
}
