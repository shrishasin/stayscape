import { addDays, eachDayOfInterval, format, getDay, getMonth, isBefore, parseISO, startOfDay } from "date-fns";
import {
  Booking,
  Coupon,
  PriceBreakdown,
  Property,
  PropertyFilters,
  SearchQuery,
} from "@/types";

/**
 * Generates an array of YYYY-MM-DD strings between checkIn (inclusive) and checkOut (exclusive).
 */
export function getStayDates(checkIn: string, checkOut: string): string[] {
  if (!checkIn || !checkOut) return [];
  const start = parseISO(checkIn);
  const end = parseISO(checkOut);
  if (!isBefore(start, end)) return [];
  const lastNight = addDays(end, -1);
  return eachDayOfInterval({ start, end: lastNight }).map((d) => format(d, "yyyy-MM-dd"));
}

/**
 * Returns all unavailable dates (blocked by host + booked by active/confirmed/pending bookings).
 */
export function getUnavailableDatesForProperty(
  property: Property,
  bookings: Booking[]
): Set<string> {
  const unavailable = new Set<string>(property.blockedDates);
  const activeBookings = bookings.filter(
    (b) => b.propertyId === property.id && (b.status === "confirmed" || b.status === "pending")
  );
  for (const booking of activeBookings) {
    const nights = getStayDates(booking.checkIn, booking.checkOut);
    for (const dateStr of nights) {
      unavailable.add(dateStr);
    }
  }
  return unavailable;
}

export function isDateRangeAvailable(
  property: Property,
  bookings: Booking[],
  checkIn: string,
  checkOut: string
): { available: boolean; reason?: string } {
  if (!checkIn || !checkOut) {
    return { available: false, reason: "Please select check-in and check-out dates." };
  }
  const start = startOfDay(parseISO(checkIn));
  const end = startOfDay(parseISO(checkOut));
  const today = startOfDay(new Date());

  if (isBefore(start, today)) {
    return { available: false, reason: "Check-in date cannot be in the past." };
  }
  if (!isBefore(start, end)) {
    return { available: false, reason: "Check-out must be after check-in." };
  }

  const stayDates = getStayDates(checkIn, checkOut);
  if (stayDates.length < property.minStay) {
    return {
      available: false,
      reason: `Minimum stay for this property is ${property.minStay} night${property.minStay > 1 ? "s" : ""}.`,
    };
  }
  if (stayDates.length > property.maxStay) {
    return {
      available: false,
      reason: `Maximum stay for this property is ${property.maxStay} nights.`,
    };
  }

  const unavailable = getUnavailableDatesForProperty(property, bookings);
  for (const dateStr of stayDates) {
    if (unavailable.has(dateStr)) {
      return {
        available: false,
        reason: `Selected range includes unavailable date (${dateStr}).`,
      };
    }
  }

  return { available: true };
}

/**
 * Dynamic pricing calculator supporting weekday, weekend (Fri/Sat), seasonal, and special date overrides.
 */
export function getNightlyRateForDate(property: Property, dateStr: string): {
  rate: number;
  isWeekend: boolean;
  isSeasonal: boolean;
  isSpecial: boolean;
} {
  const date = parseISO(dateStr);
  const day = getDay(date); // 5 = Fri, 6 = Sat
  const isWeekend = day === 5 || day === 6;
  const month = getMonth(date); // Peak holiday months: Dec(11), Jan(0), May(4)
  const isSeasonal = month === 11 || month === 0 || month === 4;

  if (property.specialDates && property.specialDates[dateStr] !== undefined) {
    return {
      rate: property.specialDates[dateStr],
      isWeekend,
      isSeasonal,
      isSpecial: true,
    };
  }

  let rate = isWeekend ? property.weekendPrice : property.pricePerNight;
  if (isSeasonal && property.seasonalMultiplier && property.seasonalMultiplier > 1) {
    rate = Math.round(rate * property.seasonalMultiplier);
  }

  return { rate, isWeekend, isSeasonal, isSpecial: false };
}

export function calculatePriceBreakdown(
  property: Property,
  checkIn: string,
  checkOut: string,
  coupon?: Coupon | null,
  serviceFeePercent = 10,
  taxPercent = 12,
  redeemedPointsDiscount = 0
): PriceBreakdown {
  const stayDates = getStayDates(checkIn, checkOut);
  const nights = stayDates.length;

  if (nights === 0) {
    return {
      nights: 0,
      weekdayNights: 0,
      weekendNights: 0,
      baseNightlyTotal: 0,
      weekendSurcharge: 0,
      seasonalAdjustment: 0,
      subtotal: 0,
      cleaningFee: 0,
      serviceFee: 0,
      taxes: 0,
      discount: 0,
      total: 0,
    };
  }

  let weekdayNights = 0;
  let weekendNights = 0;
  let baseNightlyTotal = 0;
  let weekendSurcharge = 0;
  let seasonalAdjustment = 0;

  for (const dateStr of stayDates) {
    const info = getNightlyRateForDate(property, dateStr);
    baseNightlyTotal += property.pricePerNight;

    if (info.isWeekend) {
      weekendNights += 1;
      weekendSurcharge += Math.max(0, property.weekendPrice - property.pricePerNight);
    } else {
      weekdayNights += 1;
    }

    const expectedWithoutSeasonal = info.isWeekend ? property.weekendPrice : property.pricePerNight;
    if (info.rate > expectedWithoutSeasonal) {
      seasonalAdjustment += info.rate - expectedWithoutSeasonal;
    }
  }

  const subtotal = baseNightlyTotal + weekendSurcharge + seasonalAdjustment;
  const cleaningFee = property.cleaningFee;
  const serviceFee = Math.round((subtotal * serviceFeePercent) / 100);
  const preDiscount = subtotal + cleaningFee + serviceFee;

  let discount = redeemedPointsDiscount;
  if (coupon && coupon.active && subtotal >= coupon.minSpend) {
    if (coupon.discountType === "percent") {
      let couponVal = Math.round((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount) {
        couponVal = Math.min(couponVal, coupon.maxDiscount);
      }
      discount += couponVal;
    } else {
      discount += coupon.value;
    }
  }

  discount = Math.min(discount, subtotal);
  const taxableAmount = Math.max(0, preDiscount - discount);
  const taxes = Math.round((taxableAmount * taxPercent) / 100);
  const total = Math.max(0, taxableAmount + taxes);

  return {
    nights,
    weekdayNights,
    weekendNights,
    baseNightlyTotal,
    weekendSurcharge,
    seasonalAdjustment,
    subtotal,
    cleaningFee,
    serviceFee,
    taxes,
    discount,
    total,
  };
}

export function filterAndSortProperties(
  properties: Property[],
  bookings: Booking[],
  search: SearchQuery,
  filters: PropertyFilters,
  includeNonApproved = false
): Property[] {
  const totalGuests = search.guests.adults + search.guests.children;

  const filtered = properties.filter((p) => {
    if (!includeNonApproved && p.status !== "approved") return false;

    // Destination matching
    if (search.destination.trim()) {
      const q = search.destination.trim().toLowerCase();
      const hay = `${p.location.city} ${p.location.state} ${p.location.country} ${p.title}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    // Guest capacity
    const minCap = Math.max(totalGuests, filters.guestCapacity);
    if (p.maxGuests < minCap) return false;

    // Pets
    if (search.guests.pets > 0 && !p.amenities.includes("Pet-friendly")) {
      return false;
    }

    // Date availability if exact dates selected and not flexible
    if (!search.flexibleDates && search.checkIn && search.checkOut) {
      const avail = isDateRangeAvailable(p, bookings, search.checkIn, search.checkOut);
      if (!avail.available) return false;
    }

    // Category
    if (filters.category && p.category !== filters.category) return false;

    // Collection
    if (filters.collection && !p.collections.includes(filters.collection)) return false;

    // Price range
    if (p.pricePerNight < filters.minPrice || p.pricePerNight > filters.maxPrice) return false;

    // Property types
    if (filters.propertyTypes.length > 0 && !filters.propertyTypes.includes(p.propertyType)) {
      return false;
    }

    // Min rating
    if (filters.minRating > 0 && p.rating < filters.minRating) return false;

    // Rooms
    if (filters.bedrooms > 0 && p.bedrooms < filters.bedrooms) return false;
    if (filters.beds > 0 && p.beds < filters.beds) return false;
    if (filters.bathrooms > 0 && p.bathrooms < filters.bathrooms) return false;

    // Instant book
    if (filters.instantBook && !p.instantBook) return false;

    // Amenities (all selected must be present)
    if (filters.amenities.length > 0) {
      for (const am of filters.amenities) {
        if (!p.amenities.includes(am)) return false;
      }
    }

    return true;
  });

  // Sort
  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case "price_asc":
        return a.pricePerNight - b.pricePerNight;
      case "price_desc":
        return b.pricePerNight - a.pricePerNight;
      case "rating_desc":
        return b.rating - a.rating || b.reviewCount - a.reviewCount;
      case "reviews_desc":
        return b.reviewCount - a.reviewCount;
      case "recommended":
      default:
        return (
          (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) ||
          b.rating * Math.log10(b.reviewCount + 10) - a.rating * Math.log10(a.reviewCount + 10)
        );
    }
  });
}

export function downloadTextFile(filename: string, content: string, mimeType = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
