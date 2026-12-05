"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { DayPicker, DateRange } from "react-day-picker";
import { format, parseISO, startOfToday } from "date-fns";
import { toast } from "sonner";
import {
  Star,
  MapPin,
  Heart,
  GitCompare,
  Share2,
  Users,
  BedDouble,
  Bath,
  Bed,
  Award,
  Check,
  Shield,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Zap,
  MessageSquare,
  Calendar,
  Flag,
  Send,
  Grid,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { PropertyCard } from "@/components/property/PropertyCard";
import { Modal } from "@/components/common/Modal";
import { SafeImage } from "@/components/common/SafeImage";
import { AMENITY_GROUPS } from "@/data/amenities";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { useCurrentUser } from "@/hooks/useAuth";
import {
  calculatePriceBreakdown,
  getUnavailableDatesForProperty,
  isDateRangeAvailable,
} from "@/utils/booking";
import { formatCurrency, formatDateCompact } from "@/utils/format";

function PropertyDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const propertyId = params.id;

  const { user, hasHydrated } = useCurrentUser();
  const properties = useStayScapeStore((s) => s.properties);
  const users = useStayScapeStore((s) => s.users);
  const bookings = useStayScapeStore((s) => s.bookings);
  const reviews = useStayScapeStore((s) => s.reviews);
  const wishlistIds = useStayScapeStore((s) => s.wishlistIds);
  const compareIds = useStayScapeStore((s) => s.compareIds);
  const searchQuery = useStayScapeStore((s) => s.searchQuery);
  const platformSettings = useStayScapeStore((s) => s.platformSettings);

  const toggleWishlist = useStayScapeStore((s) => s.toggleWishlist);
  const toggleCompare = useStayScapeStore((s) => s.toggleCompare);
  const recordRecentlyViewed = useStayScapeStore((s) => s.recordRecentlyViewed);
  const sendMessage = useStayScapeStore((s) => s.sendMessage);
  const submitReview = useStayScapeStore((s) => s.submitReview);
  const respondToReview = useStayScapeStore((s) => s.respondToReview);
  const reportReview = useStayScapeStore((s) => s.reportReview);

  const property = properties.find((p) => p.id === propertyId);
  const host = property
    ? users.find((u) => u.id === property.hostId)
    : undefined;

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [amenitiesModalOpen, setAmenitiesModalOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactMsg, setContactMsg] = useState("");

  // Booking selection state (pre-fill from search if available)
  const [checkIn, setCheckIn] = useState(searchQuery.checkIn || "");
  const [checkOut, setCheckOut] = useState(searchQuery.checkOut || "");
  const [guests, setGuests] = useState(searchQuery.guests);

  // Review state
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revClean, setRevClean] = useState(5);
  const [revLoc, setRevLoc] = useState(5);
  const [revComm, setRevComm] = useState(5);
  const [revVal, setRevVal] = useState(5);
  const [revComment, setRevComment] = useState("");

  // Host reply state
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    if (property?.id) {
      recordRecentlyViewed(property.id);
    }
  }, [property?.id, recordRecentlyViewed]);

  const unavailableSet = useMemo(() => {
    if (!property) return new Set<string>();
    return getUnavailableDatesForProperty(property, bookings);
  }, [property, bookings]);

  const propertyReviews = useMemo(() => {
    return reviews.filter((r) => r.propertyId === propertyId);
  }, [reviews, propertyId]);

  const completedUserBooking = useMemo(() => {
    if (!user || !property) return undefined;
    return bookings.find(
      (b) =>
        b.guestId === user.id &&
        b.propertyId === property.id &&
        b.status === "completed"
    );
  }, [bookings, user, property]);

  const similarProperties = useMemo(() => {
    if (!property) return [];
    return properties
      .filter(
        (p) =>
          p.id !== property.id &&
          p.status === "approved" &&
          (p.category === property.category ||
            p.location.city === property.location.city)
      )
      .slice(0, 4);
  }, [properties, property]);

  if (!hasHydrated) {
    return (
      <div className="min-h-screen bg-[#FAF9F6]">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 py-12 animate-pulse space-y-6">
          <div className="h-8 w-80 rounded bg-[#E8E6E1]" />
          <div className="h-96 w-full rounded-3xl bg-[#E8E6E1]" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
        <Navbar />
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#252525]">
            Property not found
          </h1>
          <p className="mt-2 text-sm text-[#777777]">
            This listing may have been removed or is no longer available.
          </p>
          <Link
            href="/explore"
            className="mt-6 rounded-full bg-[#174C3C] px-6 py-3 text-sm font-semibold text-white"
          >
            Explore other stays
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const isSaved = wishlistIds.includes(property.id);
  const isCompared = compareIds.includes(property.id);
  const allImages =
    property.images.length > 0 ? property.images : [property.coverImage];

  const selectedRange: DateRange | undefined =
    checkIn || checkOut
      ? {
          from: checkIn ? parseISO(checkIn) : undefined,
          to: checkOut ? parseISO(checkOut) : undefined,
        }
      : undefined;

  const handleRangeSelect = (range: DateRange | undefined) => {
    setCheckIn(range?.from ? format(range.from, "yyyy-MM-dd") : "");
    setCheckOut(range?.to ? format(range.to, "yyyy-MM-dd") : "");
  };

  const availabilityCheck =
    checkIn && checkOut
      ? isDateRangeAvailable(property, bookings, checkIn, checkOut)
      : { available: false, reason: "Select check-in and check-out dates" };

  const breakdown = calculatePriceBreakdown(
    property,
    checkIn,
    checkOut,
    null,
    platformSettings.serviceFeePercent,
    platformSettings.taxPercent
  );

  const subRatingAverages = {
    cleanliness:
      propertyReviews.length > 0
        ? (
            propertyReviews.reduce((a, r) => a + r.cleanliness, 0) /
            propertyReviews.length
          ).toFixed(1)
        : "5.0",
    location:
      propertyReviews.length > 0
        ? (
            propertyReviews.reduce((a, r) => a + r.location, 0) /
            propertyReviews.length
          ).toFixed(1)
        : "5.0",
    communication:
      propertyReviews.length > 0
        ? (
            propertyReviews.reduce((a, r) => a + r.communication, 0) /
            propertyReviews.length
          ).toFixed(1)
        : "5.0",
    value:
      propertyReviews.length > 0
        ? (
            propertyReviews.reduce((a, r) => a + r.value, 0) /
            propertyReviews.length
          ).toFixed(1)
        : "5.0",
  };

  const handleReserve = () => {
    if (!checkIn || !checkOut) {
      toast.error("Please select check-in and check-out dates first.");
      return;
    }
    if (!availabilityCheck.available) {
      toast.error(availabilityCheck.reason || "Selected dates are unavailable.");
      return;
    }
    const totalGuests = guests.adults + guests.children;
    if (totalGuests > property.maxGuests) {
      toast.error(`This property accommodates up to ${property.maxGuests} guests.`);
      return;
    }
    const q = new URLSearchParams({
      checkIn,
      checkOut,
      adults: String(guests.adults),
      children: String(guests.children),
      infants: String(guests.infants),
      pets: String(guests.pets),
    });
    router.push(`/checkout/${property.id}?${q.toString()}`);
  };

  const handleSendHostMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please log in to message the host.");
      router.push("/login");
      return;
    }
    if (!contactMsg.trim()) return;
    const convId = await sendMessage(property.hostId, contactMsg, property.id);
    if (convId) {
      toast.success(`Message sent to ${host?.name || "Host"}!`);
      setContactMsg("");
      setContactOpen(false);
    } else {
      toast.error("Could not send message.");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !completedUserBooking) return;
    if (revComment.trim().length < 10) {
      toast.error("Please write at least 10 characters in your review.");
      return;
    }
    const res = await submitReview({
      propertyId: property.id,
      bookingId: completedUserBooking.id,
      cleanliness: revClean,
      location: revLoc,
      communication: revComm,
      value: revVal,
      comment: revComment,
    });
    if (res.success) {
      toast.success("Thank you! Your review has been published.");
      setRevComment("");
      setReviewFormOpen(false);
    } else {
      toast.error(res.error || "Could not submit review.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {/* Title & Actions Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#174C3C]">
              <Link href="/explore" className="hover:underline">
                Explore
              </Link>
              <span>/</span>
              <span>{property.location.city}</span>
              <span>/</span>
              <span>{property.category}</span>
            </div>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-[#252525] sm:text-4xl">
              {property.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-[#777777]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#252525]">
                <Star className="h-4 w-4 fill-[#E99B5B] text-[#E99B5B]" />
                {property.rating > 0 ? property.rating.toFixed(2) : "New"} ·{" "}
                <a href="#reviews" className="underline">
                  {propertyReviews.length} reviews
                </a>
              </span>
              {host?.isSuperhost && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#174C3C]/10 px-2.5 py-0.5 text-xs font-semibold text-[#174C3C]">
                  <Award className="h-3.5 w-3.5" />
                  Superhost
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-[#174C3C]" />
                {property.location.address}, {property.location.city},{" "}
                {property.location.country}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                toast.success("Property link copied to clipboard");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E6E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] hover:bg-[#FAF9F6]"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
            <button
              type="button"
              onClick={() => {
                const res = toggleCompare(property.id);
                if (res.error) toast.error(res.error);
                else
                  toast.success(
                    res.added ? "Added to comparison" : "Removed from comparison"
                  );
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isCompared
                  ? "border-[#174C3C] bg-[#174C3C] text-white"
                  : "border-[#E8E6E1] bg-white text-[#252525] hover:bg-[#FAF9F6]"
              }`}
            >
              <GitCompare className="h-4 w-4" />
              {isCompared ? "Comparing" : "Compare"}
            </button>
            <button
              type="button"
              onClick={async () => {
                const added = await toggleWishlist(property.id);
                toast.success(
                  added ? "Saved to wishlist" : "Removed from wishlist"
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E6E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#252525] hover:bg-[#FAF9F6]"
            >
              <Heart
                className={`h-4 w-4 ${
                  isSaved ? "fill-[#E99B5B] text-[#E99B5B]" : ""
                }`}
              />
              {isSaved ? "Saved" : "Save"}
            </button>
          </div>
        </div>

        {/* IMAGE GALLERY GRID */}
        <div className="relative mt-6 grid grid-cols-1 gap-3 overflow-hidden rounded-3xl md:grid-cols-4 md:h-[460px]">
          <button
            type="button"
            onClick={() => {
              setGalleryIndex(0);
              setGalleryOpen(true);
            }}
            className="relative md:col-span-2 md:row-span-2 h-72 md:h-full overflow-hidden group"
          >
            <SafeImage
              src={allImages[0]}
              alt={property.title}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          </button>

          {allImages.slice(1, 5).map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setGalleryIndex(i + 1);
                setGalleryOpen(true);
              }}
              className="hidden md:block relative h-full overflow-hidden group"
            >
              <SafeImage
                src={img}
                alt={`${property.title} view ${i + 2}`}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setGalleryIndex(0);
              setGalleryOpen(true);
            }}
            className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-xl border border-[#E8E6E1] bg-white/95 px-4 py-2 text-xs font-semibold text-[#252525] shadow-md backdrop-blur-xs hover:bg-white"
          >
            <Grid className="h-4 w-4" />
            Show all {allImages.length} photos
          </button>
        </div>

        {/* Thumbnail Strip on Mobile */}
        {allImages.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar md:hidden">
            {allImages.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setGalleryIndex(idx);
                  setGalleryOpen(true);
                }}
                className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E8E6E1]"
              >
                <SafeImage
                  src={img}
                  alt={`Thumbnail ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}

        {/* TWO COLUMN LAYOUT: LEFT DETAILS, RIGHT STICKY BOOKING CARD */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* LEFT CONTENT */}
          <div className="lg:col-span-8 space-y-10">
            {/* Property Overview & Specs */}
            <div className="border-b border-[#E8E6E1] pb-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#252525]">
                    {property.propertyType} · Hosted by{" "}
                    {host?.name || "StayScape Host"}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-[#777777]">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-[#174C3C]" />
                      {property.maxGuests} guests
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BedDouble className="h-4 w-4 text-[#174C3C]" />
                      {property.bedrooms} bedrooms
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Bed className="h-4 w-4 text-[#174C3C]" />
                      {property.beds} beds
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Bath className="h-4 w-4 text-[#174C3C]" />
                      {property.bathrooms} bathrooms
                    </span>
                  </div>
                </div>
                {host && (
                  <SafeImage
                    src={host.avatar}
                    alt={host.name}
                    className="h-14 w-14 rounded-full object-cover border border-[#E8E6E1]"
                  />
                )}
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#E8E6E1] bg-white p-4">
                  <Zap className="h-5 w-5 text-[#E99B5B]" />
                  <p className="mt-2 text-sm font-semibold text-[#252525]">
                    {property.instantBook ? "Instant Book" : "Request to Book"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#777777]">
                    {property.instantBook
                      ? "Immediate reservation confirmation"
                      : "Host responds within 24 hours"}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E8E6E1] bg-white p-4">
                  <Shield className="h-5 w-5 text-[#174C3C]" />
                  <p className="mt-2 text-sm font-semibold text-[#252525]">
                    {property.cancellationPolicy} Cancellation
                  </p>
                  <p className="mt-0.5 text-xs text-[#777777]">
                    {property.cancellationPolicy === "Flexible"
                      ? "Full refund up to 24h before check-in"
                      : property.cancellationPolicy === "Moderate"
                        ? "Full refund up to 5 days prior"
                        : "50% refund up to 7 days prior"}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E8E6E1] bg-white p-4">
                  <Clock className="h-5 w-5 text-[#174C3C]" />
                  <p className="mt-2 text-sm font-semibold text-[#252525]">
                    Min stay: {property.minStay} night
                    {property.minStay > 1 ? "s" : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-[#777777]">
                    Check-in {property.checkInTime} · Out{" "}
                    {property.checkOutTime}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="border-b border-[#E8E6E1] pb-8">
              <h3 className="font-serif text-xl font-semibold text-[#252525]">
                About this stay
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#252525]/85">
                {showFullDesc
                  ? property.description
                  : `${property.shortDescription} ${property.description.slice(0, 160)}...`}
              </p>
              <button
                type="button"
                onClick={() => setShowFullDesc((p) => !p)}
                className="mt-3 text-sm font-semibold text-[#174C3C] hover:underline"
              >
                {showFullDesc ? "Show less" : "Show more"}
              </button>
            </div>

            {/* Amenities Preview + Show All Modal */}
            <div className="border-b border-[#E8E6E1] pb-8">
              <h3 className="font-serif text-xl font-semibold text-[#252525]">
                What this place offers
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {property.amenities.slice(0, 8).map((am) => (
                  <div
                    key={am}
                    className="flex items-center gap-3 rounded-xl border border-[#E8E6E1] bg-white px-4 py-3 text-sm text-[#252525]"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#174C3C]" />
                    <span>{am}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAmenitiesModalOpen(true)}
                className="mt-5 rounded-xl border border-[#252525] bg-white px-5 py-2.5 text-xs font-semibold text-[#252525] transition hover:bg-[#FAF9F6]"
              >
                Show all amenities ({property.amenities.length})
              </button>
            </div>

            {/* Availability Calendar */}
            <div className="border-b border-[#E8E6E1] pb-8">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#252525]">
                    Availability Calendar
                  </h3>
                  <p className="text-xs text-[#777777]">
                    Minimum stay: {property.minStay} night
                    {property.minStay > 1 ? "s" : ""} · Weekend rate:{" "}
                    {formatCurrency(property.weekendPrice)}/night
                  </p>
                </div>
                {(checkIn || checkOut) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCheckIn("");
                      setCheckOut("");
                    }}
                    className="text-xs font-semibold text-[#174C3C] hover:underline"
                  >
                    Clear selected dates
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#E8E6E1] bg-white p-4 sm:p-6 stayscape-rdp flex justify-center">
                <DayPicker
                  mode="range"
                  selected={selectedRange}
                  onSelect={handleRangeSelect}
                  numberOfMonths={2}
                  disabled={[
                    { before: startOfToday() },
                    (date) =>
                      unavailableSet.has(format(date, "yyyy-MM-dd")),
                  ]}
                />
              </div>
            </div>

            {/* Host Information Card */}
            {host && (
              <div className="border-b border-[#E8E6E1] pb-8">
                <h3 className="font-serif text-xl font-semibold text-[#252525] mb-4">
                  Meet your host
                </h3>
                <div className="rounded-2xl border border-[#E8E6E1] bg-white p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                  <div className="flex items-start gap-4">
                    <SafeImage
                      src={host.avatar}
                      alt={host.name}
                      className="h-16 w-16 rounded-full object-cover border border-[#E8E6E1]"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-lg font-semibold text-[#252525]">
                          {host.name}
                        </h4>
                        {host.isSuperhost && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E99B5B]/20 px-2.5 py-0.5 text-xs font-semibold text-[#252525]">
                            <Award className="h-3.5 w-3.5 text-[#E99B5B]" />
                            Superhost
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#777777]">
                        Hosting since {host.hostingSince || "2023"} · Response
                        rate: {host.responseRate || 98}% ·{" "}
                        {host.responseTime || "Within 1 hour"}
                      </p>
                      <p className="mt-2.5 text-sm text-[#252525]/85 max-w-xl">
                        {host.about}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setContactOpen(true)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#174C3C] bg-white px-4 py-2.5 text-xs font-semibold text-[#174C3C] transition hover:bg-[#174C3C] hover:text-white"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Contact Host
                  </button>
                </div>
              </div>
            )}

            {/* Location & House Rules */}
            <div className="border-b border-[#E8E6E1] pb-8 space-y-6">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#252525]">
                  Location
                </h3>
                <p className="mt-1 text-sm text-[#777777]">
                  {property.location.address}, {property.location.city},{" "}
                  {property.location.state}, {property.location.country} —{" "}
                  {property.location.postalCode}
                </p>
                <div className="mt-4 relative h-56 overflow-hidden rounded-2xl border border-[#E8E6E1] bg-[#E9EFEA] flex items-center justify-center">
                  <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#174C3C] text-white shadow-lg ring-8 ring-[#174C3C]/15">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[#252525]">
                      {property.location.city}, {property.location.country}
                    </p>
                    <p className="text-xs text-[#777777]">
                      Coordinates: {property.location.lat.toFixed(3)}° N,{" "}
                      {property.location.lng.toFixed(3)}° E
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
                  <h4 className="text-sm font-semibold text-[#252525]">
                    House rules
                  </h4>
                  <ul className="mt-3 space-y-2 text-xs text-[#777777]">
                    {property.houseRules.map((rule, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#174C3C]" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#E8E6E1] bg-white p-5">
                  <h4 className="text-sm font-semibold text-[#252525]">
                    Check-in & Cancellation
                  </h4>
                  <div className="mt-3 space-y-2 text-xs text-[#777777]">
                    <p>
                      <strong className="text-[#252525]">Check-in:</strong>{" "}
                      After {property.checkInTime}
                    </p>
                    <p>
                      <strong className="text-[#252525]">Check-out:</strong>{" "}
                      Before {property.checkOutTime}
                    </p>
                    <p>
                      <strong className="text-[#252525]">Policy:</strong>{" "}
                      {property.cancellationPolicy} cancellation terms apply.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* GUEST REVIEWS */}
            <div id="reviews" className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="flex items-center gap-2 font-serif text-2xl font-semibold text-[#252525]">
                    <Star className="h-5 w-5 fill-[#E99B5B] text-[#E99B5B]" />
                    {property.rating > 0 ? property.rating.toFixed(2) : "New"} ·{" "}
                    {propertyReviews.length} reviews
                  </h3>
                </div>

                {completedUserBooking ? (
                  <button
                    type="button"
                    onClick={() => setReviewFormOpen((p) => !p)}
                    className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#113a2e]"
                  >
                    Write a review
                  </button>
                ) : (
                  <span className="text-xs text-[#777777]">
                    Completed stay guests can submit a review
                  </span>
                )}
              </div>

              {/* Sub-ratings Grid */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 rounded-2xl border border-[#E8E6E1] bg-white p-4">
                {(
                  [
                    { label: "Cleanliness", val: subRatingAverages.cleanliness },
                    { label: "Location", val: subRatingAverages.location },
                    {
                      label: "Communication",
                      val: subRatingAverages.communication,
                    },
                    { label: "Value", val: subRatingAverages.value },
                  ] as const
                ).map((item) => (
                  <div key={item.label}>
                    <p className="text-xs text-[#777777]">{item.label}</p>
                    <p className="mt-1 text-lg font-semibold text-[#252525]">
                      {item.val}
                    </p>
                  </div>
                ))}
              </div>

              {/* Submit Review Form (for completed bookings) */}
              {reviewFormOpen && completedUserBooking && (
                <form
                  onSubmit={handleSubmitReview}
                  className="rounded-2xl border border-[#174C3C]/30 bg-white p-5 space-y-4"
                >
                  <h4 className="text-sm font-semibold text-[#252525]">
                    Rate your stay (Booking {completedUserBooking.id})
                  </h4>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    {(
                      [
                        { label: "Cleanliness", val: revClean, set: setRevClean },
                        { label: "Location", val: revLoc, set: setRevLoc },
                        {
                          label: "Communication",
                          val: revComm,
                          set: setRevComm,
                        },
                        { label: "Value", val: revVal, set: setRevVal },
                      ] as const
                    ).map((cat) => (
                      <div key={cat.label}>
                        <label className="text-xs font-medium text-[#777777]">
                          {cat.label} ({cat.val}★)
                        </label>
                        <input
                          type="range"
                          min={1}
                          max={5}
                          step={1}
                          value={cat.val}
                          onChange={(e) => cat.set(Number(e.target.value))}
                          className="mt-1 w-full accent-[#174C3C]"
                        />
                      </div>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Share what made your stay memorable..."
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] p-3 text-sm focus:border-[#174C3C] focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReviewFormOpen(false)}
                      className="rounded-xl border border-[#E8E6E1] px-4 py-2 text-xs font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Publish Review
                    </button>
                  </div>
                </form>
              )}

              {/* Review Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {propertyReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E8E6E1] bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <SafeImage
                            src={rev.guestAvatar}
                            alt={rev.guestName}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                          <div>
                            <p className="text-sm font-semibold text-[#252525]">
                              {rev.guestName}
                            </p>
                            <p className="text-xs text-[#777777]">
                              {rev.createdAt}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold">
                            <Star className="h-3 w-3 fill-[#E99B5B] text-[#E99B5B]" />
                            {rev.overallRating}
                          </span>
                          <button
                            type="button"
                            title="Report review"
                            onClick={async () => {
                              await reportReview(
                                rev.id,
                                "Flagged by viewer for admin check"
                              );
                              toast.info("Review flagged for admin moderation.");
                            }}
                            className="text-[#777777] hover:text-red-600"
                          >
                            <Flag className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#252525]/90">
                        {rev.comment}
                      </p>

                      {rev.hostResponse && (
                        <div className="mt-3 rounded-xl bg-[#FAF9F6] p-3 text-xs">
                          <p className="font-semibold text-[#174C3C]">
                            Response from host · {rev.hostResponse.respondedAt}
                          </p>
                          <p className="mt-1 text-[#252525]/85">
                            {rev.hostResponse.text}
                          </p>
                        </div>
                      )}
                    </div>

                    {user?.id === property.hostId && !rev.hostResponse && (
                      <div className="mt-3 pt-3 border-t border-[#E8E6E1]">
                        {replyingReviewId === rev.id ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Write host reply..."
                              className="flex-1 rounded-lg border border-[#E8E6E1] px-3 py-1.5 text-xs focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                if (!replyText.trim()) return;
                                await respondToReview(rev.id, replyText);
                                setReplyText("");
                                setReplyingReviewId(null);
                                toast.success("Host response posted");
                              }}
                              className="rounded-lg bg-[#174C3C] px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Reply
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReplyingReviewId(rev.id)}
                            className="text-xs font-semibold text-[#174C3C] hover:underline"
                          >
                            Respond as host
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT STICKY BOOKING CARD */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 rounded-3xl border border-[#E8E6E1] bg-white p-6 shadow-xl">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-bold text-[#252525]">
                    {formatCurrency(property.pricePerNight)}
                  </span>
                  <span className="text-sm text-[#777777]"> / night</span>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#174C3C]">
                  {property.instantBook ? (
                    <>
                      <Zap className="h-3.5 w-3.5 text-[#E99B5B]" />
                      Instant Book
                    </>
                  ) : (
                    "Request to Book"
                  )}
                </span>
              </div>

              {property.weekendPrice > property.pricePerNight && (
                <p className="mt-1 text-xs text-[#777777]">
                  Weekend rate: {formatCurrency(property.weekendPrice)}/night
                  {property.seasonalMultiplier
                    ? ` · Peak season +${Math.round((property.seasonalMultiplier - 1) * 100)}%`
                    : ""}
                </p>
              )}

              {/* Date Inputs */}
              <div className="mt-5 overflow-hidden rounded-2xl border border-[#E8E6E1]">
                <div className="grid grid-cols-2 divide-x divide-[#E8E6E1]">
                  <div className="p-3">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]">
                      Check-in
                    </label>
                    <input
                      type="date"
                      value={checkIn}
                      min={format(startOfToday(), "yyyy-MM-dd")}
                      onChange={(e) => setCheckIn(e.target.value)}
                      className="mt-1 w-full text-xs font-medium text-[#252525] focus:outline-none"
                    />
                  </div>
                  <div className="p-3">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]">
                      Check-out
                    </label>
                    <input
                      type="date"
                      value={checkOut}
                      min={checkIn || format(startOfToday(), "yyyy-MM-dd")}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="mt-1 w-full text-xs font-medium text-[#252525] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="border-t border-[#E8E6E1] p-3">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]">
                    Guests (max {property.maxGuests})
                  </label>
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span>
                      {guests.adults} adults, {guests.children} children
                      {guests.pets > 0 ? `, ${guests.pets} pets` : ""}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setGuests((g) => ({
                            ...g,
                            adults: Math.max(1, g.adults - 1),
                          }))
                        }
                        className="h-6 w-6 rounded-full border border-[#E8E6E1] font-bold"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setGuests((g) => ({
                            ...g,
                            adults: Math.min(
                              property.maxGuests - g.children,
                              g.adults + 1
                            ),
                          }))
                        }
                        className="h-6 w-6 rounded-full border border-[#E8E6E1] font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Availability Feedback */}
              {checkIn && checkOut && !availabilityCheck.available && (
                <div className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  {availabilityCheck.reason}
                </div>
              )}

              <button
                type="button"
                onClick={handleReserve}
                className="mt-5 w-full rounded-xl bg-[#174C3C] py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#113a2e] active:scale-[0.99]"
              >
                {property.instantBook ? "Reserve Now" : "Request to Book"}
              </button>

              <p className="mt-2.5 text-center text-xs text-[#777777]">
                Frontend simulation — no real charge applied
              </p>

              {/* Dynamic Breakdown */}
              {breakdown.nights > 0 && (
                <div className="mt-5 space-y-2.5 border-t border-[#E8E6E1] pt-4 text-sm">
                  <div className="flex justify-between text-[#252525]/85">
                    <span>
                      {formatCurrency(property.pricePerNight)} ×{" "}
                      {breakdown.nights} nights
                    </span>
                    <span>{formatCurrency(breakdown.baseNightlyTotal)}</span>
                  </div>
                  {breakdown.weekendSurcharge > 0 && (
                    <div className="flex justify-between text-[#252525]/85">
                      <span>
                        Weekend rate ({breakdown.weekendNights} Fri/Sat)
                      </span>
                      <span>
                        +{formatCurrency(breakdown.weekendSurcharge)}
                      </span>
                    </div>
                  )}
                  {breakdown.seasonalAdjustment > 0 && (
                    <div className="flex justify-between text-[#252525]/85">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-[#E99B5B]" />
                        Peak season adjustment
                      </span>
                      <span>
                        +{formatCurrency(breakdown.seasonalAdjustment)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#252525]/85">
                    <span>Cleaning fee</span>
                    <span>{formatCurrency(breakdown.cleaningFee)}</span>
                  </div>
                  <div className="flex justify-between text-[#252525]/85">
                    <span>
                      StayScape service fee ({platformSettings.serviceFeePercent}
                      %)
                    </span>
                    <span>{formatCurrency(breakdown.serviceFee)}</span>
                  </div>
                  <div className="flex justify-between text-[#252525]/85">
                    <span>Taxes ({platformSettings.taxPercent}%)</span>
                    <span>{formatCurrency(breakdown.taxes)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#E8E6E1] pt-3 text-base font-bold text-[#252525]">
                    <span>Total</span>
                    <span>{formatCurrency(breakdown.total)}</span>
                  </div>
                </div>
              )}

              {!checkIn && (
                <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#FAF9F6] p-3 text-xs text-[#777777]">
                  <Calendar className="h-4 w-4 text-[#174C3C]" />
                  Pick dates on the calendar to calculate exact total
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SIMILAR PROPERTIES */}
        {similarProperties.length > 0 && (
          <section className="mt-16 border-t border-[#E8E6E1] pt-12">
            <h3 className="font-serif text-2xl font-semibold text-[#252525] mb-6">
              Similar Stays You Might Love
            </h3>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {similarProperties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* FULLSCREEN IMAGE VIEWER MODAL */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white">
          <div className="flex items-center justify-between px-6 py-4">
            <span className="text-sm font-medium">
              {galleryIndex + 1} / {allImages.length} · {property.title}
            </span>
            <button
              type="button"
              onClick={() => setGalleryOpen(false)}
              className="rounded-full bg-white/10 p-2 hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4">
            <button
              type="button"
              onClick={() =>
                setGalleryIndex(
                  (i) => (i - 1 + allImages.length) % allImages.length
                )
              }
              className="absolute left-4 z-10 rounded-full bg-white/15 p-3 hover:bg-white/25"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <SafeImage
              src={allImages[galleryIndex]}
              alt={`${property.title} photo ${galleryIndex + 1}`}
              className="max-h-[78vh] max-w-[90vw] rounded-2xl object-contain"
            />
            <button
              type="button"
              onClick={() =>
                setGalleryIndex((i) => (i + 1) % allImages.length)
              }
              className="absolute right-4 z-10 rounded-full bg-white/15 p-3 hover:bg-white/25"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
          <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4">
            {allImages.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setGalleryIndex(i)}
                className={`h-14 w-20 overflow-hidden rounded-lg border-2 transition ${
                  i === galleryIndex ? "border-[#E99B5B]" : "border-transparent opacity-60"
                }`}
              >
                <SafeImage
                  src={img}
                  alt={`Preview ${i + 1}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ALL AMENITIES MODAL */}
      <Modal
        isOpen={amenitiesModalOpen}
        onClose={() => setAmenitiesModalOpen(false)}
        title="All Amenities"
        subtitle={property.title}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-6">
          {AMENITY_GROUPS.map((group) => {
            const matched = group.items.filter((item) =>
              property.amenities.includes(item)
            );
            if (matched.length === 0) return null;
            return (
              <div key={group.group}>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#174C3C]">
                  {group.group}
                </h4>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {matched.map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2.5 rounded-xl bg-[#FAF9F6] px-3 py-2 text-sm text-[#252525]"
                    >
                      <Check className="h-4 w-4 text-[#174C3C]" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* CONTACT HOST MODAL */}
      <Modal
        isOpen={contactOpen}
        onClose={() => setContactOpen(false)}
        title={`Message ${host?.name || "Host"}`}
        subtitle={`Inquiring about ${property.title}`}
      >
        <form onSubmit={handleSendHostMessage} className="space-y-4">
          {checkIn && checkOut && (
            <div className="rounded-xl bg-[#FAF9F6] p-3 text-xs text-[#777777]">
              Selected dates: {formatDateCompact(checkIn)} –{" "}
              {formatDateCompact(checkOut)} ({guests.adults + guests.children}{" "}
              guests)
            </div>
          )}
          <textarea
            rows={4}
            required
            value={contactMsg}
            onChange={(e) => setContactMsg(e.target.value)}
            placeholder="Ask about early check-in, airport transfers, workspace speeds, or local tips..."
            className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] p-3 text-sm focus:border-[#174C3C] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              className="rounded-xl border border-[#E8E6E1] px-4 py-2 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
            >
              <Send className="h-3.5 w-3.5" />
              Send Message
            </button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}

export default function PropertyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F6] p-8">
          <div className="mx-auto max-w-7xl h-96 animate-pulse rounded-3xl bg-[#E8E6E1]" />
        </div>
      }
    >
      <PropertyDetailsContent />
    </Suspense>
  );
}
