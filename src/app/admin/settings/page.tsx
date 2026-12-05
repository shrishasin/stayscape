"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { useStayScapeStore } from "@/store/useStayScapeStore";

export default function AdminSettingsPage() {
  const platformSettings = useStayScapeStore((s) => s.platformSettings);
  const updatePlatformSettings = useStayScapeStore(
    (s) => s.updatePlatformSettings
  );

  const [serviceFee, setServiceFee] = useState(
    platformSettings.serviceFeePercent
  );
  const [taxPercent, setTaxPercent] = useState(platformSettings.taxPercent);
  const [allowHosts, setAllowHosts] = useState(
    platformSettings.allowNewHostRegistrations
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updatePlatformSettings({
      serviceFeePercent: serviceFee,
      taxPercent,
      allowNewHostRegistrations: allowHosts,
    });
    toast.success("Platform settings saved to PostgreSQL");
  };

  return (
    <AdminShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#252525]">
            Platform Settings
          </h1>
          <p className="mt-1 text-sm text-[#777777]">
            Configure reservation fee estimates, tax rates, and host
            onboarding controls.
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-3xl border border-[#E8E6E1] bg-white p-6 space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Guest Service Fee Estimate (%)
              </label>
              <input
                type="number"
                min={0}
                max={25}
                value={serviceFee}
                onChange={(e) => setServiceFee(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Tax Estimate Rate (%)
              </label>
              <input
                type="number"
                min={0}
                max={30}
                value={taxPercent}
                onChange={(e) => setTaxPercent(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center justify-between rounded-2xl border border-[#E8E6E1] bg-[#FAF9F6] p-4">
            <div>
              <p className="text-sm font-semibold">
                Allow New Host Registrations
              </p>
              <p className="text-xs text-[#777777]">
                Enable new hosts to sign up and submit property listings
              </p>
            </div>
            <input
              type="checkbox"
              checked={allowHosts}
              onChange={(e) => setAllowHosts(e.target.checked)}
              className="h-4 w-4 accent-[#174C3C]"
            />
          </label>

          <div className="flex justify-end border-t border-[#E8E6E1] pt-4">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#174C3C] px-5 py-2.5 text-xs font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5" />
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
