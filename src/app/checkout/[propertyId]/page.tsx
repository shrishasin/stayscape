"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  CheckCircle2,
  ShieldCheck,
  Star,
  Tag,
  ArrowLeft,
  Download,
  Sparkles,
  AlertCircle,
  X,
  CalendarCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/navigation/Navbar";
import { Footer } from "@/components/navigation/Footer";
import { SafeImage } from "@/components/common/SafeImage";
import { useStayScapeStore } from "@/store/useStayScapeStore";
import { useCurrentUser } from "@/hooks/useAuth";
import { Booking, Coupon } from "@/types";
import {
  calculatePriceBreakdown,
  downloadTextFile,
  isDateRangeAvailable,
} from "@/utils/booking";
import { formatCurrency, formatDateShort } from "@/utils/format";

function CheckoutContent() {
  const params = useParams<{ propertyId: string }>();
  const urlParams = useSearchParams();
  const propertyId = params.propertyId;

  const { user, hasHydrated } = useCurrentUser();
  const properties = useStayScapeStore((s) => s.properties);
  const bookings = useStayScapeStore((s) => s.bookings);
  const coupons = useStayScapeStore((s) => s.coupons);
  const platformSettings = useStayScapeStore((s) => s.platformSettings);
  const createBooking = useStayScapeStore((s) => s.createBooking);

  const property = properties.find((p) => p.id === propertyId);

  const defaultIn = urlParams.get("checkIn") || "2026-12-12";
  const defaultOut = urlParams.get("checkOut") || "2026-12-15";

  const [checkIn, setCheckIn] = useState(defaultIn);
  const [checkOut, setCheckOut] = useState(defaultOut);
  const [adults, setAdults] = useState(
    Math.max(1, Number(urlParams.get("adults")) || 2)
  );
  const [children, setChildren] = useState(
    Math.max(0, Number(urlParams.get("children")) || 0)
  );
  const [infants] = useState(Math.max(0, Number(urlParams.get("infants")) || 0));
  const [pets] = useState(Math.max(0, Number(urlParams.get("pets")) || 0));

  const [specialRequests, setSpecialRequests] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [redeemPoints, setRedeemPoints] = useState(false);

  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(
    null
  );

  const avail = useMemo(() => {
    if (!property) return { available: false, reason: "Property not found" };
    return isDateRangeAvailable(property, bookings, checkIn, checkOut);
  }, [property, bookings, checkIn, checkOut]);

  const pointsValue =
    user && redeemPoints ? Math.min(user.rewardPoints, 1500) : 0;

  const breakdown = useMemo(() => {
    if (!property) return null;
    return calculatePriceBreakdown(
      property,
      checkIn,
      checkOut,
      appliedCoupon,
      platformSettings.serviceFeePercent,
      platformSettings.taxPercent,
      pointsValue
    );
  }, [
    property,
    checkIn,
    checkOut,
    appliedCoupon,
    platformSettings,
    pointsValue,
  ]);

  if (!hasHydrated) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] p-8">
        <div className="mx-auto max-w-5xl h-96 animate-pulse rounded-3xl bg-[#E8E6E1]" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
        <Navbar />
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <h1 className="font-serif text-3xl font-semibold">
            Property not found
          </h1>
          <Link
            href="/explore"
            className="mt-4 rounded-xl bg-[#174C3C] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Back to Explore
          </Link>
        </div>
      </div>
    );
  }

  const handleApplyCoupon = (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    setCouponError("");
    if (!code) {
      setCouponError("Enter a coupon code.");
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!found) {
      setAppliedCoupon(null);
      setCouponError(`Coupon "${code}" is invalid or expired.`);
      return;
    }
    if (breakdown && breakdown.subtotal < found.minSpend) {
      setAppliedCoupon(null);
      setCouponError(
        `${found.code} requires a minimum stay subtotal of ${formatCurrency(found.minSpend)}.`
      );
      return;
    }
    setAppliedCoupon(found);
    setCouponInput(found.code);
    toast.success(`Coupon ${found.code} applied!`);
  };

  const handleDownloadSummary = (booking: Booking) => {
    const text = [
      "STAYSCAPE RESERVATION SUMMARY",
      "====================================================",
      `Reservation ID: ${booking.id}`,
      `Status:         ${booking.status.toUpperCase()}`,
      `Property:       ${property.title}`,
      `Location:       ${property.location.address}, ${property.location.city}`,
      `Guest:          ${user?.name || "Guest"} (${user?.email || ""})`,
      `Check-in:       ${formatDateShort(booking.checkIn)} (${property.checkInTime})`,
      `Check-out:      ${formatDateShort(booking.checkOut)} (${property.checkOutTime})`,
      `Nights:         ${booking.nights}`,
      `Guests:         ${booking.guests.adults} adults, ${booking.guests.children} children`,
      "----------------------------------------------------",
      `Stay Subtotal:  ${formatCurrency(booking.priceBreakdown.subtotal)}`,
      `Cleaning Fee:   ${formatCurrency(booking.priceBreakdown.cleaningFee)}`,
      `Service Fee:    ${formatCurrency(booking.priceBreakdown.serviceFee)}`,
      `Taxes:          ${formatCurrency(booking.priceBreakdown.taxes)}`,
      `Discount:       -${formatCurrency(booking.priceBreakdown.discount)}`,
      `ESTIMATED TOTAL:${formatCurrency(booking.priceBreakdown.total)}`,
      "====================================================",
      "Reservation managed on StayScape (pay directly upon arrival / host arrangement).",
    ].join("\n");

    downloadTextFile(`StayScape-Reservation-${booking.id}.txt`, text);
    toast.success("Reservation summary downloaded");
  };

  const handleConfirmBooking = async () => {
    if (!user) {
      toast.error("Please sign in first to submit a reservation.");
      return;
    }
    if (!acceptedTerms) {
      toast.error("Please accept the house rules & cancellation policy.");
      return;
    }
    if (!avail.available) {
      toast.error(avail.reason || "Selected dates are unavailable.");
      return;
    }

    setSubmitting(true);
    const res = await createBooking({
      propertyId: property.id,
      checkIn,
      checkOut,
      guests: { adults, children, infants, pets },
      couponCode: appliedCoupon?.code,
      specialRequests,
      redeemPoints: pointsValue,
    });
    setSubmitting(false);

    if (!res.success || !res.booking) {
      toast.error(res.error || "Reservation failed.");
      return;
    }

    setConfirmedBooking(res.booking);
    toast.success(
      res.booking.status === "confirmed"
        ? `Reservation ${res.booking.id} confirmed!`
        : `Reservation request ${res.booking.id} sent to host!`
    );
  };

  if (confirmedBooking) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
        <Navbar />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6">
          <div className="rounded-3xl border border-[#E8E6E1] bg-white p-8 shadow-sm text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="mt-4 inline-block rounded-full bg-[#174C3C]/10 px-3 py-1 text-xs font-semibold text-[#174C3C]">
              Reservation ID: {confirmedBooking.id}
            </span>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#252525]">
              {confirmedBooking.status === "confirmed"
                ? "Your reservation is confirmed!"
                : "Reservation request submitted!"}
            </h1>
            <p className="mt-2 text-sm text-[#777777]">
              {confirmedBooking.status === "confirmed"
                ? "Your stay dates are locked in PostgreSQL and visible across Guest & Host dashboards."
                : "Your host has been notified and can approve or decline your request within 24 hours."}
            </p>

            <div className="mt-8 rounded-2xl border border-[#E8E6E1] bg-[#FAF9F6] p-5 text-left flex flex-col sm:flex-row gap-4 items-center">
              <SafeImage
                src={property.coverImage}
                alt={property.title}
                className="h-24 w-32 rounded-xl object-cover shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <h3 className="font-semibold text-[#252525] truncate">
                  {property.title}
                </h3>
                <p className="text-xs text-[#777777]">
                  {property.location.city}, {property.location.country}
                </p>
                <p className="text-xs font-medium text-[#252525]">
                  {formatDateShort(confirmedBooking.checkIn)} →{" "}
                  {formatDateShort(confirmedBooking.checkOut)} (
                  {confirmedBooking.nights} nights)
                </p>
                <p className="text-sm font-bold text-[#174C3C]">
                  Estimated Stay Total:{" "}
                  {formatCurrency(confirmedBooking.priceBreakdown.total)}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleDownloadSummary(confirmedBooking)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E8E6E1] bg-white px-5 py-2.5 text-sm font-semibold text-[#252525] hover:bg-[#FAF9F6]"
              >
                <Download className="h-4 w-4" />
                Download Summary
              </button>
              <Link
                href="/account?tab=trips"
                className="rounded-xl bg-[#174C3C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#113a2e]"
              >
                View in My Trips
              </Link>
              <Link
                href="/explore"
                className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#777777] hover:text-[#252525]"
              >
                Explore more stays
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6]">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href={`/property/${property.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174C3C] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {property.title}
        </Link>

        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#252525]">
          {property.instantBook
            ? "Confirm Your Reservation"
            : "Request to Book"}
        </h1>
        <p className="mt-1 text-sm text-[#777777]">
          StayScape handles reservation requests directly with hosts — no online
          payment is charged.
        </p>

        {!user && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E99B5B]/40 bg-[#E99B5B]/10 p-4">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-[#E99B5B]" />
              <div>
                <p className="text-sm font-semibold text-[#252525]">
                  Sign in required to submit a reservation
                </p>
                <p className="text-xs text-[#777777]">
                  Sign in with our seeded Demo Guest account or your own
                  credentials.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await signIn("credentials", {
                    email: "guest@stayscape.demo",
                    password: "Guest123!",
                    redirect: false,
                  });
                  toast.success("Signed in as Demo Guest!");
                }}
                className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
              >
                1-Click Demo Guest
              </button>
              <Link
                href="/login"
                className="rounded-xl border border-[#E8E6E1] bg-white px-4 py-2 text-xs font-semibold text-[#252525]"
              >
                Login Page
              </Link>
            </div>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT RESERVATION STEPS */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-2xl border border-[#E8E6E1] bg-white p-6 space-y-4">
              <h2 className="text-lg font-semibold text-[#252525]">
                1. Your trip dates & guests
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    Check-in
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    min="2026-12-04"
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    Check-out
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    Adults
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={property.maxGuests}
                    value={adults}
                    onChange={(e) =>
                      setAdults(
                        Math.max(
                          1,
                          Math.min(property.maxGuests, Number(e.target.value))
                        )
                      )
                    }
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#777777] mb-1">
                    Children
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, property.maxGuests - adults)}
                    value={children}
                    onChange={(e) =>
                      setChildren(Math.max(0, Number(e.target.value)))
                    }
                    className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              {!avail.available && (
                <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {avail.reason}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#E8E6E1] bg-white p-6 space-y-4">
              <h2 className="text-lg font-semibold text-[#252525]">
                2. Note for your host
              </h2>
              {user && (
                <div className="rounded-xl bg-[#FAF9F6] p-3 text-xs text-[#777777]">
                  Reserving as <strong className="text-[#252525]">{user.name}</strong> ({user.email})
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#777777] mb-1">
                  Special requests or arrival time (optional)
                </label>
                <textarea
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Share estimated arrival time, travel purpose, or questions for the host..."
                  className="w-full rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-sm"
                />
              </div>
            </section>

            <section className="rounded-2xl border border-[#E8E6E1] bg-white p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CalendarCheck className="h-5 w-5 text-[#174C3C] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[#252525]">
                    Reservation Policy & Approval Workflow
                  </h3>
                  <p className="mt-1 text-xs text-[#777777]">
                    {property.instantBook
                      ? "Instant Book is enabled: your dates are immediately locked upon submission."
                      : "Pending reservation requests hold your dates for 24 hours while the host reviews and approves."}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-[#E8E6E1] pt-4">
                <ShieldCheck className="h-5 w-5 text-[#174C3C] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[#252525]">
                    {property.cancellationPolicy} Cancellation Policy
                  </h3>
                  <p className="mt-1 text-xs text-[#777777]">
                    {property.cancellationPolicy === "Flexible"
                      ? "Free cancellation up to 24 hours before check-in."
                      : property.cancellationPolicy === "Moderate"
                        ? "Free cancellation up to 5 days before check-in."
                        : "Strict cancellation terms apply within 7 days of check-in."}
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-2.5 border-t border-[#E8E6E1] pt-4 text-xs text-[#252525]">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#174C3C]"
                />
                <span>
                  I agree to the house rules, cancellation policy, and StayScape
                  reservation terms.
                </span>
              </label>

              <button
                type="button"
                onClick={handleConfirmBooking}
                disabled={!avail.available || !user || !acceptedTerms || submitting}
                className="w-full rounded-xl bg-[#174C3C] py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#113a2e] disabled:opacity-50"
              >
                {submitting
                  ? "Locking dates..."
                  : property.instantBook
                    ? `Confirm Reservation (${breakdown ? formatCurrency(breakdown.total) : ""})`
                    : `Send Reservation Request (${breakdown ? formatCurrency(breakdown.total) : ""})`}
              </button>
            </section>
          </div>

          {/* RIGHT SUMMARY CARD */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-3xl border border-[#E8E6E1] bg-white p-6 shadow-sm space-y-5">
              <div className="flex gap-4 border-b border-[#E8E6E1] pb-5">
                <SafeImage
                  src={property.coverImage}
                  alt={property.title}
                  className="h-24 w-28 shrink-0 rounded-2xl object-cover"
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#777777]">
                    {property.propertyType} in {property.location.city}
                  </p>
                  <h3 className="mt-0.5 font-semibold text-[#252525] line-clamp-2">
                    {property.title}
                  </h3>
                  <div className="mt-1.5 flex items-center gap-1 text-xs font-medium">
                    <Star className="h-3.5 w-3.5 fill-[#E99B5B] text-[#E99B5B]" />
                    <span>{property.rating.toFixed(2)}</span>
                    <span className="text-[#777777]">
                      ({property.reviewCount} reviews)
                    </span>
                  </div>
                </div>
              </div>

              {/* Coupon Box */}
              <div className="space-y-2 border-b border-[#E8E6E1] pb-5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#252525]">
                  <Tag className="h-3.5 w-3.5 text-[#174C3C]" />
                  Promo / Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="e.g. STAY15 or WELCOME1000"
                    className="flex-1 rounded-xl border border-[#E8E6E1] bg-[#FAF9F6] px-3 py-2 text-xs uppercase focus:border-[#174C3C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="rounded-xl bg-[#174C3C] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Apply
                  </button>
                </div>
                {couponError && (
                  <p className="text-xs text-red-600">{couponError}</p>
                )}
                {appliedCoupon && (
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    <span>
                      Applied <strong>{appliedCoupon.code}</strong>:{" "}
                      {appliedCoupon.description}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput("");
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {coupons.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => handleApplyCoupon(c.code)}
                      className="rounded-md border border-[#E8E6E1] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#174C3C] hover:border-[#174C3C]"
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              </div>

              {user && user.rewardPoints >= 250 && (
                <div className="flex items-center justify-between rounded-2xl border border-[#E8E6E1] bg-[#FAF9F6] p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-4.5 w-4.5 text-[#E99B5B]" />
                    <div>
                      <p className="text-xs font-semibold text-[#252525]">
                        Apply StayScape Points
                      </p>
                      <p className="text-[11px] text-[#777777]">
                        Balance: {user.rewardPoints} pts
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={redeemPoints}
                    onChange={(e) => setRedeemPoints(e.target.checked)}
                    className="h-4 w-4 accent-[#174C3C]"
                  />
                </div>
              )}

              {breakdown && (
                <div className="space-y-2.5 text-sm">
                  <h4 className="font-semibold text-[#252525]">
                    Estimated stay breakdown
                  </h4>
                  <div className="flex justify-between text-[#777777]">
                    <span>
                      {formatCurrency(property.pricePerNight)} ×{" "}
                      {breakdown.nights} nights
                    </span>
                    <span className="text-[#252525]">
                      {formatCurrency(breakdown.baseNightlyTotal)}
                    </span>
                  </div>
                  {breakdown.weekendSurcharge > 0 && (
                    <div className="flex justify-between text-[#777777]">
                      <span>
                        Weekend pricing ({breakdown.weekendNights} nights)
                      </span>
                      <span className="text-[#252525]">
                        +{formatCurrency(breakdown.weekendSurcharge)}
                      </span>
                    </div>
                  )}
                  {breakdown.seasonalAdjustment > 0 && (
                    <div className="flex justify-between text-[#777777]">
                      <span>Peak seasonal adjustment</span>
                      <span className="text-[#252525]">
                        +{formatCurrency(breakdown.seasonalAdjustment)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#777777]">
                    <span>Cleaning fee</span>
                    <span className="text-[#252525]">
                      {formatCurrency(breakdown.cleaningFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#777777]">
                    <span>Service fee</span>
                    <span className="text-[#252525]">
                      {formatCurrency(breakdown.serviceFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#777777]">
                    <span>Taxes</span>
                    <span className="text-[#252525]">
                      {formatCurrency(breakdown.taxes)}
                    </span>
                  </div>
                  {breakdown.discount > 0 && (
                    <div className="flex justify-between font-medium text-emerald-700">
                      <span>Discounts & points</span>
                      <span>-{formatCurrency(breakdown.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#E8E6E1] pt-3 text-base font-bold text-[#252525]">
                    <span>Estimated Total (INR)</span>
                    <span>{formatCurrency(breakdown.total)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F6] p-8">
          <div className="mx-auto max-w-5xl h-96 animate-pulse rounded-3xl bg-[#E8E6E1]" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
