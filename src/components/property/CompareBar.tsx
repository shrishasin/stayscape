"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { GitCompare, X, Check, Minus, Star } from "lucide-react";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { Modal } from "@/components/common/Modal";
import { SafeImage } from "@/components/common/SafeImage";
import { formatCurrency } from "@/utils/format";

export function CompareBar() {
  const [openModal, setOpenModal] = useState(false);
  const compareIds = useStayScapeStore((s) => s.compareIds);
  const properties = useStayScapeStore((s) => s.properties);
  const toggleCompare = useStayScapeStore((s) => s.toggleCompare);
  const clearCompare = useStayScapeStore((s) => s.clearCompare);

  const selected = properties.filter((p) => compareIds.includes(p.id));

  if (selected.length === 0) return null;

  const minPrice = Math.min(...selected.map((p) => p.pricePerNight));
  const maxRating = Math.max(...selected.map((p) => p.rating));
  const allAmenities = Array.from(
    new Set(selected.flatMap((p) => p.amenities))
  ).slice(0, 10);

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          className="fixed bottom-16 md:bottom-6 left-1/2 z-40 w-[94%] max-w-2xl -translate-x-1/2 rounded-2xl border border-[#174C3C]/20 bg-white/95 p-3 shadow-2xl backdrop-blur-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 overflow-x-auto">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#174C3C]/10 text-[#174C3C]">
                <GitCompare className="h-4.5 w-4.5" />
              </div>
              <div className="flex items-center gap-2">
                {selected.map((prop) => (
                  <div
                    key={prop.id}
                    className="flex items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-[#FAF9F6] py-1 pl-1.5 pr-2 text-xs font-medium text-[#252525]"
                  >
                    <SafeImage
                      src={prop.coverImage}
                      alt={prop.title}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                    <span className="max-w-24 truncate">{prop.title}</span>
                    <button
                      type="button"
                      onClick={() => toggleCompare(prop.id)}
                      className="rounded-full p-0.5 text-[#777777] hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCompare}
                className="rounded-xl px-2.5 py-1.5 text-xs font-medium text-[#777777] hover:bg-[#FAF9F6]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setOpenModal(true)}
                className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#113a2e]"
              >
                Compare ({selected.length}/3)
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <Modal
        isOpen={openModal}
        onClose={() => setOpenModal(false)}
        title="Compare Stays Side by Side"
        subtitle="Highlighting key differences in price, capacity, policy, and amenities"
        maxWidthClass="max-w-5xl"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E8E6E1]">
                <th className="w-40 py-3 pr-4 text-xs font-semibold uppercase tracking-wider text-[#777777]">
                  Property
                </th>
                {selected.map((prop) => (
                  <th key={prop.id} className="p-3 align-top">
                    <div className="space-y-2">
                      <div className="relative aspect-16/10 overflow-hidden rounded-xl">
                        <SafeImage
                          src={prop.coverImage}
                          alt={prop.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <Link
                        href={`/property/${prop.id}`}
                        onClick={() => setOpenModal(false)}
                        className="block font-semibold text-[#252525] hover:text-[#174C3C]"
                      >
                        {prop.title}
                      </Link>
                      <p className="text-xs font-normal text-[#777777]">
                        {prop.location.city}, {prop.location.country}
                      </p>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E6E1]">
              <tr>
                <td className="py-3 pr-4 font-medium text-[#777777]">
                  Nightly Price
                </td>
                {selected.map((p) => (
                  <td key={p.id} className="p-3">
                    <span
                      className={`font-semibold ${
                        p.pricePerNight === minPrice && selected.length > 1
                          ? "rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700"
                          : "text-[#252525]"
                      }`}
                    >
                      {formatCurrency(p.pricePerNight)}/night
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#777777]">Rating</td>
                {selected.map((p) => (
                  <td key={p.id} className="p-3">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        p.rating === maxRating && selected.length > 1
                          ? "rounded-md bg-amber-50 px-2 py-0.5 text-amber-800"
                          : ""
                      }`}
                    >
                      <Star className="h-3.5 w-3.5 fill-[#E99B5B] text-[#E99B5B]" />
                      {p.rating.toFixed(2)} ({p.reviewCount})
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#777777]">
                  Property Type
                </td>
                {selected.map((p) => (
                  <td key={p.id} className="p-3 text-[#252525]">
                    {p.propertyType} · {p.structure}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#777777]">
                  Guest Capacity
                </td>
                {selected.map((p) => (
                  <td key={p.id} className="p-3 text-[#252525]">
                    {p.maxGuests} guests
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#777777]">
                  Bedrooms / Baths
                </td>
                {selected.map((p) => (
                  <td key={p.id} className="p-3 text-[#252525]">
                    {p.bedrooms} bedrooms · {p.bathrooms} baths
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#777777]">
                  Cancellation
                </td>
                {selected.map((p) => (
                  <td key={p.id} className="p-3 text-[#252525]">
                    {p.cancellationPolicy}
                  </td>
                ))}
              </tr>
              {allAmenities.map((amenity) => {
                const counts = selected.map((p) =>
                  p.amenities.includes(amenity)
                );
                const differs = counts.some((c) => c !== counts[0]);
                return (
                  <tr
                    key={amenity}
                    className={differs ? "bg-[#FAF9F6]/90" : undefined}
                  >
                    <td className="py-2.5 pr-4 text-xs font-medium text-[#777777]">
                      {amenity}
                      {differs && (
                        <span className="ml-1.5 text-[10px] text-[#E99B5B]">
                          Differs
                        </span>
                      )}
                    </td>
                    {selected.map((p) => {
                      const has = p.amenities.includes(amenity);
                      return (
                        <td key={p.id} className="p-2.5">
                          {has ? (
                            <Check className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Minus className="h-4 w-4 text-[#777777]/40" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
}
