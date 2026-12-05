"use client";

import { useState } from "react";
import Link from "next/link";
import { Star, X, ZoomIn, ZoomOut, MapPin, Navigation } from "lucide-react";
import { Property } from "@/types";
import { formatCurrency } from "@/utils/format";
import { SafeImage } from "@/components/common/SafeImage";

interface ExploreInteractiveMapProps {
  properties: Property[];
}

export function ExploreInteractiveMap({
  properties,
}: ExploreInteractiveMapProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    properties[0]?.id ?? null
  );
  const [zoom, setZoom] = useState(1);

  const selectedProperty =
    properties.find((p) => p.id === selectedId) || properties[0] || null;

  return (
    <div className="relative h-[580px] w-full overflow-hidden rounded-3xl border border-[#E8E6E1] bg-[#E9EFEA] shadow-sm">
      {/* Stylized Architectural Topographic Map Surface */}
      <div
        className="relative h-full w-full transition-transform duration-300 origin-center"
        style={{ transform: `scale(${zoom})` }}
      >
        {/* Subtle map grid and coastlines */}
        <svg
          className="absolute inset-0 h-full w-full opacity-60"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern
              id="map-grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#C9D6CC"
                strokeWidth="0.8"
              />
            </pattern>
          </defs>
          <rect width="1000" height="600" fill="url(#map-grid)" />
          {/* Stylized coastal & valley contours */}
          <path
            d="M 0,420 Q 180,350 320,440 T 620,410 T 1000,460 L 1000,600 L 0,600 Z"
            fill="#D4E4E8"
            opacity="0.7"
          />
          <path
            d="M 120,80 Q 280,150 420,90 T 760,130 T 940,70"
            fill="none"
            stroke="#A8BBA0"
            strokeWidth="2.5"
            strokeDasharray="6 6"
          />
          <path
            d="M 50,240 Q 250,210 460,260 T 880,220"
            fill="none"
            stroke="#B6C6B9"
            strokeWidth="2"
          />
          <circle cx="300" cy="340" r="90" fill="#DDE8DF" opacity="0.5" />
          <circle cx="720" cy="240" r="110" fill="#DDE8DF" opacity="0.45" />
        </svg>

        {/* Region Labels */}
        <div className="pointer-events-none absolute left-[10%] top-[36%] text-[11px] font-semibold uppercase tracking-widest text-[#174C3C]/50">
          Arabian Sea & Dubai
        </div>
        <div className="pointer-events-none absolute left-[38%] top-[10%] text-[11px] font-semibold uppercase tracking-widest text-[#174C3C]/50">
          Himalayan Peaks
        </div>
        <div className="pointer-events-none absolute left-[24%] top-[72%] text-[11px] font-semibold uppercase tracking-widest text-[#174C3C]/50">
          Western Coast & Kerala
        </div>
        <div className="pointer-events-none absolute left-[74%] top-[70%] text-[11px] font-semibold uppercase tracking-widest text-[#174C3C]/50">
          Bali Archipelago
        </div>

        {/* Property Price Markers */}
        {properties.map((prop, index) => {
          const isSelected = selectedProperty?.id === prop.id;
          // Slightly jitter markers in the same city so none overlap completely
          const offsetX = ((index % 3) - 1) * 1.8;
          const offsetY = (Math.floor(index % 4) - 1.5) * 1.4;
          const left = Math.min(92, Math.max(6, prop.location.mapX + offsetX));
          const top = Math.min(88, Math.max(8, prop.location.mapY + offsetY));

          return (
            <button
              key={prop.id}
              type="button"
              onClick={() => setSelectedId(prop.id)}
              style={{ left: `${left}%`, top: `${top}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1.5 text-xs font-bold shadow-md transition-all ${
                isSelected
                  ? "z-20 scale-115 bg-[#174C3C] text-white ring-4 ring-[#174C3C]/20"
                  : "z-10 bg-white text-[#252525] border border-[#E8E6E1] hover:scale-105 hover:bg-[#174C3C] hover:text-white"
              }`}
            >
              {formatCurrency(prop.pricePerNight)}
            </button>
          );
        })}
      </div>

      {/* Top Left Simulated Map Badge */}
      <div className="absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-full border border-[#E8E6E1] bg-white/95 px-3.5 py-1.5 text-xs font-medium text-[#252525] shadow-sm backdrop-blur-xs">
        <Navigation className="h-3.5 w-3.5 text-[#174C3C]" />
        Interactive StayScape Map ({properties.length} stays)
      </div>

      {/* Top Right Zoom Controls */}
      <div className="absolute right-4 top-4 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
          aria-label="Zoom in"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E6E1] bg-white text-[#252525] shadow-sm hover:bg-[#FAF9F6]"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
          aria-label="Zoom out"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E6E1] bg-white text-[#252525] shadow-sm hover:bg-[#FAF9F6]"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom Selected Property Preview Card */}
      {selectedProperty && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-4 sm:right-auto sm:w-88 z-20 overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white shadow-2xl">
          <div className="relative flex gap-3 p-3">
            <Link
              href={`/property/${selectedProperty.id}`}
              className="h-24 w-28 shrink-0 overflow-hidden rounded-xl"
            >
              <SafeImage
                src={selectedProperty.coverImage}
                alt={selectedProperty.title}
                className="h-full w-full object-cover"
              />
            </Link>
            <div className="flex flex-1 flex-col justify-between min-w-0">
              <div>
                <div className="flex items-start justify-between gap-1">
                  <Link
                    href={`/property/${selectedProperty.id}`}
                    className="line-clamp-1 text-sm font-semibold text-[#252525] hover:text-[#174C3C]"
                  >
                    {selectedProperty.title}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Close preview"
                    className="rounded-full p-0.5 text-[#777777] hover:bg-[#FAF9F6]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-[#777777]">
                  <MapPin className="h-3 w-3" />
                  {selectedProperty.location.city},{" "}
                  {selectedProperty.location.country}
                </p>
                <div className="mt-1 flex items-center gap-1 text-xs font-medium">
                  <Star className="h-3 w-3 fill-[#E99B5B] text-[#E99B5B]" />
                  <span>{selectedProperty.rating.toFixed(2)}</span>
                  <span className="text-[#777777]">
                    ({selectedProperty.reviewCount})
                  </span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <span className="text-sm font-bold text-[#174C3C]">
                  {formatCurrency(selectedProperty.pricePerNight)}
                  <span className="text-[11px] font-normal text-[#777777]">
                    {" "}
                    / night
                  </span>
                </span>
                <Link
                  href={`/property/${selectedProperty.id}`}
                  className="rounded-lg bg-[#174C3C] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#113a2e]"
                >
                  View
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
