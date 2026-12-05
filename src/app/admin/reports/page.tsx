"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Download, Award, MapPin, Star } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/dashboard/AdminShell";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { downloadTextFile } from "@/utils/booking";
import { formatCurrency } from "@/utils/format";

export default function AdminReportsPage() {
  const properties = useStayScapeStore((s) => s.properties);
  const bookings = useStayScapeStore((s) => s.bookings);
  const users = useStayScapeStore((s) => s.users);

  const destinationStats = useMemo(() => {
    const map: Record<string, { city: string; bookings: number; revenue: number }> = {};
    for (const b of bookings) {
      if (b.status === "cancelled") continue;
      const prop = properties.find((p) => p.id === b.propertyId);
      const city = prop?.location.city || "Other";
      if (!map[city]) map[city] = { city, bookings: 0, revenue: 0 };
      map[city].bookings += 1;
      map[city].revenue += b.priceBreakdown.total;
    }
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [bookings, properties]);

  const topRatedProperties = useMemo(() => {
    return [...properties]
      .filter((p) => p.status === "approved")
      .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
      .slice(0, 5);
  }, [properties]);

  const topHosts = useMemo(() => {
    const hosts = users.filter((u) => u.role === "host");
    return hosts
      .map((h) => {
        const hostRev = bookings
          .filter((b) => b.hostId === h.id && b.status !== "cancelled")
          .reduce((s, b) => s + b.priceBreakdown.total, 0);
        const count = bookings.filter((b) => b.hostId === h.id).length;
        return { host: h, revenue: hostRev, bookingsCount: count };
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [users, bookings]);

  const handleExportReport = () => {
    const header = "Destination,Bookings,Total Revenue";
    const rows = destinationStats.map(
      (d) => `${d.city},${d.bookings},${d.revenue}`
    );
    downloadTextFile(
      "StayScape-Platform-Analytics.csv",
      [header, ...rows].join("\n"),
      "text/csv;charset=utf-8"
    );
    toast.success("Analytics CSV exported");
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-[#252525]">
              Reports & Platform Analytics
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Destination performance, top-rated properties, and leading hosts.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-2 rounded-xl bg-[#174C3C] px-4 py-2.5 text-xs font-semibold text-white"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>

        {/* Popular Destinations Revenue Chart */}
        <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
          <h2 className="text-base font-semibold mb-4">
            Most Popular Destinations by Revenue
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={destinationStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E6E1" />
                <XAxis dataKey="city" fontSize={12} stroke="#777777" />
                <YAxis
                  fontSize={12}
                  stroke="#777777"
                  tickFormatter={(v) => `₹${v / 1000}k`}
                />
                <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#174C3C"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Highest-rated Properties */}
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold mb-4">
              <Star className="h-4.5 w-4.5 text-[#E99B5B]" />
              Highest-Rated Properties
            </h2>
            <div className="divide-y divide-[#E8E6E1]">
              {topRatedProperties.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#252525]">{p.title}</p>
                    <p className="flex items-center gap-1 text-xs text-[#777777]">
                      <MapPin className="h-3 w-3" />
                      {p.location.city} · {p.reviewCount} reviews
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">
                    ★ {p.rating.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top-performing Hosts */}
          <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold mb-4">
              <Award className="h-4.5 w-4.5 text-[#174C3C]" />
              Top-Performing Hosts
            </h2>
            <div className="divide-y divide-[#E8E6E1]">
              {topHosts.map((item) => (
                <div
                  key={item.host.id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#252525]">
                      {item.host.name}
                    </p>
                    <p className="text-xs text-[#777777]">
                      {item.bookingsCount} bookings · {item.host.address}
                    </p>
                  </div>
                  <span className="font-bold text-[#174C3C]">
                    {formatCurrency(item.revenue)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
