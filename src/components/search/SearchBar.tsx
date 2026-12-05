"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { DayPicker, DateRange } from "react-day-picker";
import { format, parseISO, startOfToday } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  MapPin,
  Calendar,
  Users,
  Search,
  Clock,
  Plus,
  Minus,
  Sparkles,
  X,
} from "lucide-react";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { SEED_DESTINATIONS } from "@/data/destinations";
import { formatDateCompact, formatGuestsSummary } from "@/utils/format";

interface SearchBarProps {
  compact?: boolean;
  onSearchComplete?: () => void;
}

export function SearchBar({
  compact = false,
  onSearchComplete,
}: SearchBarProps) {
  const router = useRouter();
  const searchQuery = useStayScapeStore((s) => s.searchQuery);
  const recentSearches = useStayScapeStore((s) => s.recentSearches);
  const setSearchQuery = useStayScapeStore((s) => s.setSearchQuery);
  const addRecentSearch = useStayScapeStore((s) => s.addRecentSearch);

  const [activePopover, setActivePopover] = useState<
    "where" | "dates" | "guests" | null
  >(null);
  const destInput = searchQuery.destination;
  const setDestInput = (val: string) => setSearchQuery({ destination: val });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setActivePopover(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filteredDestinations = SEED_DESTINATIONS.filter((d) =>
    `${d.name} ${d.state} ${d.country}`
      .toLowerCase()
      .includes(destInput.trim().toLowerCase())
  );

  const selectedRange: DateRange | undefined =
    searchQuery.checkIn || searchQuery.checkOut
      ? {
          from: searchQuery.checkIn
            ? parseISO(searchQuery.checkIn)
            : undefined,
          to: searchQuery.checkOut
            ? parseISO(searchQuery.checkOut)
            : undefined,
        }
      : undefined;

  const handleRangeSelect = (range: DateRange | undefined) => {
    setSearchQuery({
      checkIn: range?.from ? format(range.from, "yyyy-MM-dd") : "",
      checkOut: range?.to ? format(range.to, "yyyy-MM-dd") : "",
      flexibleDates: false,
    });
  };

  const updateGuest = (
    key: "adults" | "children" | "infants" | "pets",
    delta: number
  ) => {
    const minVal = key === "adults" ? 1 : 0;
    const maxVal = key === "pets" ? 4 : 12;
    const nextVal = Math.min(
      maxVal,
      Math.max(minVal, searchQuery.guests[key] + delta)
    );
    setSearchQuery({
      guests: {
        ...searchQuery.guests,
        [key]: nextVal,
      },
    });
  };

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = destInput.trim();
    setSearchQuery({ destination: cleaned });
    if (cleaned) addRecentSearch(cleaned);
    setActivePopover(null);

    const params = new URLSearchParams();
    if (cleaned) params.set("destination", cleaned);
    if (searchQuery.checkIn) params.set("checkIn", searchQuery.checkIn);
    if (searchQuery.checkOut) params.set("checkOut", searchQuery.checkOut);
    if (searchQuery.flexibleDates) params.set("flexible", "true");
    params.set(
      "guests",
      String(searchQuery.guests.adults + searchQuery.guests.children)
    );

    if (onSearchComplete) {
      onSearchComplete();
    }
    router.push(`/explore?${params.toString()}`);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={handleSearch}
        className={`flex flex-col md:flex-row items-stretch md:items-center rounded-3xl md:rounded-full border border-[#E8E6E1] bg-white shadow-xl transition-shadow ${
          compact ? "p-1.5" : "p-2 sm:p-2.5"
        }`}
      >
        {/* WHERE */}
        <div
          onClick={() => setActivePopover("where")}
          className={`relative flex flex-1 cursor-pointer items-center gap-3 rounded-2xl md:rounded-full px-4 py-2.5 transition ${
            activePopover === "where" ? "bg-[#FAF9F6]" : "hover:bg-[#FAF9F6]/70"
          }`}
        >
          <MapPin className="h-4.5 w-4.5 shrink-0 text-[#174C3C]" />
          <div className="min-w-0 flex-1 text-left">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#252525]">
              Where
            </label>
            <input
              type="text"
              value={destInput}
              onFocus={() => setActivePopover("where")}
              onChange={(e) => {
                setDestInput(e.target.value);
                setSearchQuery({ destination: e.target.value });
                setActivePopover("where");
              }}
              placeholder="Search destinations (Goa, Manali, Bali...)"
              className="w-full bg-transparent text-sm text-[#252525] placeholder:text-[#777777] focus:outline-none truncate"
            />
          </div>
          {destInput && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDestInput("");
                setSearchQuery({ destination: "" });
              }}
              className="rounded-full p-1 text-[#777777] hover:bg-[#E8E6E1]/60"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="hidden md:block h-8 w-px bg-[#E8E6E1]" />

        {/* CHECK-IN / CHECK-OUT */}
        <button
          type="button"
          onClick={() =>
            setActivePopover(activePopover === "dates" ? null : "dates")
          }
          className={`flex flex-1 items-center gap-3 rounded-2xl md:rounded-full px-4 py-2.5 text-left transition ${
            activePopover === "dates" ? "bg-[#FAF9F6]" : "hover:bg-[#FAF9F6]/70"
          }`}
        >
          <Calendar className="h-4.5 w-4.5 shrink-0 text-[#174C3C]" />
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#252525]">
              Check-in — Check-out
            </span>
            <span className="block truncate text-sm text-[#777777]">
              {searchQuery.flexibleDates ? (
                <span className="font-medium text-[#174C3C]">
                  Flexible dates
                </span>
              ) : searchQuery.checkIn && searchQuery.checkOut ? (
                <span className="font-medium text-[#252525]">
                  {formatDateCompact(searchQuery.checkIn)} –{" "}
                  {formatDateCompact(searchQuery.checkOut)}
                </span>
              ) : searchQuery.checkIn ? (
                <span className="font-medium text-[#252525]">
                  {formatDateCompact(searchQuery.checkIn)} – Add out
                </span>
              ) : (
                "Add dates"
              )}
            </span>
          </div>
        </button>

        <div className="hidden md:block h-8 w-px bg-[#E8E6E1]" />

        {/* WHO */}
        <div className="flex items-center justify-between gap-2 md:flex-1">
          <button
            type="button"
            onClick={() =>
              setActivePopover(activePopover === "guests" ? null : "guests")
            }
            className={`flex flex-1 items-center gap-3 rounded-2xl md:rounded-full px-4 py-2.5 text-left transition ${
              activePopover === "guests"
                ? "bg-[#FAF9F6]"
                : "hover:bg-[#FAF9F6]/70"
            }`}
          >
            <Users className="h-4.5 w-4.5 shrink-0 text-[#174C3C]" />
            <div className="min-w-0">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#252525]">
                Who
              </span>
              <span className="block truncate text-sm font-medium text-[#252525]">
                {formatGuestsSummary(searchQuery.guests)}
              </span>
            </div>
          </button>

          <button
            type="submit"
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#174C3C] font-semibold text-white shadow-md transition hover:bg-[#113a2e] active:scale-[0.98] ${
              compact ? "px-4 py-2.5 text-sm" : "px-6 py-3.5 text-sm"
            }`}
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </div>
      </form>

      {/* POPOVERS */}
      <AnimatePresence>
        {activePopover === "where" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute left-0 top-full z-50 mt-3 w-full max-w-md rounded-2xl border border-[#E8E6E1] bg-white p-4 shadow-2xl"
          >
            {recentSearches.length > 0 && !destInput && (
              <div className="mb-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#777777]">
                  Recent searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setDestInput(item);
                        setSearchQuery({ destination: item });
                        setActivePopover("dates");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#252525] hover:border-[#174C3C]"
                    >
                      <Clock className="h-3 w-3 text-[#777777]" />
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#777777]">
              Suggested destinations
            </p>
            <div className="max-h-60 overflow-y-auto divide-y divide-[#E8E6E1]/60">
              {filteredDestinations.length === 0 ? (
                <p className="py-4 text-center text-sm text-[#777777]">
                  No matching destinations — try Goa, Manali, Udaipur, or Bali.
                </p>
              ) : (
                filteredDestinations.map((dest) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => {
                      setDestInput(dest.name);
                      setSearchQuery({ destination: dest.name });
                      setActivePopover("dates");
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-[#FAF9F6]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#174C3C]/10 text-[#174C3C]">
                      <MapPin className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#252525]">
                        {dest.name}, {dest.country}
                      </p>
                      <p className="truncate text-xs text-[#777777]">
                        {dest.tagline}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}

        {activePopover === "dates" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute left-1/2 top-full z-50 mt-3 w-[95vw] max-w-2xl -translate-x-1/2 rounded-2xl border border-[#E8E6E1] bg-white p-4 sm:p-6 shadow-2xl"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E6E1] pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSearchQuery({
                      flexibleDates: !searchQuery.flexibleDates,
                      checkIn: "",
                      checkOut: "",
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    searchQuery.flexibleDates
                      ? "border-[#174C3C] bg-[#174C3C] text-white"
                      : "border-[#E8E6E1] bg-[#FAF9F6] text-[#252525]"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  I&apos;m flexible with dates
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSearchQuery({
                    checkIn: "",
                    checkOut: "",
                    flexibleDates: false,
                  })
                }
                className="text-xs font-medium text-[#777777] hover:text-[#252525]"
              >
                Clear dates
              </button>
            </div>

            <div className="flex justify-center overflow-x-auto stayscape-rdp">
              <DayPicker
                mode="range"
                selected={selectedRange}
                onSelect={handleRangeSelect}
                numberOfMonths={2}
                disabled={{ before: startOfToday() }}
              />
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setActivePopover("guests")}
                className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#113a2e]"
              >
                Next: Select Guests
              </button>
            </div>
          </motion.div>
        )}

        {activePopover === "guests" && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute right-0 top-full z-50 mt-3 w-full max-w-sm rounded-2xl border border-[#E8E6E1] bg-white p-5 shadow-2xl"
          >
            <div className="divide-y divide-[#E8E6E1]">
              {(
                [
                  {
                    key: "adults",
                    label: "Adults",
                    desc: "Ages 13 or above",
                    min: 1,
                  },
                  {
                    key: "children",
                    label: "Children",
                    desc: "Ages 2–12",
                    min: 0,
                  },
                  {
                    key: "infants",
                    label: "Infants",
                    desc: "Under 2",
                    min: 0,
                  },
                  {
                    key: "pets",
                    label: "Pets",
                    desc: "Bringing a furry friend?",
                    min: 0,
                  },
                ] as const
              ).map((row) => {
                const val = searchQuery.guests[row.key];
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#252525]">
                        {row.label}
                      </p>
                      <p className="text-xs text-[#777777]">{row.desc}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={val <= row.min}
                        onClick={() => updateGuest(row.key, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E6E1] text-[#252525] transition hover:border-[#174C3C] disabled:opacity-40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold">
                        {val}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateGuest(row.key, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E6E1] text-[#252525] transition hover:border-[#174C3C]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setActivePopover(null)}
                className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#113a2e]"
              >
                Done
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
