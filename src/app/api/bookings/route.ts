import { NextResponse } from "next/server";
import { addHours, isBefore, parseISO, startOfDay } from "date-fns";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeBooking } from "@/lib/serializers";
import { calculatePriceBreakdown } from "@/utils/booking";
import type { Coupon, Property } from "@/types";

const createBookingSchema = z.object({
  propertyId: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.object({
    adults: z.number().int().min(1),
    children: z.number().int().min(0).default(0),
    infants: z.number().int().min(0).default(0),
    pets: z.number().int().min(0).default(0),
  }),
  couponCode: z.string().optional(),
  specialRequests: z.string().max(1000).optional(),
  redeemPoints: z.number().int().min(0).optional().default(0),
});

export async function GET() {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  const bookings =
    user.role === "ADMIN"
      ? await prisma.booking.findMany({ orderBy: { createdAt: "desc" } })
      : user.role === "HOST"
        ? await prisma.booking.findMany({
            where: {
              OR: [{ hostId: user.id }, { guestId: user.id }],
            },
            orderBy: { createdAt: "desc" },
          })
        : await prisma.booking.findMany({
            where: { guestId: user.id },
            orderBy: { createdAt: "desc" },
          });

  return NextResponse.json({ bookings: bookings.map(serializeBooking) });
}

export async function POST(req: Request) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reservation payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const checkInDate = startOfDay(parseISO(d.checkIn));
    const checkOutDate = startOfDay(parseISO(d.checkOut));
    const today = startOfDay(new Date());

    if (isBefore(checkInDate, today)) {
      return NextResponse.json(
        { error: "Check-in date cannot be in the past." },
        { status: 400 }
      );
    }
    if (!isBefore(checkInDate, checkOutDate)) {
      return NextResponse.json(
        { error: "Check-out date must be after check-in date." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(
      async (tx) => {
        const property = await tx.property.findUnique({
          where: { id: d.propertyId },
          include: {
            images: true,
            amenities: { include: { amenity: true } },
            blockedDates: true,
          },
        });

        if (!property || property.status !== "APPROVED") {
          return {
            statusCode: 404 as const,
            error: "Property is not available for reservation.",
          };
        }

        if (property.hostId === user.id) {
          return {
            statusCode: 400 as const,
            error: "Hosts cannot reserve their own property.",
          };
        }

        const totalGuests = d.guests.adults + d.guests.children;
        if (totalGuests > property.maxGuests) {
          return {
            statusCode: 400 as const,
            error: `Maximum guest capacity is ${property.maxGuests}.`,
          };
        }

        const now = new Date();
        // Expire stale pending reservations whose hold window has elapsed
        await tx.booking.updateMany({
          where: {
            propertyId: property.id,
            status: "PENDING",
            pendingExpiresAt: { lt: now },
          },
          data: {
            status: "CANCELLED",
            cancelledAt: now,
          },
        });

        // Check blocked dates
        const blockedConflict = await tx.blockedDate.findFirst({
          where: {
            propertyId: property.id,
            date: {
              gte: new Date(`${d.checkIn}T00:00:00.000Z`),
              lt: new Date(`${d.checkOut}T00:00:00.000Z`),
            },
          },
        });

        if (blockedConflict) {
          return {
            statusCode: 409 as const,
            error: `Selected range includes host-blocked date (${blockedConflict.date.toISOString().slice(0, 10)}).`,
          };
        }

        // Check overlapping CONFIRMED or active PENDING bookings
        const reqIn = new Date(`${d.checkIn}T00:00:00.000Z`);
        const reqOut = new Date(`${d.checkOut}T00:00:00.000Z`);
        const overlapping = await tx.booking.findFirst({
          where: {
            propertyId: property.id,
            status: { in: ["CONFIRMED", "PENDING"] },
            checkIn: { lt: reqOut },
            checkOut: { gt: reqIn },
          },
        });

        if (overlapping) {
          return {
            statusCode: 409 as const,
            error:
              overlapping.status === "CONFIRMED"
                ? "Those dates are already reserved by a confirmed booking."
                : "Those dates are temporarily held by an active pending reservation request.",
          };
        }

        const settings = await tx.platformSettings.findUnique({
          where: { id: "default" },
        });
        const couponRecord = d.couponCode
          ? await tx.coupon.findUnique({
              where: { code: d.couponCode.trim().toUpperCase() },
            })
          : null;

        const propShape: Property = {
          id: property.id,
          hostId: property.hostId,
          title: property.title,
          shortDescription: property.shortDescription,
          description: property.description,
          category: property.category as Property["category"],
          propertyType: property.propertyType as Property["propertyType"],
          structure: property.structure as Property["structure"],
          collections: property.collections as Property["collections"],
          location: {
            country: property.country,
            state: property.state,
            city: property.city,
            address: property.address,
            postalCode: property.postalCode,
            lat: property.lat,
            lng: property.lng,
            mapX: property.mapX,
            mapY: property.mapY,
          },
          images: property.images.map((i) => i.url),
          coverImage: property.coverImage,
          pricePerNight: property.pricePerNight,
          weekendPrice: property.weekendPrice,
          seasonalMultiplier: property.seasonalMultiplier ?? undefined,
          cleaningFee: property.cleaningFee,
          maxGuests: property.maxGuests,
          bedrooms: property.bedrooms,
          beds: property.beds,
          bathrooms: property.bathrooms,
          minStay: property.minStay,
          maxStay: property.maxStay,
          amenities: property.amenities.map((a) => a.amenity.name),
          instantBook: property.instantBook,
          cancellationPolicy: "Moderate",
          houseRules: property.houseRules,
          checkInTime: property.checkInTime,
          checkOutTime: property.checkOutTime,
          rating: property.rating,
          reviewCount: property.reviewCount,
          isFeatured: property.isFeatured,
          status: "approved",
          blockedDates: [],
          createdAt: property.createdAt.toISOString(),
        };

        const couponShape: Coupon | null =
          couponRecord && couponRecord.active
            ? {
                code: couponRecord.code,
                description: couponRecord.description,
                discountType:
                  couponRecord.discountType === "PERCENT" ? "percent" : "flat",
                value: couponRecord.value,
                minSpend: couponRecord.minSpend,
                maxDiscount: couponRecord.maxDiscount ?? undefined,
                active: couponRecord.active,
              }
            : null;

        const safePoints = Math.min(
          d.redeemPoints || 0,
          user.rewardPoints,
          1500
        );

        const breakdown = calculatePriceBreakdown(
          propShape,
          d.checkIn,
          d.checkOut,
          couponShape,
          settings?.serviceFeePercent ?? 10,
          settings?.taxPercent ?? 12,
          safePoints
        );

        if (breakdown.nights < property.minStay) {
          return {
            statusCode: 400 as const,
            error: `Minimum stay is ${property.minStay} night(s).`,
          };
        }
        if (breakdown.nights > property.maxStay) {
          return {
            statusCode: 400 as const,
            error: `Maximum stay is ${property.maxStay} nights.`,
          };
        }

        const isInstant = property.instantBook;
        const bookingCode = `BK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        const expiryHours = settings?.pendingExpiryHours ?? 24;

        const booking = await tx.booking.create({
          data: {
            bookingCode,
            propertyId: property.id,
            guestId: user.id,
            hostId: property.hostId,
            checkIn: reqIn,
            checkOut: reqOut,
            nights: breakdown.nights,
            adults: d.guests.adults,
            children: d.guests.children,
            infants: d.guests.infants,
            pets: d.guests.pets,
            baseNightlyTotal: breakdown.baseNightlyTotal,
            weekendSurcharge: breakdown.weekendSurcharge,
            seasonalAdjustment: breakdown.seasonalAdjustment,
            subtotal: breakdown.subtotal,
            cleaningFee: breakdown.cleaningFee,
            serviceFee: breakdown.serviceFee,
            taxes: breakdown.taxes,
            discount: breakdown.discount,
            totalAmount: breakdown.total,
            couponCode: couponShape?.code ?? null,
            status: isInstant ? "CONFIRMED" : "PENDING",
            pendingExpiresAt: isInstant ? null : addHours(now, expiryHours),
            specialRequests: d.specialRequests ?? null,
          },
        });

        const earnedPoints = Math.round(breakdown.subtotal * 0.02);
        await tx.user.update({
          where: { id: user.id },
          data: {
            rewardPoints: Math.max(
              0,
              user.rewardPoints - safePoints + earnedPoints
            ),
          },
        });

        await tx.notification.createMany({
          data: [
            {
              userId: user.id,
              type: isInstant ? "BOOKING_CONFIRMED" : "BOOKING_REQUEST",
              title: isInstant
                ? `Reservation confirmed: ${property.title}`
                : `Reservation request sent: ${property.title}`,
              message: `Booking ${bookingCode} for ${d.checkIn} to ${d.checkOut} (${breakdown.nights} nights).`,
              link: "/account?tab=trips",
            },
            {
              userId: property.hostId,
              type: isInstant ? "BOOKING_CONFIRMED" : "BOOKING_REQUEST",
              title: isInstant
                ? `New Instant Reservation (${bookingCode})`
                : `New Reservation Request (${bookingCode})`,
              message: `${user.name} requested ${property.title} (${d.checkIn} – ${d.checkOut}).`,
              link: "/host/bookings",
            },
          ],
        });

        return { statusCode: 201 as const, booking };
      },
      { isolationLevel: "Serializable" }
    );

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    return NextResponse.json(
      { booking: serializeBooking(result.booking) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/bookings error:", err);
    return NextResponse.json(
      { error: "Could not complete reservation request" },
      { status: 500 }
    );
  }
}
