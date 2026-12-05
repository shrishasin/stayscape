"use client";

import { useState } from "react";
import { Award, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { HostShell } from "@/components/dashboard/HostShell";
import { SafeImage } from "@/components/common/SafeImage";
import { useCurrentUser } from "@/hooks/useAuth";
import { useStayScapeStore } from "@/store/useStayScapeStore";

export default function HostProfilePage() {
  const { user } = useCurrentUser();
  const updateProfile = useStayScapeStore((s) => s.updateProfile);

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(user?.address || "");
  const [responseTime, setResponseTime] = useState(
    user?.responseTime || "Within 30 minutes"
  );
  const [about, setAbout] = useState(user?.about || "");

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateProfile(user.id, {
      name,
      phone,
      address,
      responseTime,
      about,
    });
    if (res.success) {
      toast.success("Host profile saved to database");
    } else {
      toast.error(res.error || "Could not update host profile");
    }
  };

  return (
    <HostShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-3xl border border-[#E8E6E1] bg-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <SafeImage
              src={user.avatar}
              alt={user.name}
              className="h-16 w-16 rounded-full object-cover border border-[#E8E6E1]"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl font-semibold text-[#252525]">
                  {user.name}
                </h1>
                {user.isSuperhost && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E99B5B]/20 px-2.5 py-0.5 text-xs font-semibold">
                    <Award className="h-3.5 w-3.5 text-[#E99B5B]" />
                    Superhost
                  </span>
                )}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verification: {user.hostVerificationStatus || "verified"} ·
                Response rate: {user.responseRate || 99}%
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-[#E8E6E1] bg-white p-6 space-y-4"
        >
          <h2 className="text-lg font-semibold text-[#252525]">
            Edit Host Information
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Base Location
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Typical Response Time
              </label>
              <select
                value={responseTime}
                onChange={(e) => setResponseTime(e.target.value)}
                className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
              >
                <option>Within 30 minutes</option>
                <option>Within 1 hour</option>
                <option>Within 2 hours</option>
                <option>Within a few hours</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Host Story & Hospitality Bio
              </label>
              <textarea
                rows={4}
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-xl bg-[#174C3C] px-6 py-2.5 text-sm font-semibold text-white"
            >
              Save Host Profile
            </button>
          </div>
        </form>
      </div>
    </HostShell>
  );
}
