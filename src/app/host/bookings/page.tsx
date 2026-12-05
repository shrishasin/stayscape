"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, MessageSquare, Eye } from "lucide-react";
import { toast } from "sonner";
import { HostShell } from "@/components/dashboard/HostShell";
import { StatusBadge, EmptyState } from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { SafeImage } from "@/components/common/SafeImage";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { Booking } from "@/types";
import { formatCurrency, formatDateShort } from "@/utils/format";

export default function HostBookingsPage() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const bookings = useStayScapeStore((s) => s.bookings);
  const properties = useStayScapeStore((s) => s.properties);
  const users = useStayScapeStore((s) => s.users);
  const updateBookingStatus = useStayScapeStore((s) => s.updateBookingStatus);
  const sendMessage = useStayScapeStore((s) => s.sendMessage);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);

  const hostBookings = useMemo(() => {
    if (!user) return [];
    return bookings
      .filter((b) => b.hostId === user.id)
      .filter((b) => statusFilter === "all" || b.status === statusFilter);
  }, [bookings, user, statusFilter]);

  return (
    <HostShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Reservation Requests & Bookings
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Approve pending requests, inspect guest details, and message guests.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {["all", "pending", "confirmed", "completed", "cancelled"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                    statusFilter === st
                      ? "bg-[#174C3C] text-white"
                      : "border border-[#E8E6E1] bg-white text-[#252525]"
                  }`}
                >
                  {st}
                </button>
              )
            )}
          </div>
        </div>

        {hostBookings.length === 0 ? (
          <EmptyState
            icon={<Check className="h-6 w-6" />}
            title="No reservations in this view"
            description="New guest requests and instant bookings will appear here automatically."
          />
        ) : (
          <div className="space-y-4">
            {hostBookings.map((b) => {
              const prop = properties.find((p) => p.id === b.propertyId);
              const guest = users.find((u) => u.id === b.guestId);
              return (
                <div
                  key={b.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#E8E6E1] bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-start gap-4">
                    <SafeImage
                      src={guest?.avatar || ""}
                      alt={guest?.name || "Guest"}
                      className="h-12 w-12 rounded-full object-cover shrink-0"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-[#777777]">
                          {b.id}
                        </span>
                        <StatusBadge status={b.status} />
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-[#252525]">
                        {guest?.name || "Guest"} → {prop?.title}
                      </h3>
                      <p className="text-xs text-[#777777]">
                        {formatDateShort(b.checkIn)} –{" "}
                        {formatDateShort(b.checkOut)} ({b.nights} nights) ·{" "}
                        {b.guests.adults + b.guests.children} guests
                        {b.guests.pets > 0 ? `, ${b.guests.pets} pet(s)` : ""}
                      </p>
                      {b.specialRequests && (
                        <p className="mt-1.5 rounded-lg bg-[#FAF9F6] px-2.5 py-1 text-xs text-[#252525]">
                          Note: &ldquo;{b.specialRequests}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    <span className="mr-2 text-base font-bold text-[#174C3C]">
                      {formatCurrency(b.priceBreakdown.total)}
                    </span>

                    {b.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await updateBookingStatus(b.id, "accept");
                            if (res.success) {
                              toast.success(`Approved reservation ${b.id}`);
                            } else {
                              toast.error(res.error || "Could not approve reservation");
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#174C3C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#113a2e]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await updateBookingStatus(b.id, "reject");
                            if (res.success) {
                              toast.info(`Declined reservation ${b.id}`);
                            } else {
                              toast.error(res.error || "Could not decline reservation");
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        if (!user || !guest) return;
                        await sendMessage(
                          guest.id,
                          `Hi ${guest.name.split(" ")[0]}, checking in regarding reservation ${b.id}.`,
                          b.propertyId
                        );
                        router.push("/host/messages");
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E8E6E1] px-3 py-2 text-xs font-semibold text-[#252525] hover:bg-[#FAF9F6]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Message
                    </button>

                    <button
                      type="button"
                      onClick={() => setDetailBooking(b)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E8E6E1] px-3 py-2 text-xs font-semibold text-[#252525] hover:bg-[#FAF9F6]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title={`Guest & Booking Details (${detailBooking?.id || ""})`}
      >
        {detailBooking && (() => {
          const guest = users.find((u) => u.id === detailBooking.guestId);
          const prop = properties.find(
            (p) => p.id === detailBooking.propertyId
          );
          return (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-3 rounded-2xl bg-[#FAF9F6] p-4">
                <SafeImage
                  src={guest?.avatar || ""}
                  alt={guest?.name || ""}
                  className="h-12 w-12 rounded-full object-cover"
                />
                <div>
                  <p className="font-semibold">{guest?.name}</p>
                  <p className="text-xs text-[#777777]">
                    {guest?.email} · {guest?.phone}
                  </p>
                </div>
              </div>
              <div className="space-y-1.5 text-xs">
                <p>
                  <strong>Property:</strong> {prop?.title}
                </p>
                <p>
                  <strong>Dates:</strong>{" "}
                  {formatDateShort(detailBooking.checkIn)} –{" "}
                  {formatDateShort(detailBooking.checkOut)} (
                  {detailBooking.nights} nights)
                </p>
                <p>
                  <strong>Status:</strong> {detailBooking.status}
                </p>
                <p>
                  <strong>Estimated Stay Value:</strong>{" "}
                  {formatCurrency(detailBooking.priceBreakdown.total)}
                </p>
              </div>
            </div>
          );
        })()}
      </Modal>
    </HostShell>
  );
}
