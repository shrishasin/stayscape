"use client";

import { useState } from "react";
import { Check, X, Building2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { SafeImage } from "@/components/common/SafeImage";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { User } from "@/types";

export default function AdminHostsPage() {
  const users = useStayScapeStore((s) => s.users);
  const properties = useStayScapeStore((s) => s.properties);
  const updateHostVerification = useStayScapeStore(
    (s) => s.updateHostVerification
  );
  const toggleUserStatus = useStayScapeStore((s) => s.toggleUserStatus);

  const [inspectHost, setInspectHost] = useState<User | null>(null);

  const hosts = users.filter((u) => u.role === "host");

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#252525]">
            Host Verification & Management ({hosts.length})
          </h1>
          <p className="mt-1 text-sm text-[#777777]">
            Verify pending host applications, review host portfolios, and manage
            account status.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {hosts.map((host) => {
            const hostProps = properties.filter((p) => p.hostId === host.id);
            const verif = host.hostVerificationStatus || "verified";
            return (
              <div
                key={host.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E8E6E1] bg-white p-5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={host.avatar}
                      alt={host.name}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                    <div>
                      <h3 className="font-semibold text-[#252525]">
                        {host.name}
                      </h3>
                      <p className="text-xs text-[#777777]">
                        {host.email} · {host.address}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <StatusBadge status={verif} />
                        <StatusBadge status={host.status} />
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#174C3C]">
                    <Building2 className="h-3.5 w-3.5" />
                    {hostProps.length} stays
                  </span>
                </div>

                <p className="mt-3 text-xs text-[#777777] line-clamp-2">
                  {host.about}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E6E1] pt-3">
                  <button
                    type="button"
                    onClick={() => setInspectHost(host)}
                    className="rounded-xl border border-[#E8E6E1] px-3 py-1.5 text-xs font-semibold text-[#252525] hover:bg-[#FAF9F6]"
                  >
                    View Properties ({hostProps.length})
                  </button>

                  <div className="flex flex-wrap gap-2">
                    {verif !== "verified" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateHostVerification(host.id, "verified");
                          toast.success(`Verified host ${host.name}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#174C3C] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Verify
                      </button>
                    )}
                    {verif === "pending" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateHostVerification(host.id, "rejected");
                          toast.info(`Rejected application for ${host.name}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        toggleUserStatus(host.id);
                        toast.success("Host status updated");
                      }}
                      className="rounded-xl border border-[#E8E6E1] px-3 py-1.5 text-xs font-medium text-[#777777]"
                    >
                      {host.status === "active" ? "Suspend" : "Reactivate"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal
        isOpen={Boolean(inspectHost)}
        onClose={() => setInspectHost(null)}
        title={`${inspectHost?.name || ""}'s Portfolio`}
      >
        {inspectHost && (
          <div className="space-y-3">
            {properties
              .filter((p) => p.hostId === inspectHost.id)
              .map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-[#E8E6E1] p-3"
                >
                  <div className="flex items-center gap-3">
                    <SafeImage
                      src={p.coverImage}
                      alt={p.title}
                      className="h-12 w-16 rounded-lg object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold">{p.title}</p>
                      <p className="text-xs text-[#777777]">
                        {p.location.city}, {p.location.country}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
