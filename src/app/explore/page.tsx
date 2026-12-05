"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  SlidersHorizontal,
  Map as MapIcon,
  LayoutGrid,
  X,
  RotateCcw,
  Star,
  Zap,
  Check,
  SearchX,
} from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { SearchBar } from "@/components/search/SearchBar";
import { PropertyCard } from "@/components/property/PropertyCard";
import { ExploreInteractiveMap } from "@/components/explore/ExploreInteractiveMap";
import { EmptyState, PropertyCardSkeleton } from "@/components/common/StatusBadge";
import { useStayScapeStore, DEFAULT_FILTERS } from "@/store/useStayScapeStore";
import {
  CATEGORY_LIST,
  FILTERABLE_AMENITIES,
} from "@/data/amenities";
import {
  PropertyCategory,
  PropertyCollection,
  PropertyFilters,
  PropertyType,
  SortOption,
} from "@/types";
import { filterAndSortProperties } from "@/utils/booking";
import { formatCurrency } from "@/utils/format";

function ExploreContent() {
  const urlParams = useSearchParams();
  const hasHydrated = useStayScapeStore((s) => s.hasHydrated);
  const properties = useStayScapeStore((s) => s.properties);
  const bookings = useStayScapeStore((s) => s.bookings);
  const searchQuery = useStayScapeStore((s) => s.searchQuery);
  const filters = useStayScapeStore((s) => s.filters);
  const setSearchQuery = useStayScapeStore((s) => s.setSearchQuery);
  const setFilters = useStayScapeStore((s) => s.setFilters);
  const resetFilters = useStayScapeStore((s) => s.resetFilters);

  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<PropertyFilters>(filters);
  const [visibleCount, setVisibleCount] = useState(9);

  // Sync URL query params into store on mount / param change
  useEffect(() => {
    const dest = urlParams.get("destination");
    const checkIn = urlParams.get("checkIn");
    const checkOut = urlParams.get("checkOut");
    const flexible = urlParams.get("flexible");
    const guestsParam = urlParams.get("guests");
    const categoryParam = urlParams.get("category");
    const collectionParam = urlParams.get("collection");

    if (dest !== null) {
      setSearchQuery({ destination: dest });
    }
    if (checkIn !== null || checkOut !== null) {
      setSearchQuery({
        checkIn: checkIn || "",
        checkOut: checkOut || "",
      });
    }
    if (flexible === "true") {
      setSearchQuery({ flexibleDates: true });
    }
    if (guestsParam) {
      const n = Math.max(1, Number(guestsParam) || 2);
      setSearchQuery({
        guests: { ...searchQuery.guests, adults: n, children: 0 },
      });
    }
    if (categoryParam) {
      setFilters({ category: categoryParam as PropertyCategory });
    }
    if (collectionParam) {
      setFilters({ collection: collectionParam as PropertyCollection });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlParams]);

  const matchingProperties = useMemo(() => {
    return filterAndSortProperties(properties, bookings, searchQuery, filters);
  }, [properties, bookings, searchQuery, filters]);

  const paginatedProperties = matchingProperties.slice(0, visibleCount);

  const toggleDraftAmenity = (amenity: string) => {
    const exists = draftFilters.amenities.includes(amenity);
    setDraftFilters({
      ...draftFilters,
      amenities: exists
        ? draftFilters.amenities.filter((a) => a !== amenity)
        : [...draftFilters.amenities, amenity],
    });
  };

  const toggleDraftPropertyType = (pt: PropertyType) => {
    const exists = draftFilters.propertyTypes.includes(pt);
    setDraftFilters({
      ...draftFilters,
      propertyTypes: exists
        ? draftFilters.propertyTypes.filter((item) => item !== pt)
        : [...draftFilters.propertyTypes, pt],
    });
  };

  const applyDraftFilters = () => {
    setFilters(draftFilters);
    setVisibleCount(9);
    setMobileFilterOpen(false);
  };

  const handleClearAll = () => {
    resetFilters();
    setDraftFilters(DEFAULT_FILTERS);
    setSearchQuery({
      destination: "",
      checkIn: "",
      checkOut: "",
      flexibleDates: false,
      guests: { adults: 1, children: 0, infants: 0, pets: 0 },
    });
    setVisibleCount(9);
  };

  const activeChips: { label: string; onRemove: () => void }[] = [];
  if (searchQuery.destination) {
    activeChips.push({
      label: `Destination: ${searchQuery.destination}`,
      onRemove: () => setSearchQuery({ destination: "" }),
    });
  }
  if (filters.category) {
    activeChips.push({
      label: `Category: ${filters.category}`,
      onRemove: () => setFilters({ category: "" }),
    });
  }
  if (filters.collection) {
    activeChips.push({
      label: filters.collection,
      onRemove: () => setFilters({ collection: "" }),
    });
  }
  if (
    filters.minPrice > DEFAULT_FILTERS.minPrice ||
    filters.maxPrice < DEFAULT_FILTERS.maxPrice
  ) {
    activeChips.push({
      label: `${formatCurrency(filters.minPrice)} – ${formatCurrency(filters.maxPrice)}`,
      onRemove: () =>
        setFilters({
          minPrice: DEFAULT_FILTERS.minPrice,
          maxPrice: DEFAULT_FILTERS.maxPrice,
        }),
    });
  }
  for (const pt of filters.propertyTypes) {
    activeChips.push({
      label: pt,
      onRemove: () =>
        setFilters({
          propertyTypes: filters.propertyTypes.filter((item) => item !== pt),
        }),
    });
  }
  if (filters.minRating > 0) {
    activeChips.push({
      label: `${filters.minRating}+ stars`,
      onRemove: () => setFilters({ minRating: 0 }),
    });
  }
  if (filters.bedrooms > 0) {
    activeChips.push({
      label: `${filters.bedrooms}+ bedrooms`,
      onRemove: () => setFilters({ bedrooms: 0 }),
    });
  }
  if (filters.beds > 0) {
    activeChips.push({
      label: `${filters.beds}+ beds`,
      onRemove: () => setFilters({ beds: 0 }),
    });
  }
  if (filters.bathrooms > 0) {
    activeChips.push({
      label: `${filters.bathrooms}+ baths`,
      onRemove: () => setFilters({ bathrooms: 0 }),
    });
  }
  if (filters.instantBook) {
    activeChips.push({
      label: "Instant Book",
      onRemove: () => setFilters({ instantBook: false }),
    });
  }
  for (const am of filters.amenities) {
    activeChips.push({
      label: am,
      onRemove: () =>
        setFilters({
          amenities: filters.amenities.filter((item) => item !== am),
        }),
    });
  }

  const FilterPanelContent = (
    <div className="space-y-6">
      {/* Price Range */}
      <div>
        <h4 className="text-sm font-semibold text-[#252525]">
          Price range (per night)
        </h4>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-medium text-[#777777]">
              Min (₹)
            </label>
            <input
              type="number"
              min={500}
              max={draftFilters.maxPrice}
              step={500}
              value={draftFilters.minPrice}
              onChange={(e) =>
                setDraftFilters({
                  ...draftFilters,
                  minPrice: Math.max(500, Number(e.target.value) || 500),
                })
              }
              className="mt-1 w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#174C3C] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-[#777777]">
              Max (₹)
            </label>
            <input
              type="number"
              min={draftFilters.minPrice}
              max={60000}
              step={500}
              value={draftFilters.maxPrice}
              onChange={(e) =>
                setDraftFilters({
                  ...draftFilters,
                  maxPrice: Math.max(
                    draftFilters.minPrice,
                    Number(e.target.value) || 40000
                  ),
                })
              }
              className="mt-1 w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm focus:border-[#174C3C] focus:outline-none"
            />
          </div>
        </div>
        <input
          type="range"
          min={2000}
          max={40000}
          step={500}
          value={draftFilters.maxPrice}
          onChange={(e) =>
            setDraftFilters({
              ...draftFilters,
              maxPrice: Number(e.target.value),
            })
          }
          className="mt-3 w-full accent-[#174C3C]"
        />
      </div>

      {/* Property Type */}
      <div className="border-t border-[#E8E6E1] pt-5">
        <h4 className="text-sm font-semibold text-[#252525]">Property type</h4>
        <div className="mt-3 space-y-2">
          {(["Entire home", "Private room", "Shared room"] as PropertyType[]).map(
            (pt) => {
              const checked = draftFilters.propertyTypes.includes(pt);
              return (
                <label
                  key={pt}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E8E6E1] px-3 py-2.5 transition hover:bg-[#FAF9F6]"
                >
                  <span className="text-sm text-[#252525]">{pt}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDraftPropertyType(pt)}
                    className="h-4 w-4 accent-[#174C3C]"
                  />
                </label>
              );
            }
          )}
        </div>
      </div>

      {/* Rooms & Capacity */}
      <div className="border-t border-[#E8E6E1] pt-5 space-y-3">
        <h4 className="text-sm font-semibold text-[#252525]">
          Rooms & capacity
        </h4>
        {(
          [
            { key: "bedrooms", label: "Bedrooms" },
            { key: "beds", label: "Beds" },
            { key: "bathrooms", label: "Bathrooms" },
            { key: "guestCapacity", label: "Min guests" },
          ] as const
        ).map((item) => (
          <div key={item.key} className="flex items-center justify-between">
            <span className="text-sm text-[#252525]">{item.label}</span>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3, 4].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() =>
                    setDraftFilters({ ...draftFilters, [item.key]: num })
                  }
                  className={`h-7 min-w-7 rounded-lg px-2 text-xs font-medium transition ${
                    draftFilters[item.key] === num
                      ? "bg-[#174C3C] text-white"
                      : "border border-[#E8E6E1] bg-white text-[#252525] hover:bg-[#FAF9F6]"
                  }`}
                >
                  {num === 0 ? "Any" : `${num}+`}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Minimum Rating */}
      <div className="border-t border-[#E8E6E1] pt-5">
        <h4 className="text-sm font-semibold text-[#252525]">Minimum rating</h4>
        <div className="mt-3 flex flex-wrap gap-2">
          {[0, 4.0, 4.5, 4.8].map((ratingVal) => (
            <button
              key={ratingVal}
              type="button"
              onClick={() =>
                setDraftFilters({ ...draftFilters, minRating: ratingVal })
              }
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                draftFilters.minRating === ratingVal
                  ? "border-[#174C3C] bg-[#174C3C] text-white"
                  : "border-[#E8E6E1] bg-white text-[#252525] hover:bg-[#FAF9F6]"
              }`}
            >
              {ratingVal === 0 ? (
                "Any"
              ) : (
                <>
                  <Star className="h-3 w-3 fill-[#E99B5B] text-[#E99B5B]" />
                  {ratingVal}+
                </>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Instant Book */}
      <div className="border-t border-[#E8E6E1] pt-5">
        <label className="flex cursor-pointer items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-[#E99B5B]" />
            <div>
              <p className="text-sm font-semibold text-[#252525]">
                Instant Book
              </p>
              <p className="text-xs text-[#777777]">
                Book immediately without waiting
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={draftFilters.instantBook}
            onChange={(e) =>
              setDraftFilters({
                ...draftFilters,
                instantBook: e.target.checked,
              })
            }
            className="h-4 w-4 accent-[#174C3C]"
          />
        </label>
      </div>

      {/* Amenities */}
      <div className="border-t border-[#E8E6E1] pt-5">
        <h4 className="text-sm font-semibold text-[#252525]">Amenities</h4>
        <div className="mt-3 flex flex-wrap gap-2">
          {FILTERABLE_AMENITIES.map((am) => {
            const selected = draftFilters.amenities.includes(am);
            return (
              <button
                key={am}
                type="button"
                onClick={() => toggleDraftAmenity(am)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  selected
                    ? "border-[#174C3C] bg-[#174C3C]/10 text-[#174C3C]"
                    : "border-[#E8E6E1] bg-white text-[#252525] hover:bg-[#FAF9F6]"
                }`}
              >
                {selected && <Check className="h-3 w-3" />}
                {am}
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="sticky bottom-0 flex items-center gap-2 border-t border-[#E8E6E1] bg-white pt-4">
        <button
          type="button"
          onClick={handleClearAll}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8E6E1] px-4 py-2.5 text-xs font-semibold text-[#252525] hover:bg-[#FAF9F6]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Clear all
        </button>
        <button
          type="button"
          onClick={applyDraftFilters}
          className="flex-1 rounded-xl bg-[#174C3C] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#113a2e]"
        >
          Apply filters
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
      <Navbar />

      {/* Search Header */}
      <div className="border-b border-[#E8E6E1] bg-white py-5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SearchBar compact />

          {/* Category Horizontal Bar */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setFilters({ category: "" })}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                filters.category === ""
                  ? "border-[#174C3C] bg-[#174C3C] text-white"
                  : "border-[#E8E6E1] bg-[#FAF9F6] text-[#252525]"
              }`}
            >
              All Categories
            </button>
            {CATEGORY_LIST.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() =>
                  setFilters({
                    category: filters.category === cat.name ? "" : cat.name,
                  })
                }
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  filters.category === cat.name
                    ? "border-[#174C3C] bg-[#174C3C] text-white"
                    : "border-[#E8E6E1] bg-white text-[#252525] hover:bg-[#FAF9F6]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Results Area */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Controls Row */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#252525]">
              {searchQuery.destination
                ? `Stays in ${searchQuery.destination}`
                : filters.collection
                  ? filters.collection
                  : "Explore All Stays"}
            </h1>
            <p className="mt-0.5 text-sm text-[#777777]">
              {matchingProperties.length} matching{" "}
              {matchingProperties.length === 1 ? "property" : "properties"}
              {searchQuery.flexibleDates ? " · Flexible dates" : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setDraftFilters(filters);
                setMobileFilterOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8E6E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] shadow-xs lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#174C3C]" />
              Filters
            </button>

            <select
              value={filters.sortBy}
              onChange={(e) =>
                setFilters({ sortBy: e.target.value as SortOption })
              }
              aria-label="Sort properties"
              className="rounded-xl border border-[#E8E6E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] focus:border-[#174C3C] focus:outline-none"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating_desc">Highest Rated</option>
              <option value="reviews_desc">Most Reviewed</option>
            </select>

            <div className="inline-flex overflow-hidden rounded-xl border border-[#E8E6E1] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "list"
                    ? "bg-[#174C3C] text-white"
                    : "text-[#777777] hover:text-[#252525]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "map"
                    ? "bg-[#174C3C] text-white"
                    : "text-[#777777] hover:text-[#252525]"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </button>
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <span
                key={chip.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#174C3C]/20 bg-white px-3 py-1 text-xs font-medium text-[#174C3C]"
              >
                {chip.label}
                <button
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remove ${chip.label}`}
                  className="rounded-full p-0.5 hover:bg-[#FAF9F6]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={handleClearAll}
              className="text-xs font-semibold text-[#777777] hover:text-[#252525] underline ml-1"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Layout: Sidebar + Results */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 rounded-2xl border border-[#E8E6E1] bg-white p-5 shadow-xs max-h-[calc(100vh-110px)] overflow-y-auto">
              <div className="mb-4 flex items-center justify-between border-b border-[#E8E6E1] pb-3">
                <span className="flex items-center gap-2 text-sm font-semibold text-[#252525]">
                  <SlidersHorizontal className="h-4 w-4 text-[#174C3C]" />
                  Filters
                </span>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs font-medium text-[#777777] hover:text-[#174C3C]"
                >
                  Reset
                </button>
              </div>
              {FilterPanelContent}
            </div>
          </aside>

          {/* Property Grid / Map */}
          <div className="lg:col-span-9">
            {!hasHydrated ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <PropertyCardSkeleton key={idx} />
                ))}
              </div>
            ) : matchingProperties.length === 0 ? (
              <EmptyState
                icon={<SearchX className="h-6 w-6" />}
                title="No stays match your exact filters"
                description="Try widening your price range, clearing some amenities, or switching to flexible dates."
                action={
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="rounded-xl bg-[#174C3C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#113a2e]"
                  >
                    Clear all filters
                  </button>
                }
              />
            ) : viewMode === "map" ? (
              <ExploreInteractiveMap properties={matchingProperties} />
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {paginatedProperties.map((property) => (
                    <PropertyCard key={property.id} property={property} />
                  ))}
                </div>

                {visibleCount < matchingProperties.length && (
                  <div className="mt-10 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + 6)}
                      className="rounded-full border border-[#174C3C] bg-white px-7 py-3 text-sm font-semibold text-[#174C3C] transition hover:bg-[#174C3C] hover:text-white"
                    >
                      Load more stays ({matchingProperties.length - visibleCount}{" "}
                      remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Full-screen Filter Drawer */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <motion.div
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E8E6E1] px-5 py-4">
              <h3 className="text-base font-semibold text-[#252525]">
                Filter Stays
              </h3>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="rounded-full p-1.5 text-[#777777] hover:bg-[#FAF9F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{FilterPanelContent}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F6] p-8">
          <div className="mx-auto max-w-7xl grid grid-cols-1 gap-6 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <PropertyCardSkeleton key={idx} />
            ))}
          </div>
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
