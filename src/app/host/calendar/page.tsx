"use client";

import { useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  startOfMonth,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Lock, Unlock } from "lucide-react";
import { toast } from "sonner";
import { HostShell } from "@/components/dashboard/HostShell";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { getStayDates } from "@/utils/booking";
import { formatDateShort } from "@/utils/format";

export default function HostCalendarPage() {
  const { user } = useCurrentUser();
  const properties = useStayScapeStore((s) => s.properties);
  const bookings = useStayScapeStore((s) => s.bookings);
  const toggleBlockedDate = useStayScapeStore((s) => s.toggleBlockedDate);

  const hostProps = useMemo(
    () => (user ? properties.filter((p) => p.hostId === user.id) : []),
    [properties, user]
  );

  const [selectedPropId, setSelectedPropId] = useState<string>(
    hostProps[0]?.id || ""
  );
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date(2026, 11, 1));

  const activeProp =
    hostProps.find((p) => p.id === selectedPropId) || hostProps[0];

  const bookedSet = useMemo(() => {
    const s = new Set<string>();
    if (!activeProp) return s;
    bookings
      .filter(
        (b) =>
          b.propertyId === activeProp.id &&
          (b.status === "confirmed" || b.status === "pending")
      )
      .forEach((b) => {
        getStayDates(b.checkIn, b.checkOut).forEach((d) => s.add(d));
      });
    return s;
  }, [activeProp, bookings]);

  const checkInSet = useMemo(() => {
    const s = new Set<string>();
    if (!activeProp) return s;
    bookings
      .filter(
        (b) =>
          b.propertyId === activeProp.id &&
          (b.status === "confirmed" || b.status === "pending")
      )
      .forEach((b) => s.add(b.checkIn));
    return s;
  }, [activeProp, bookings]);

  const checkOutSet = useMemo(() => {
    const s = new Set<string>();
    if (!activeProp) return s;
    bookings
      .filter(
        (b) =>
          b.propertyId === activeProp.id &&
          (b.status === "confirmed" || b.status === "pending")
      )
      .forEach((b) => s.add(b.checkOut));
    return s;
  }, [activeProp, bookings]);

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });
  const startPad = getDay(startOfMonth(currentMonth));

  const handleDateClick = async (dateStr: string) => {
    if (!activeProp) return;
    if (bookedSet.has(dateStr)) {
      toast.error("Cannot block a date that already has an active reservation.");
      return;
    }
    const res = await toggleBlockedDate(activeProp.id, dateStr);
    if (!res.success) {
      toast.error(res.error || "Could not update availability");
      return;
    }
    toast.success(
      res.blocked
        ? `Blocked ${formatDateShort(dateStr)}`
        : `Unblocked ${formatDateShort(dateStr)}`
    );
  };

  return (
    <HostShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Availability Calendar
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Click any available or blocked date to toggle host blocks locally.
            </p>
          </div>

          {hostProps.length > 0 && (
            <select
              value={activeProp?.id || ""}
              onChange={(e) => setSelectedPropId(e.target.value)}
              className="rounded-xl border border-[#E8E6E1] bg-white px-4 py-2.5 text-sm font-medium"
            >
              {hostProps.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-white border border-[#E8E6E1]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-[#174C3C]" />
            Booked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-[#E99B5B]/30 border border-[#E99B5B]" />
            Host Blocked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Check-in
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Check-out
          </span>
        </div>

        {/* Monthly Grid */}
        <div className="rounded-3xl border border-[#E8E6E1] bg-white p-5 sm:p-6 shadow-xs">
          <div className="mb-5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              className="rounded-xl border border-[#E8E6E1] p-2 hover:bg-[#FAF9F6]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="font-serif text-xl font-semibold text-[#252525]">
              {format(currentMonth, "MMMM yyyy")}
            </h2>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              className="rounded-xl border border-[#E8E6E1] p-2 hover:bg-[#FAF9F6]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[#777777] mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: startPad }).map((_, idx) => (
              <div key={`pad-${idx}`} />
            ))}
            {days.map((day) => {
              const dateStr = format(day, "yyyy-MM-dd");
              const isBooked = bookedSet.has(dateStr);
              const isBlocked = activeProp?.blockedDates.includes(dateStr);
              const isIn = checkInSet.has(dateStr);
              const isOut = checkOutSet.has(dateStr);

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => handleDateClick(dateStr)}
                  className={`relative flex h-16 sm:h-20 flex-col items-start justify-between rounded-xl border p-2 text-left transition ${
                    isBooked
                      ? "border-[#174C3C] bg-[#174C3C] text-white"
                      : isBlocked
                        ? "border-[#E99B5B] bg-[#E99B5B]/20 text-[#252525]"
                        : "border-[#E8E6E1] bg-[#FAF9F6]/60 text-[#252525] hover:border-[#174C3C]"
                  }`}
                >
                  <span className="text-xs font-semibold">
                    {format(day, "d")}
                  </span>
                  <div className="flex w-full items-center justify-between">
                    <div className="flex gap-1">
                      {isIn && (
                        <span
                          title="Check-in"
                          className="h-2 w-2 rounded-full bg-emerald-400"
                        />
                      )}
                      {isOut && (
                        <span
                          title="Check-out"
                          className="h-2 w-2 rounded-full bg-amber-400"
                        />
                      )}
                    </div>
                    {isBlocked && <Lock className="h-3 w-3 text-[#252525]/70" />}
                    {!isBooked && !isBlocked && (
                      <Unlock className="h-3 w-3 opacity-0 group-hover:opacity-50" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </HostShell>
  );
}
