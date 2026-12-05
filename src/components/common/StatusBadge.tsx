"use client";

import { ReactNode } from "react";
import { BookingStatus, PropertyStatus } from "@/types";

export function StatusBadge({
  status,
}: {
  status: BookingStatus | PropertyStatus | "active" | "suspended" | "verified";
}) {
  const styles: Record<string, string> = {
    confirmed: "bg-emerald-50 text-emerald-700 border-emerald-200",
    approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    completed: "bg-[#174C3C]/10 text-[#174C3C] border-[#174C3C]/20",
    active: "bg-emerald-50 text-emerald-700 border-emerald-200",
    verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    inactive: "bg-slate-100 text-slate-600 border-slate-200",
    cancelled: "bg-red-50 text-red-700 border-red-200",
    rejected: "bg-red-50 text-red-700 border-red-200",
    suspended: "bg-red-50 text-red-700 border-red-200",
  };

  const label = status.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[status] || "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {label}
    </span>
  );
}

export function PropertyCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white">
      <div className="aspect-4/3 w-full bg-[#E8E6E1]/70" />
      <div className="space-y-3 p-4">
        <div className="flex justify-between">
          <div className="h-4 w-2/3 rounded bg-[#E8E6E1]" />
          <div className="h-4 w-10 rounded bg-[#E8E6E1]" />
        </div>
        <div className="h-3.5 w-1/2 rounded bg-[#E8E6E1]/80" />
        <div className="h-3.5 w-1/3 rounded bg-[#E8E6E1]/70" />
        <div className="flex justify-between pt-2">
          <div className="h-5 w-24 rounded bg-[#E8E6E1]" />
          <div className="h-5 w-16 rounded bg-[#E8E6E1]" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E8E6E1] bg-white px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF9F6] text-[#174C3C]">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-[#252525]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#777777]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
