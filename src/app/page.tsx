"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Waves,
  Mountain,
  Trees,
  Sparkles,
  Sun,
  Castle,
  Sprout,
  Droplets,
  Building2,
  Compass,
  ArrowRight,
  Star,
  ShieldCheck,
  TrendingUp,
  CalendarCheck,
  Clock,
  SlidersHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { SearchBar } from "@/components/search/SearchBar";
import { PropertyCard } from "@/components/property/PropertyCard";
import { SafeImage } from "@/components/common/SafeImage";
import { PropertyCardSkeleton } from "@/components/common/StatusBadge";
import {
  CATEGORY_LIST,
  COLLECTION_LIST,
  TESTIMONIALS,
} from "@/data/amenities";
import { SEED_DESTINATIONS } from "@/data/destinations";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { useCurrentUser } from "@/hooks/useAuth";
import { PropertyCategory } from "@/types";
import { formatCurrency } from "@/utils/format";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Waves,
  Mountain,
  Trees,
  Sparkles,
  Sun,
  Castle,
  Sprout,
  Droplets,
  Building2,
  Compass,
};

export default function HomePage() {
  const router = useRouter();
  const { user, hasHydrated } = useCurrentUser();
  const properties = useStayScapeStore((s) => s.properties);
  const recentlyViewedIds = useStayScapeStore((s) => s.recentlyViewedIds);
  const destinations = useStayScapeStore((s) => s.destinations);
  const setFilters = useStayScapeStore((s) => s.setFilters);
  const setSearchQuery = useStayScapeStore((s) => s.setSearchQuery);

  const [selectedCategory, setSelectedCategory] = useState<
    PropertyCategory | "All"
  >("All");
  const [estimateNights, setEstimateNights] = useState(14);
  const [estimateRate, setEstimateRate] = useState(8500);

  const approvedProperties = useMemo(
    () => properties.filter((p) => p.status === "approved"),
    [properties]
  );

  const displayedProperties = useMemo(() => {
    if (selectedCategory === "All") {
      return approvedProperties.filter((p) => p.isFeatured).slice(0, 8);
    }
    return approvedProperties
      .filter((p) => p.category === selectedCategory)
      .slice(0, 8);
  }, [approvedProperties, selectedCategory]);

  const recentlyViewedProperties = useMemo(() => {
    return recentlyViewedIds
      .map((id) => approvedProperties.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 4);
  }, [recentlyViewedIds, approvedProperties]);

  const handleDestinationClick = (cityName: string) => {
    setSearchQuery({ destination: cityName });
    setFilters({ category: "", collection: "" });
    router.push(`/explore?destination=${encodeURIComponent(cityName)}`);
  };

  const handleCollectionClick = (collectionName: string) => {
    setSearchQuery({ destination: "" });
    setFilters({
      collection: collectionName as typeof COLLECTION_LIST[number]["name"],
      category: "",
    });
    router.push(`/explore?collection=${encodeURIComponent(collectionName)}`);
  };

  const handleHostCta = () => {
    if (user?.role === "host" || user?.role === "admin") {
      router.push("/host/add-property");
      return;
    }
    toast.info("Sign in with a Host account to publish a listing.");
    router.push("/login?callbackUrl=/host/add-property");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-visible">
          <div className="relative min-h-[540px] sm:min-h-[600px] w-full flex items-center">
            <div className="absolute inset-0 overflow-hidden">
              <SafeImage
                src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1800&q=85"
                alt="Luxury architectural vacation villa surrounded by greenery"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-b from-black/55 via-black/40 to-black/65" />
            </div>

            <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="max-w-3xl"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-[#E99B5B]" />
                  Discover stays. Create memories.
                </span>
                <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
                  Find your place away from home.
                </h1>
                <p className="mt-4 max-w-2xl text-base text-white/90 sm:text-lg">
                  Discover beautiful stays, hidden gems and unforgettable
                  experiences — from sunlit Goan villas to misty Himalayan
                  cabins.
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.12 }}
                className="mt-8 sm:mt-10"
              >
                <SearchBar />
              </motion.div>
            </div>
          </div>
        </section>

        {/* FEATURED CATEGORIES */}
        <section
          id="categories"
          className="border-b border-[#E8E6E1] bg-white/90 py-5 sticky top-18 z-20 backdrop-blur-md"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1">
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  selectedCategory === "All"
                    ? "border-[#174C3C] bg-[#174C3C] text-white shadow-xs"
                    : "border-[#E8E6E1] bg-[#FAF9F6] text-[#252525] hover:border-[#174C3C]/40"
                }`}
              >
                All Featured
              </button>

              {CATEGORY_LIST.map((cat) => {
                const Icon = ICON_MAP[cat.icon] || Compass;
                const active = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
                      active
                        ? "border-[#174C3C] bg-[#174C3C] text-white shadow-xs"
                        : "border-[#E8E6E1] bg-white text-[#252525] hover:border-[#174C3C]/40 hover:bg-[#FAF9F6]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {cat.name}
                  </button>
                );
              })}

              <Link
                href="/explore"
                className="ml-auto hidden lg:inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E8E6E1] px-4 py-2 text-xs font-semibold text-[#174C3C] hover:bg-[#FAF9F6]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters
              </Link>
            </div>
          </div>
        </section>

        {/* FEATURED PROPERTIES */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#174C3C]">
                Handpicked Collection
              </span>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-[#252525]">
                {selectedCategory === "All"
                  ? "Featured Stays"
                  : `${selectedCategory} Stays`}
              </h2>
            </div>

            <Link
              href={
                selectedCategory === "All"
                  ? "/explore"
                  : `/explore?category=${encodeURIComponent(selectedCategory)}`
              }
              onClick={() =>
                setFilters({
                  category: selectedCategory === "All" ? "" : selectedCategory,
                })
              }
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#174C3C] hover:underline"
            >
              Explore all stays
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {!hasHydrated ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <PropertyCardSkeleton key={idx} />
              ))}
            </div>
          ) : displayedProperties.length === 0 ? (
            <div className="rounded-2xl border border-[#E8E6E1] bg-white p-10 text-center">
              <p className="text-sm text-[#777777]">
                No featured stays in this category right now.
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className="mt-3 rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
              >
                Show all featured stays
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {displayedProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </section>

        {/* POPULAR DESTINATIONS */}
        <section className="border-y border-[#E8E6E1] bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-semibold uppercase tracking-widest text-[#174C3C]">
                  Where travelers are going
                </span>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-[#252525]">
                  Popular Destinations
                </h2>
              </div>
              <p className="text-sm text-[#777777]">
                Click any destination to explore available homes & villas
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {(destinations.length > 0 ? destinations : SEED_DESTINATIONS).map((dest, idx) => (
                <motion.button
                  key={dest.id}
                  type="button"
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.03 }}
                  onClick={() => handleDestinationClick(dest.name)}
                  className="group relative aspect-3/4 overflow-hidden rounded-2xl text-left shadow-sm"
                >
                  <SafeImage
                    src={dest.image}
                    alt={dest.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <p className="font-serif text-xl font-semibold">
                      {dest.name}
                    </p>
                    <p className="text-xs text-white/80">{dest.country}</p>
                    <p className="mt-1.5 text-[11px] font-medium text-[#E99B5B]">
                      From {formatCurrency(dest.startingPrice)}/night
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>

        {/* SPECIAL COLLECTIONS */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-8">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#174C3C]">
              Tailored to your mood
            </span>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-[#252525]">
              Curated Collections
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {COLLECTION_LIST.map((col) => (
              <button
                key={col.name}
                type="button"
                onClick={() => handleCollectionClick(col.name)}
                className="group relative flex h-56 overflow-hidden rounded-2xl border border-[#E8E6E1] text-left shadow-xs transition hover:shadow-lg"
              >
                <SafeImage
                  src={col.image}
                  alt={col.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-linear-to-r from-[#174C3C]/90 via-[#174C3C]/55 to-transparent" />
                <div className="relative z-10 flex flex-col justify-end p-6 text-white max-w-xs">
                  <h3 className="font-serif text-2xl font-semibold">
                    {col.name}
                  </h3>
                  <p className="mt-1 text-xs text-white/85">{col.subtitle}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#E99B5B]">
                    Browse collection <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* RECENTLY VIEWED (Persisted in localStorage) */}
        {hasHydrated && recentlyViewedProperties.length > 0 && (
          <section className="border-t border-[#E8E6E1] bg-white py-14">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between mb-7">
                <div className="flex items-center gap-2.5">
                  <Clock className="h-5 w-5 text-[#174C3C]" />
                  <h2 className="font-serif text-2xl font-semibold text-[#252525]">
                    Recently Viewed
                  </h2>
                </div>
                <Link
                  href="/explore"
                  className="text-sm font-medium text-[#174C3C] hover:underline"
                >
                  Continue exploring
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {recentlyViewedProperties.map((prop) => (
                  <PropertyCard key={prop.id} property={prop} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* BECOME A HOST PROMO SECTION */}
        <section
          id="become-host"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="overflow-hidden rounded-3xl bg-[#174C3C] text-white shadow-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="p-8 sm:p-12 lg:col-span-7 flex flex-col justify-center">
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#A8BBA0]">
                  Host on StayScape
                </span>
                <h2 className="mt-4 font-serif text-3xl font-semibold sm:text-4xl leading-tight">
                  Share your home. Earn effortlessly with curated hospitality.
                </h2>
                <p className="mt-4 text-sm sm:text-base text-white/85 max-w-xl">
                  Turn your villa, cottage, or design loft into a sought-after
                  retreat. StayScape handles verified guest reservations, dynamic
                  weekend pricing, and direct guest communication.
                </p>

                <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
                    <ShieldCheck className="h-5 w-5 text-[#E99B5B]" />
                    <p className="mt-2 text-sm font-semibold">Verified Guests</p>
                    <p className="mt-1 text-xs text-white/75">
                      Profile checks & house rule protection.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
                    <TrendingUp className="h-5 w-5 text-[#E99B5B]" />
                    <p className="mt-2 text-sm font-semibold">Smart Pricing</p>
                    <p className="mt-1 text-xs text-white/75">
                      Custom weekend & seasonal rates.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
                    <CalendarCheck className="h-5 w-5 text-[#E99B5B]" />
                    <p className="mt-2 text-sm font-semibold">Full Control</p>
                    <p className="mt-1 text-xs text-white/75">
                      Block dates & approve stays in 1 click.
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleHostCta}
                    className="inline-flex items-center gap-2 rounded-full bg-[#E99B5B] px-6 py-3 text-sm font-semibold text-[#252525] shadow-md transition hover:bg-[#e58c44]"
                  >
                    List your property
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link
                    href="/help"
                    className="rounded-full border border-white/25 px-5 py-3 text-sm font-medium text-white transition hover:bg-white/10"
                  >
                    Learn about hosting
                  </Link>
                </div>
              </div>

              {/* Earnings Potential Interactive Card */}
              <div className="bg-[#113a2e] p-8 sm:p-10 lg:col-span-5 flex flex-col justify-center border-t lg:border-t-0 lg:border-l border-white/10">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#A8BBA0]">
                  Estimated Monthly Potential
                </p>
                <p className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-white">
                  {formatCurrency(estimateNights * estimateRate)}
                </p>
                <p className="mt-1 text-xs text-white/70">
                  Based on {estimateNights} booked nights at{" "}
                  {formatCurrency(estimateRate)}/night (before 8% host fee)
                </p>

                <div className="mt-8 space-y-5">
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-white/80">Nights booked / month</span>
                      <span className="font-semibold text-[#E99B5B]">
                        {estimateNights} nights
                      </span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={28}
                      value={estimateNights}
                      onChange={(e) => setEstimateNights(Number(e.target.value))}
                      className="w-full accent-[#E99B5B]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-white/80">Average nightly rate</span>
                      <span className="font-semibold text-[#E99B5B]">
                        {formatCurrency(estimateRate)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2500}
                      max={30000}
                      step={500}
                      value={estimateRate}
                      onChange={(e) => setEstimateRate(Number(e.target.value))}
                      className="w-full accent-[#E99B5B]"
                    />
                  </div>
                </div>

                <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-white/80">
                  Tip: Superhosts on StayScape earn up to 24% higher occupancy
                  during long weekends and festive seasons.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* GUEST TESTIMONIALS */}
        <section className="border-t border-[#E8E6E1] bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-semibold uppercase tracking-widest text-[#174C3C]">
                Traveler Stories
              </span>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-[#252525]">
                Loved by discerning guests
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {TESTIMONIALS.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E8E6E1] bg-[#FAF9F6] p-6"
                >
                  <div>
                    <div className="flex items-center gap-1 mb-4">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className="h-4 w-4 fill-[#E99B5B] text-[#E99B5B]"
                        />
                      ))}
                    </div>
                    <p className="text-sm leading-relaxed text-[#252525]">
                      &ldquo;{t.review}&rdquo;
                    </p>
                  </div>

                  <div className="mt-6 flex items-center gap-3 border-t border-[#E8E6E1] pt-4">
                    <SafeImage
                      src={t.guestAvatar}
                      alt={t.guestName}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#252525]">
                        {t.guestName}
                      </p>
                      <Link
                        href={`/property/${t.propertyId}`}
                        className="block truncate text-xs text-[#174C3C] hover:underline"
                      >
                        {t.propertyName}
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
