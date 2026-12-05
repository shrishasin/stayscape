"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Heart, GitCompare, Trash2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { PropertyCard } from "@/components/property/PropertyCard";
import { EmptyState, PropertyCardSkeleton } from "@/components/common/StatusBadge";
import { useStayScapeStore } from "@/store/useStayScapeStore";

export default function WishlistPage() {
  const hasHydrated = useStayScapeStore((s) => s.hasHydrated);
  const properties = useStayScapeStore((s) => s.properties);
  const wishlistIds = useStayScapeStore((s) => s.wishlistIds);
  const recentlyViewedIds = useStayScapeStore((s) => s.recentlyViewedIds);
  const toggleCompare = useStayScapeStore((s) => s.toggleCompare);
  const compareIds = useStayScapeStore((s) => s.compareIds);

  const savedProperties = useMemo(
    () => properties.filter((p) => wishlistIds.includes(p.id)),
    [properties, wishlistIds]
  );

  const recentlyViewed = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => properties.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 4),
    [properties, recentlyViewedIds]
  );

  const handleCompareAll = () => {
    const toAdd = savedProperties
      .filter((p) => !compareIds.includes(p.id))
      .slice(0, 3 - compareIds.length);
    if (toAdd.length === 0) {
      toast.info("Up to 3 stays are already selected in the comparison bar below.");
      return;
    }
    toAdd.forEach((p) => toggleCompare(p.id));
    toast.success("Added saved stays to the comparison bar below!");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#174C3C]">
              <Heart className="h-3.5 w-3.5 fill-[#E99B5B] text-[#E99B5B]" />
              Saved Stays
            </span>
            <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-[#252525]">
              Your Wishlist ({savedProperties.length})
            </h1>
            <p className="mt-1 text-sm text-[#777777]">
              Compare up to three saved stays side by side using the compare
              icon on any card.
            </p>
          </div>

          {savedProperties.length >= 2 && (
            <button
              type="button"
              onClick={handleCompareAll}
              className="inline-flex items-center gap-2 rounded-full border border-[#174C3C] bg-white px-5 py-2.5 text-xs font-semibold text-[#174C3C] transition hover:bg-[#174C3C] hover:text-white"
            >
              <GitCompare className="h-4 w-4" />
              Compare Saved Stays
            </button>
          )}
        </div>

        {!hasHydrated ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <PropertyCardSkeleton key={i} />
            ))}
          </div>
        ) : savedProperties.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-6 w-6" />}
            title="No saved properties yet"
            description="Tap the heart icon on any villa, cabin, or apartment while exploring to save it here."
            action={
              <Link
                href="/explore"
                className="rounded-full bg-[#174C3C] px-6 py-3 text-sm font-semibold text-white"
              >
                Explore stays
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {savedProperties.map((prop) => (
              <PropertyCard key={prop.id} property={prop} />
            ))}
          </div>
        )}

        {hasHydrated && recentlyViewed.length > 0 && (
          <section className="border-t border-[#E8E6E1] pt-10">
            <div className="mb-6 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#E99B5B]" />
              <h2 className="font-serif text-2xl font-semibold text-[#252525]">
                Recently Viewed
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {recentlyViewed.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          </section>
        )}

        <div className="hidden">
          <Trash2 />
        </div>
      </main>

      <Footer />
    </div>
  );
}
