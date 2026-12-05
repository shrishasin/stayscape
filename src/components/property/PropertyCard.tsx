"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Heart, Star, Users, GitCompare, Zap } from "lucide-react";
import { toast } from "sonner";
import { Property } from "@/types";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { formatCurrency } from "@/utils/format";
import { SafeImage } from "@/components/common/SafeImage";

interface PropertyCardProps {
  property: Property;
  showCompare?: boolean;
}

export function PropertyCard({
  property,
  showCompare = true,
}: PropertyCardProps) {
  const wishlistIds = useStayScapeStore((s) => s.wishlistIds);
  const compareIds = useStayScapeStore((s) => s.compareIds);
  const toggleWishlist = useStayScapeStore((s) => s.toggleWishlist);
  const toggleCompare = useStayScapeStore((s) => s.toggleCompare);

  const isSaved = wishlistIds.includes(property.id);
  const isCompared = compareIds.includes(property.id);

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = await toggleWishlist(property.id);
    toast.success(
      added
        ? `Saved ${property.title} to your wishlist`
        : `Removed ${property.title} from wishlist`
    );
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleCompare(property.id);
    if (res.error) {
      toast.error(res.error);
    } else {
      toast.success(
        res.added ? "Added to property comparison" : "Removed from comparison"
      );
    }
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#E8E6E1] bg-white shadow-xs transition-shadow duration-200 hover:shadow-lg"
    >
      <Link href={`/property/${property.id}`} className="flex flex-1 flex-col">
        <div className="relative aspect-4/3 w-full overflow-hidden bg-[#FAF9F6]">
          <SafeImage
            src={property.coverImage}
            alt={property.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {property.isFeatured && (
                <span className="rounded-full bg-[#174C3C]/90 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                  Featured
                </span>
              )}
              {property.instantBook && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#252525] shadow-xs backdrop-blur-xs">
                  <Zap className="h-3 w-3 text-[#E99B5B]" />
                  Instant
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {showCompare && (
                <button
                  type="button"
                  onClick={handleCompare}
                  title={isCompared ? "Remove from compare" : "Compare property"}
                  aria-label="Compare property"
                  className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-xs transition ${
                    isCompared
                      ? "bg-[#174C3C] text-white"
                      : "bg-white/90 text-[#252525] hover:bg-white"
                  }`}
                >
                  <GitCompare className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleWishlist}
                aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#252525] backdrop-blur-xs transition hover:scale-105 hover:bg-white"
              >
                <Heart
                  className={`h-4 w-4 transition ${
                    isSaved
                      ? "fill-[#E99B5B] text-[#E99B5B]"
                      : "text-[#252525]"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-1 text-base font-semibold text-[#252525] group-hover:text-[#174C3C] transition-colors">
                {property.title}
              </h3>
              <div className="flex shrink-0 items-center gap-1 text-sm font-medium text-[#252525]">
                <Star className="h-3.5 w-3.5 fill-[#E99B5B] text-[#E99B5B]" />
                <span>{property.rating > 0 ? property.rating.toFixed(2) : "New"}</span>
                {property.reviewCount > 0 && (
                  <span className="text-xs text-[#777777]">
                    ({property.reviewCount})
                  </span>
                )}
              </div>
            </div>

            <p className="mt-1 text-sm text-[#777777]">
              {property.location.city}, {property.location.country}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#777777]">
              <span className="rounded-md bg-[#FAF9F6] px-2 py-0.5 font-medium text-[#252525]/80">
                {property.propertyType}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                Up to {property.maxGuests} guests
              </span>
              <span>· {property.bedrooms} bd</span>
            </div>
          </div>

          <div className="mt-4 flex items-baseline justify-between border-t border-[#E8E6E1]/70 pt-3">
            <div>
              <span className="text-base font-semibold text-[#252525]">
                {formatCurrency(property.pricePerNight)}
              </span>
              <span className="text-xs text-[#777777]"> / night</span>
            </div>
            <span className="text-xs font-medium text-[#174C3C] group-hover:underline">
              View stay →
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
