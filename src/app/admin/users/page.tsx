"use client";

import { useMemo, useState } from "react";
import { Search, Eye, ShieldBan, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Modal } from "@/components/common/Modal";
import { SafeImage } from "@/components/common/SafeImage";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { User, UserRole } from "@/types";

export default function AdminUsersPage() {
  const users = useStayScapeStore((s) => s.users);
  const toggleUserStatus = useStayScapeStore((s) => s.toggleUserStatus);
  const changeUserRole = useStayScapeStore((s) => s.changeUserRole);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const filteredUsers = useMemo(() => {
    return users
      .filter((u) => roleFilter === "all" || u.role === roleFilter)
      .filter((u) =>
        `${u.name} ${u.email} ${u.address}`
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      );
  }, [users, roleFilter, search]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              User Management ({filteredUsers.length})
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Search accounts, filter by role, suspend/reactivate, and manage
              roles.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email..."
                className="rounded-xl border border-[#E8E6E1] bg-white py-2 pl-9 pr-3 text-xs focus:border-[#174C3C] focus:outline-none"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-[#E8E6E1] bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="all">All Roles</option>
              <option value="guest">Guests</option>
              <option value="host">Hosts</option>
              <option value="admin">Admins</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[#E8E6E1] bg-[#FAF9F6] text-xs uppercase text-[#777777]">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E6E1]">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={u.avatar}
                          alt={u.name}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                        <div>
                          <p className="font-semibold text-[#252525]">
                            {u.name}
                          </p>
                          <p className="text-xs text-[#777777]">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        onChange={(e) => {
                          changeUserRole(u.id, e.target.value as UserRole);
                          toast.success(`Updated ${u.name}'s role`);
                        }}
                        className="rounded-lg border border-[#E8E6E1] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium capitalize"
                      >
                        <option value="guest">guest</option>
                        <option value="host">host</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#777777]">
                      {u.address}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E8E6E1] px-2.5 py-1 text-xs font-medium hover:bg-[#FAF9F6]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleUserStatus(u.id);
                            toast.success(
                              u.status === "active"
                                ? `Suspended ${u.name}`
                                : `Reactivated ${u.name}`
                            );
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            u.status === "active"
                              ? "bg-red-50 text-red-600 hover:bg-red-100"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {u.status === "active" ? (
                            <>
                              <ShieldBan className="h-3.5 w-3.5" />
                              Suspend
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Reactivate
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={selectedUser?.name || "User Profile"}
      >
        {selectedUser && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center gap-4">
              <SafeImage
                src={selectedUser.avatar}
                alt={selectedUser.name}
                className="h-16 w-16 rounded-full object-cover"
              />
              <div>
                <p className="font-semibold text-base">{selectedUser.name}</p>
                <p className="text-xs text-[#777777]">
                  {selectedUser.email} · {selectedUser.phone}
                </p>
                <div className="mt-1 flex gap-2">
                  <StatusBadge status={selectedUser.status} />
                  <span className="rounded-full bg-[#FAF9F6] border border-[#E8E6E1] px-2 py-0.5 text-xs capitalize">
                    {selectedUser.role}
                  </span>
                </div>
              </div>
            </div>
            <p className="text-xs text-[#252525] leading-relaxed">
              {selectedUser.about}
            </p>
            <div className="rounded-xl bg-[#FAF9F6] p-3 text-xs text-[#777777] space-y-1">
              <p>
                <strong>Address:</strong> {selectedUser.address}
              </p>
              <p>
                <strong>Joined:</strong> {selectedUser.joinedAt}
              </p>
              <p>
                <strong>Reward Points:</strong> {selectedUser.rewardPoints}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
