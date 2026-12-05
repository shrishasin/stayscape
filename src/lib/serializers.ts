import type {
  Amenity,
  BlockedDate,
  Booking as PrismaBooking,
  CancellationPolicy as PrismaCancellationPolicy,
  Conversation as PrismaConversation,
  ConversationParticipant,
  Destination as PrismaDestination,
  HostProfile,
  Message as PrismaMessage,
  Notification as PrismaNotification,
  Property as PrismaProperty,
  PropertyAmenity,
  PropertyImage,
  Review as PrismaReview,
  User as PrismaUser,
} from "@prisma/client";
import type {
  AppNotification,
  Booking,
  BookingStatus,
  CancellationPolicy,
  Conversation,
  Destination,
  Message,
  Property,
  PropertyCategory,
  PropertyCollection,
  PropertyStatus,
  PropertyStructure,
  PropertyType,
  Review,
  User,
  UserRole,
  UserStatus,
} from "@/types";

export type FullPrismaProperty = PrismaProperty & {
  images: PropertyImage[];
  amenities: (PropertyAmenity & { amenity: Amenity })[];
  blockedDates: BlockedDate[];
};

export type FullPrismaUser = PrismaUser & {
  hostProfile?: HostProfile | null;
};

export function serializeUser(u: FullPrismaUser): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    password: "", // Never expose password hashes to clients
    phone: u.phone || "",
    avatar: u.avatar || "",
    role: u.role.toLowerCase() as UserRole,
    status: u.status.toLowerCase() as UserStatus,
    address: u.address || "",
    about: u.about || "",
    joinedAt: u.joinedAt.toISOString().slice(0, 10),
    rewardPoints: u.rewardPoints,
    referralCode: u.referralCode || "",
    referrals: [],
    ...(u.hostProfile
      ? {
          isSuperhost: u.hostProfile.isSuperhost,
          hostVerificationStatus:
            u.hostProfile.verificationStatus.toLowerCase() as
              | "verified"
              | "pending"
              | "rejected",
          hostingSince: u.hostProfile.hostingSince || undefined,
          responseRate: u.hostProfile.responseRate,
          responseTime: u.hostProfile.responseTime,
        }
      : {}),
  };
}

function mapCancellation(p: PrismaCancellationPolicy): CancellationPolicy {
  if (p === "FLEXIBLE") return "Flexible";
  if (p === "STRICT") return "Strict";
  return "Moderate";
}

export function serializeProperty(p: FullPrismaProperty): Property {
  const sortedImages = [...p.images]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((img) => img.url);

  return {
    id: p.id,
    hostId: p.hostId,
    title: p.title,
    shortDescription: p.shortDescription,
    description: p.description,
    category: p.category as PropertyCategory,
    propertyType: p.propertyType as PropertyType,
    structure: p.structure as PropertyStructure,
    collections: p.collections as PropertyCollection[],
    location: {
      country: p.country,
      state: p.state,
      city: p.city,
      address: p.address,
      postalCode: p.postalCode,
      lat: p.lat,
      lng: p.lng,
      mapX: p.mapX,
      mapY: p.mapY,
    },
    images: sortedImages.length > 0 ? sortedImages : [p.coverImage],
    coverImage: p.coverImage,
    pricePerNight: p.pricePerNight,
    weekendPrice: p.weekendPrice,
    seasonalMultiplier: p.seasonalMultiplier ?? undefined,
    cleaningFee: p.cleaningFee,
    maxGuests: p.maxGuests,
    bedrooms: p.bedrooms,
    beds: p.beds,
    bathrooms: p.bathrooms,
    minStay: p.minStay,
    maxStay: p.maxStay,
    amenities: p.amenities.map((pa) => pa.amenity.name),
    instantBook: p.instantBook,
    cancellationPolicy: mapCancellation(p.cancellationPolicy),
    houseRules: p.houseRules,
    checkInTime: p.checkInTime,
    checkOutTime: p.checkOutTime,
    rating: p.rating,
    reviewCount: p.reviewCount,
    isFeatured: p.isFeatured,
    status: p.status.toLowerCase() as PropertyStatus,
    blockedDates: p.blockedDates.map((bd) => bd.date.toISOString().slice(0, 10)),
    createdAt: p.createdAt.toISOString().slice(0, 10),
  };
}

export function serializeDestination(d: PrismaDestination): Destination {
  return {
    id: d.id,
    name: d.name,
    state: d.state,
    country: d.country,
    tagline: d.tagline,
    image: d.image,
    startingPrice: d.startingPrice,
    mapX: d.mapX,
    mapY: d.mapY,
  };
}

export function serializeBooking(b: PrismaBooking): Booking {
  const mappedStatus = b.status.toLowerCase() as BookingStatus;

  return {
    id: b.bookingCode || b.id,
    propertyId: b.propertyId,
    guestId: b.guestId,
    hostId: b.hostId,
    checkIn: b.checkIn.toISOString().slice(0, 10),
    checkOut: b.checkOut.toISOString().slice(0, 10),
    nights: b.nights,
    guests: {
      adults: b.adults,
      children: b.children,
      infants: b.infants,
      pets: b.pets,
    },
    priceBreakdown: {
      nights: b.nights,
      weekdayNights: b.nights,
      weekendNights: 0,
      baseNightlyTotal: b.baseNightlyTotal,
      weekendSurcharge: b.weekendSurcharge,
      seasonalAdjustment: b.seasonalAdjustment,
      subtotal: b.subtotal,
      cleaningFee: b.cleaningFee,
      serviceFee: b.serviceFee,
      taxes: b.taxes,
      discount: b.discount,
      total: b.totalAmount,
    },
    couponCode: b.couponCode ?? undefined,
    status: mappedStatus,
    specialRequests: b.specialRequests ?? undefined,
    createdAt: b.createdAt.toISOString(),
    cancelledAt: b.cancelledAt ? b.cancelledAt.toISOString() : undefined,
  };
}

export function serializeReview(
  r: PrismaReview & { guest: Pick<PrismaUser, "name" | "avatar"> }
): Review {
  return {
    id: r.id,
    propertyId: r.propertyId,
    bookingId: r.bookingId || "",
    guestId: r.guestId,
    guestName: r.guest.name,
    guestAvatar: r.guest.avatar || "",
    overallRating: r.overallRating,
    cleanliness: r.cleanliness,
    location: r.location,
    communication: r.communication,
    value: r.value,
    comment: r.comment,
    createdAt: r.createdAt.toISOString().slice(0, 10),
    ...(r.hostResponse
      ? {
          hostResponse: {
            text: r.hostResponse,
            respondedAt: (r.hostRespondedAt || r.updatedAt)
              .toISOString()
              .slice(0, 10),
          },
        }
      : {}),
    reported: r.reported,
    reportReason: r.reportReason ?? undefined,
  };
}

export function serializeNotification(n: PrismaNotification): AppNotification {
  const typeMap: Record<string, AppNotification["type"]> = {
    BOOKING_CONFIRMED: "booking_confirmed",
    BOOKING_REQUEST: "booking_request",
    BOOKING_REJECTED: "booking_cancelled",
    BOOKING_CANCELLED: "booking_cancelled",
    NEW_MESSAGE: "new_message",
    REVIEW_RECEIVED: "review_received",
    PROPERTY_APPROVED: "property_approved",
    PROPERTY_REJECTED: "property_rejected",
  };

  return {
    id: n.id,
    userId: n.userId,
    type: typeMap[n.type] || "booking_request",
    title: n.title,
    message: n.message,
    read: n.read,
    link: n.link ?? undefined,
    createdAt: n.createdAt.toISOString(),
  };
}

export function serializeConversation(
  c: PrismaConversation & { participants: ConversationParticipant[] }
): Conversation {
  const pIds = c.participants.map((p) => p.userId);
  return {
    id: c.id,
    participantIds: [pIds[0] || "", pIds[1] || pIds[0] || ""],
    propertyId: c.propertyId ?? undefined,
    lastMessageAt: c.lastMessageAt.toISOString(),
  };
}

export function serializeMessage(
  m: PrismaMessage,
  propertyId?: string | null
): Message {
  return {
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    receiverId: m.receiverId,
    propertyId: propertyId ?? undefined,
    text: m.text,
    createdAt: m.createdAt.toISOString(),
    read: m.read,
  };
}
