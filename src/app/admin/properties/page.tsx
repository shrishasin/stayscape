"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, X, ShieldBan, Eye } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { StatusBadge } from "@/components/common/StatusBadge";
import { SafeImage } from "@/components/common/SafeImage";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { formatCurrency } from "@/utils/format";

export default function AdminPropertiesPage() {
  const properties = useStayScapeStore((s) => s.properties);
  const users = useStayScapeStore((s) => s.users);
  const updatePropertyStatus = useStayScapeStore((s) => s.updatePropertyStatus);

  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    return properties.filter(
      (p) => statusFilter === "all" || p.status === statusFilter
    );
  }, [properties, statusFilter]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Property Moderation ({filtered.length})
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Approve pending listings, reject non-compliant homes, or suspend
              listings.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {["all", "pending", "approved", "rejected", "suspended"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${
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

        <div className="space-y-3">
          {filtered.map((prop) => {
            const host = users.find((u) => u.id === prop.hostId);
            return (
              <div
                key={prop.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[#E8E6E1] bg-white p-4 shadow-2xs"
              >
                <div className="flex items-center gap-4">
                  <SafeImage
                    src={prop.coverImage}
                    alt={prop.title}
                    className="h-20 w-28 rounded-xl object-cover shrink-0"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={prop.status} />
                      <span className="text-xs text-[#777777]">
                        {prop.category} · {prop.propertyType}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-[#252525]">
                      {prop.title}
                    </h3>
                    <p className="text-xs text-[#777777]">
                      {prop.location.city}, {prop.location.country} · Host:{" "}
                      {host?.name || "Host"} ·{" "}
                      <strong className="text-[#174C3C]">
                        {formatCurrency(prop.pricePerNight)}/night
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/property/${prop.id}`}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E8E6E1] px-3 py-1.5 text-xs font-semibold text-[#252525] hover:bg-[#FAF9F6]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </Link>
                  {prop.status !== "approved" && (
                    <button
                      type="button"
                      onClick={() => {
                        updatePropertyStatus(prop.id, "approved");
                        toast.success(`Approved ${prop.title}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#174C3C] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                  )}
                  {prop.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => {
                        updatePropertyStatus(prop.id, "rejected");
                        toast.info(`Rejected ${prop.title}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  )}
                  {prop.status === "approved" && (
                    <button
                      type="button"
                      onClick={() => {
                        updatePropertyStatus(prop.id, "suspended");
                        toast.info(`Suspended ${prop.title}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800"
                    >
                      <ShieldBan className="h-3.5 w-3.5" />
                      Suspend
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
}
