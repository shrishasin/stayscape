import {
  PrismaClient,
  UserRole,
  UserStatus,
  HostVerificationStatus,
  PropertyStatus,
  CancellationPolicy,
  BookingStatus,
  NotificationType,
  CouponDiscountType,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { SEED_USERS } from "../src/data/users";
import { SEED_DESTINATIONS } from "../src/data/destinations";
import { SEED_PROPERTIES } from "../src/data/properties";
import {
  SEED_BOOKINGS,
  SEED_CONVERSATIONS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_REVIEWS,
} from "../src/data/bookingsAndReviews";
import { AMENITY_GROUPS, SEED_COUPONS } from "../src/data/amenities";

const prisma = new PrismaClient();

function mapRole(role: string): UserRole {
  if (role === "host") return UserRole.HOST;
  if (role === "admin") return UserRole.ADMIN;
  return UserRole.GUEST;
}

function mapUserStatus(status: string): UserStatus {
  return status === "suspended" ? UserStatus.SUSPENDED : UserStatus.ACTIVE;
}

function mapHostVerification(status?: string): HostVerificationStatus {
  if (status === "verified") return HostVerificationStatus.VERIFIED;
  if (status === "rejected") return HostVerificationStatus.REJECTED;
  return HostVerificationStatus.PENDING;
}

function mapPropertyStatus(status: string): PropertyStatus {
  switch (status) {
    case "approved":
      return PropertyStatus.APPROVED;
    case "rejected":
      return PropertyStatus.REJECTED;
    case "suspended":
      return PropertyStatus.SUSPENDED;
    case "inactive":
      return PropertyStatus.INACTIVE;
    default:
      return PropertyStatus.PENDING;
  }
}

function mapCancellationPolicy(policy: string): CancellationPolicy {
  if (policy === "Flexible") return CancellationPolicy.FLEXIBLE;
  if (policy === "Strict") return CancellationPolicy.STRICT;
  return CancellationPolicy.MODERATE;
}

function mapBookingStatus(status: string): BookingStatus {
  switch (status) {
    case "confirmed":
      return BookingStatus.CONFIRMED;
    case "completed":
      return BookingStatus.COMPLETED;
    case "cancelled":
      return BookingStatus.CANCELLED;
    default:
      return BookingStatus.PENDING;
  }
}

function mapNotificationType(type: string): NotificationType {
  switch (type) {
    case "booking_confirmed":
    case "payment_success":
      return NotificationType.BOOKING_CONFIRMED;
    case "booking_request":
      return NotificationType.BOOKING_REQUEST;
    case "booking_cancelled":
      return NotificationType.BOOKING_CANCELLED;
    case "new_message":
      return NotificationType.NEW_MESSAGE;
    case "review_received":
      return NotificationType.REVIEW_RECEIVED;
    case "property_approved":
      return NotificationType.PROPERTY_APPROVED;
    case "property_rejected":
      return NotificationType.PROPERTY_REJECTED;
    default:
      return NotificationType.BOOKING_REQUEST;
  }
}

async function main() {
  console.log("Seeding StayScape PostgreSQL database...");

  // 1. Platform Settings
  await prisma.platformSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      platformName: "StayScape",
      serviceFeePercent: 10,
      taxPercent: 12,
      pendingExpiryHours: 24,
      instantBookDefault: true,
      maintenanceMode: false,
      allowNewHostRegistrations: true,
    },
  });

  // 2. Destinations
  for (const dest of SEED_DESTINATIONS) {
    await prisma.destination.upsert({
      where: { id: dest.id },
      update: {
        name: dest.name,
        state: dest.state,
        country: dest.country,
        tagline: dest.tagline,
        image: dest.image,
        startingPrice: dest.startingPrice,
        mapX: dest.mapX,
        mapY: dest.mapY,
      },
      create: {
        id: dest.id,
        name: dest.name,
        state: dest.state,
        country: dest.country,
        tagline: dest.tagline,
        image: dest.image,
        startingPrice: dest.startingPrice,
        mapX: dest.mapX,
        mapY: dest.mapY,
      },
    });
  }

  // 3. Amenities (from AMENITY_GROUPS + any extra used on seed properties)
  const amenityGroupMap = new Map<string, string>();
  for (const grp of AMENITY_GROUPS) {
    for (const item of grp.items) {
      amenityGroupMap.set(item, grp.group);
    }
  }
  for (const prop of SEED_PROPERTIES) {
    for (const item of prop.amenities) {
      if (!amenityGroupMap.has(item)) {
        amenityGroupMap.set(item, "General");
      }
    }
  }

  const amenityIdByName = new Map<string, string>();
  for (const [name, groupName] of amenityGroupMap.entries()) {
    const amenity = await prisma.amenity.upsert({
      where: { name },
      update: { groupName },
      create: { name, groupName },
    });
    amenityIdByName.set(name, amenity.id);
  }

  // 4. Users & HostProfiles
  const hashedPasswords = new Map<string, string>();
  for (const u of SEED_USERS) {
    let hash = hashedPasswords.get(u.password);
    if (!hash) {
      hash = await bcrypt.hash(u.password, 10);
      hashedPasswords.set(u.password, hash);
    }

    await prisma.user.upsert({
      where: { id: u.id },
      update: {
        name: u.name,
        email: u.email.toLowerCase(),
        phone: u.phone,
        avatar: u.avatar,
        role: mapRole(u.role),
        status: mapUserStatus(u.status),
        address: u.address,
        about: u.about,
        rewardPoints: u.rewardPoints,
        referralCode: u.referralCode,
      },
      create: {
        id: u.id,
        name: u.name,
        email: u.email.toLowerCase(),
        passwordHash: hash,
        phone: u.phone,
        avatar: u.avatar,
        role: mapRole(u.role),
        status: mapUserStatus(u.status),
        address: u.address,
        about: u.about,
        rewardPoints: u.rewardPoints,
        referralCode: u.referralCode,
        joinedAt: new Date(u.joinedAt),
      },
    });

    if (u.role === "host") {
      await prisma.hostProfile.upsert({
        where: { userId: u.id },
        update: {
          isSuperhost: Boolean(u.isSuperhost),
          verificationStatus: mapHostVerification(u.hostVerificationStatus),
          hostingSince: u.hostingSince,
          responseRate: u.responseRate ?? 98,
          responseTime: u.responseTime ?? "Within 1 hour",
          bio: u.about,
        },
        create: {
          userId: u.id,
          isSuperhost: Boolean(u.isSuperhost),
          verificationStatus: mapHostVerification(u.hostVerificationStatus),
          hostingSince: u.hostingSince,
          responseRate: u.responseRate ?? 98,
          responseTime: u.responseTime ?? "Within 1 hour",
          bio: u.about,
        },
      });
    }
  }

  // 5. Properties, PropertyImages, PropertyAmenities, BlockedDates
  for (const prop of SEED_PROPERTIES) {
    await prisma.property.upsert({
      where: { id: prop.id },
      update: {
        title: prop.title,
        shortDescription: prop.shortDescription,
        description: prop.description,
        category: prop.category,
        propertyType: prop.propertyType,
        structure: prop.structure,
        collections: prop.collections,
        country: prop.location.country,
        state: prop.location.state,
        city: prop.location.city,
        address: prop.location.address,
        postalCode: prop.location.postalCode,
        lat: prop.location.lat,
        lng: prop.location.lng,
        mapX: prop.location.mapX,
        mapY: prop.location.mapY,
        coverImage: prop.coverImage,
        pricePerNight: prop.pricePerNight,
        weekendPrice: prop.weekendPrice,
        seasonalMultiplier: prop.seasonalMultiplier ?? null,
        cleaningFee: prop.cleaningFee,
        maxGuests: prop.maxGuests,
        bedrooms: prop.bedrooms,
        beds: prop.beds,
        bathrooms: prop.bathrooms,
        minStay: prop.minStay,
        maxStay: prop.maxStay,
        instantBook: prop.instantBook,
        cancellationPolicy: mapCancellationPolicy(prop.cancellationPolicy),
        houseRules: prop.houseRules,
        checkInTime: prop.checkInTime,
        checkOutTime: prop.checkOutTime,
        rating: prop.rating,
        reviewCount: prop.reviewCount,
        isFeatured: prop.isFeatured,
        status: mapPropertyStatus(prop.status),
      },
      create: {
        id: prop.id,
        hostId: prop.hostId,
        title: prop.title,
        shortDescription: prop.shortDescription,
        description: prop.description,
        category: prop.category,
        propertyType: prop.propertyType,
        structure: prop.structure,
        collections: prop.collections,
        country: prop.location.country,
        state: prop.location.state,
        city: prop.location.city,
        address: prop.location.address,
        postalCode: prop.location.postalCode,
        lat: prop.location.lat,
        lng: prop.location.lng,
        mapX: prop.location.mapX,
        mapY: prop.location.mapY,
        coverImage: prop.coverImage,
        pricePerNight: prop.pricePerNight,
        weekendPrice: prop.weekendPrice,
        seasonalMultiplier: prop.seasonalMultiplier ?? null,
        cleaningFee: prop.cleaningFee,
        maxGuests: prop.maxGuests,
        bedrooms: prop.bedrooms,
        beds: prop.beds,
        bathrooms: prop.bathrooms,
        minStay: prop.minStay,
        maxStay: prop.maxStay,
        instantBook: prop.instantBook,
        cancellationPolicy: mapCancellationPolicy(prop.cancellationPolicy),
        houseRules: prop.houseRules,
        checkInTime: prop.checkInTime,
        checkOutTime: prop.checkOutTime,
        rating: prop.rating,
        reviewCount: prop.reviewCount,
        isFeatured: prop.isFeatured,
        status: mapPropertyStatus(prop.status),
        createdAt: new Date(prop.createdAt),
      },
    });

    // Replace property images cleanly
    await prisma.propertyImage.deleteMany({ where: { propertyId: prop.id } });
    await prisma.propertyImage.createMany({
      data: prop.images.map((url, idx) => ({
        propertyId: prop.id,
        url,
        isCover: url === prop.coverImage || idx === 0,
        sortOrder: idx,
      })),
    });

    // Replace property amenities cleanly
    await prisma.propertyAmenity.deleteMany({ where: { propertyId: prop.id } });
    const amenityLinks = prop.amenities
      .map((name) => amenityIdByName.get(name))
      .filter((id): id is string => Boolean(id))
      .map((amenityId) => ({
        propertyId: prop.id,
        amenityId,
      }));
    if (amenityLinks.length > 0) {
      await prisma.propertyAmenity.createMany({
        data: amenityLinks,
        skipDuplicates: true,
      });
    }

    // Blocked dates
    for (const dateStr of prop.blockedDates) {
      const date = new Date(`${dateStr}T00:00:00.000Z`);
      await prisma.blockedDate.upsert({
        where: {
          propertyId_date: {
            propertyId: prop.id,
            date,
          },
        },
        update: {},
        create: {
          propertyId: prop.id,
          date,
          reason: "Host unavailable",
        },
      });
    }
  }

  // 6. Coupons
  for (const coupon of SEED_COUPONS) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: {
        description: coupon.description,
        discountType:
          coupon.discountType === "percent"
            ? CouponDiscountType.PERCENT
            : CouponDiscountType.FLAT,
        value: coupon.value,
        minSpend: coupon.minSpend,
        maxDiscount: coupon.maxDiscount ?? null,
        active: coupon.active,
      },
      create: {
        code: coupon.code,
        description: coupon.description,
        discountType:
          coupon.discountType === "percent"
            ? CouponDiscountType.PERCENT
            : CouponDiscountType.FLAT,
        value: coupon.value,
        minSpend: coupon.minSpend,
        maxDiscount: coupon.maxDiscount ?? null,
        active: coupon.active,
      },
    });
  }

  // 7. Bookings (reservation-only fields; no payment gateway/method data)
  for (const b of SEED_BOOKINGS) {
    await prisma.booking.upsert({
      where: { id: b.id },
      update: {
        status: mapBookingStatus(b.status),
      },
      create: {
        id: b.id,
        bookingCode: b.id,
        propertyId: b.propertyId,
        guestId: b.guestId,
        hostId: b.hostId,
        checkIn: new Date(`${b.checkIn}T00:00:00.000Z`),
        checkOut: new Date(`${b.checkOut}T00:00:00.000Z`),
        nights: b.nights,
        adults: b.guests.adults,
        children: b.guests.children,
        infants: b.guests.infants,
        pets: b.guests.pets,
        baseNightlyTotal: b.priceBreakdown.baseNightlyTotal,
        weekendSurcharge: b.priceBreakdown.weekendSurcharge,
        seasonalAdjustment: b.priceBreakdown.seasonalAdjustment,
        subtotal: b.priceBreakdown.subtotal,
        cleaningFee: b.priceBreakdown.cleaningFee,
        serviceFee: b.priceBreakdown.serviceFee,
        taxes: b.priceBreakdown.taxes,
        discount: b.priceBreakdown.discount,
        totalAmount: b.priceBreakdown.total,
        couponCode: b.couponCode ?? null,
        status: mapBookingStatus(b.status),
        specialRequests: b.specialRequests ?? null,
        cancelledAt: b.cancelledAt ? new Date(b.cancelledAt) : null,
        createdAt: new Date(b.createdAt),
      },
    });
  }

  // 8. Reviews
  const seenBookingGuest = new Set<string>();
  for (const r of SEED_REVIEWS) {
    const pairKey = `${r.bookingId}:${r.guestId}`;
    const bookingId =
      r.bookingId && !seenBookingGuest.has(pairKey) ? r.bookingId : null;
    if (bookingId) seenBookingGuest.add(pairKey);

    await prisma.review.upsert({
      where: { id: r.id },
      update: {
        overallRating: r.overallRating,
        comment: r.comment,
        reported: Boolean(r.reported),
        reportReason: r.reportReason ?? null,
      },
      create: {
        id: r.id,
        propertyId: r.propertyId,
        bookingId,
        guestId: r.guestId,
        overallRating: r.overallRating,
        cleanliness: r.cleanliness,
        location: r.location,
        communication: r.communication,
        value: r.value,
        comment: r.comment,
        hostResponse: r.hostResponse?.text ?? null,
        hostRespondedAt: r.hostResponse
          ? new Date(r.hostResponse.respondedAt)
          : null,
        reported: Boolean(r.reported),
        reportReason: r.reportReason ?? null,
        createdAt: new Date(r.createdAt),
      },
    });
  }

  // 9. Demo Guest Default Wishlist & Recently Viewed
  const guestWishlist = await prisma.wishlist.upsert({
    where: { userId: "user-guest-1" },
    update: {},
    create: {
      userId: "user-guest-1",
      name: "Saved Stays",
    },
  });
  for (const propId of ["prop-1", "prop-4", "prop-18"]) {
    await prisma.wishlistItem.upsert({
      where: {
        wishlistId_propertyId: {
          wishlistId: guestWishlist.id,
          propertyId: propId,
        },
      },
      update: {},
      create: {
        wishlistId: guestWishlist.id,
        propertyId: propId,
      },
    });
  }

  for (const propId of ["prop-1", "prop-4", "prop-11"]) {
    await prisma.recentlyViewed.upsert({
      where: {
        userId_propertyId: {
          userId: "user-guest-1",
          propertyId: propId,
        },
      },
      update: {},
      create: {
        userId: "user-guest-1",
        propertyId: propId,
      },
    });
  }

  // 10. Notifications
  for (const n of SEED_NOTIFICATIONS) {
    const title =
      n.type === "payment_success"
        ? "Reservation summary ready"
        : n.title;
    const message =
      n.type === "payment_success"
        ? "Your reservation summary for Ubud Canopy Bamboo Pool Sanctuary is ready in My Trips."
        : n.message;

    await prisma.notification.upsert({
      where: { id: n.id },
      update: {},
      create: {
        id: n.id,
        userId: n.userId,
        type: mapNotificationType(n.type),
        title,
        message,
        read: n.read,
        link: n.link ?? null,
        createdAt: new Date(n.createdAt),
      },
    });
  }

  // 11. Conversations & Messages
  for (const c of SEED_CONVERSATIONS) {
    await prisma.conversation.upsert({
      where: { id: c.id },
      update: { lastMessageAt: new Date(c.lastMessageAt) },
      create: {
        id: c.id,
        propertyId: c.propertyId ?? null,
        lastMessageAt: new Date(c.lastMessageAt),
      },
    });

    for (const uid of c.participantIds) {
      await prisma.conversationParticipant.upsert({
        where: {
          conversationId_userId: {
            conversationId: c.id,
            userId: uid,
          },
        },
        update: {},
        create: {
          conversationId: c.id,
          userId: uid,
        },
      });
    }
  }

  for (const m of SEED_MESSAGES) {
    await prisma.message.upsert({
      where: { id: m.id },
      update: {},
      create: {
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        receiverId: m.receiverId,
        text: m.text,
        read: m.read,
        createdAt: new Date(m.createdAt),
      },
    });
  }

  const summary = {
    users: await prisma.user.count(),
    hostProfiles: await prisma.hostProfile.count(),
    destinations: await prisma.destination.count(),
    amenities: await prisma.amenity.count(),
    properties: await prisma.property.count(),
    propertyImages: await prisma.propertyImage.count(),
    propertyAmenities: await prisma.propertyAmenity.count(),
    blockedDates: await prisma.blockedDate.count(),
    bookings: await prisma.booking.count(),
    reviews: await prisma.review.count(),
    coupons: await prisma.coupon.count(),
    notifications: await prisma.notification.count(),
    conversations: await prisma.conversation.count(),
    messages: await prisma.message.count(),
    wishlists: await prisma.wishlist.count(),
    wishlistItems: await prisma.wishlistItem.count(),
    recentlyViewed: await prisma.recentlyViewed.count(),
    platformSettings: await prisma.platformSettings.count(),
  };

  console.log("StayScape database seeded successfully!", summary);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
