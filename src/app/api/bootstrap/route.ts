import { NextResponse } from "next/server";
import { connection } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  serializeBooking,
  serializeConversation,
  serializeDestination,
  serializeMessage,
  serializeNotification,
  serializeProperty,
  serializeReview,
  serializeUser,
} from "@/lib/serializers";

export async function GET() {
  await connection();
  try {
    const session = await auth();
    const sessionUserId = session?.user?.id ?? null;

    const currentUser = sessionUserId
      ? await prisma.user.findUnique({
          where: { id: sessionUserId },
          include: { hostProfile: true },
        })
      : null;

    const isAdmin = currentUser?.role === "ADMIN";
    const isHost = currentUser?.role === "HOST";

    const [destinations, properties, reviews, coupons, settings] =
      await Promise.all([
        prisma.destination.findMany({ orderBy: { name: "asc" } }),
        prisma.property.findMany({
          where: isAdmin
            ? {}
            : isHost && currentUser
              ? {
                  OR: [{ status: "APPROVED" }, { hostId: currentUser.id }],
                }
              : { status: "APPROVED" },
          include: {
            images: true,
            amenities: { include: { amenity: true } },
            blockedDates: true,
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.review.findMany({
          where: isAdmin ? {} : { reported: false },
          include: {
            guest: { select: { name: true, avatar: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
        prisma.coupon.findMany({ where: { active: true } }),
        prisma.platformSettings.findUnique({ where: { id: "default" } }),
      ]);

    // Users list: admins get all users; public/guests/hosts get host profiles + own profile + booking counterparts
    const users = isAdmin
      ? await prisma.user.findMany({
          include: { hostProfile: true },
          orderBy: { createdAt: "desc" },
        })
      : await prisma.user.findMany({
          where: {
            OR: [
              { role: "HOST" },
              ...(currentUser ? [{ id: currentUser.id }] : []),
            ],
          },
          include: { hostProfile: true },
        });

    // Bookings:
    // - Public/anonymous: only active confirmed/pending date ranges for availability calendars
    // - Authenticated guest: own bookings + active date ranges on properties
    // - Host: own bookings + host properties' bookings
    // - Admin: all bookings
    const bookings = isAdmin
      ? await prisma.booking.findMany({ orderBy: { createdAt: "desc" } })
      : currentUser
        ? await prisma.booking.findMany({
            where: {
              OR: [
                { guestId: currentUser.id },
                { hostId: currentUser.id },
                { status: { in: ["CONFIRMED", "PENDING"] } },
              ],
            },
            orderBy: { createdAt: "desc" },
          })
        : await prisma.booking.findMany({
            where: { status: { in: ["CONFIRMED", "PENDING"] } },
          });

    // Ensure host can see guest names on their bookings
    let extraGuests: typeof users = [];
    if (isHost && currentUser) {
      const guestIds = Array.from(
        new Set(
          bookings
            .filter((b) => b.hostId === currentUser.id)
            .map((b) => b.guestId)
        )
      );
      if (guestIds.length > 0) {
        extraGuests = await prisma.user.findMany({
          where: { id: { in: guestIds } },
          include: { hostProfile: true },
        });
      }
    }

    const mergedUsersMap = new Map<string, (typeof users)[number]>();
    for (const u of [...users, ...extraGuests]) {
      mergedUsersMap.set(u.id, u);
    }

    const [wishlist, recentlyViewed, notifications, conversations] = currentUser
      ? await Promise.all([
          prisma.wishlist.findUnique({
            where: { userId: currentUser.id },
            include: { items: true },
          }),
          prisma.recentlyViewed.findMany({
            where: { userId: currentUser.id },
            orderBy: { viewedAt: "desc" },
            take: 8,
          }),
          prisma.notification.findMany({
            where: { userId: currentUser.id },
            orderBy: { createdAt: "desc" },
          }),
          prisma.conversation.findMany({
            where: {
              participants: { some: { userId: currentUser.id } },
            },
            include: {
              participants: true,
              messages: { orderBy: { createdAt: "asc" } },
            },
            orderBy: { lastMessageAt: "desc" },
          }),
        ])
      : [null, [], [], []];

    // Also include conversation participants in user map
    if (conversations.length > 0) {
      const participantIds = Array.from(
        new Set(
          conversations.flatMap((c) => c.participants.map((p) => p.userId))
        )
      );
      const convUsers = await prisma.user.findMany({
        where: { id: { in: participantIds } },
        include: { hostProfile: true },
      });
      for (const u of convUsers) {
        mergedUsersMap.set(u.id, u);
      }
    }

    return NextResponse.json({
      currentUser: currentUser ? serializeUser(currentUser) : null,
      users: Array.from(mergedUsersMap.values()).map(serializeUser),
      destinations: destinations.map(serializeDestination),
      properties: properties.map(serializeProperty),
      bookings: bookings.map(serializeBooking),
      reviews: reviews.map(serializeReview),
      coupons: coupons.map((c) => ({
        code: c.code,
        description: c.description,
        discountType: c.discountType === "PERCENT" ? "percent" : "flat",
        value: c.value,
        minSpend: c.minSpend,
        maxDiscount: c.maxDiscount ?? undefined,
        active: c.active,
      })),
      wishlistIds: wishlist ? wishlist.items.map((i) => i.propertyId) : [],
      recentlyViewedIds: recentlyViewed.map((rv) => rv.propertyId),
      notifications: notifications.map(serializeNotification),
      conversations: conversations.map(serializeConversation),
      messages: conversations.flatMap((c) =>
        c.messages.map((m) => serializeMessage(m, c.propertyId))
      ),
      platformSettings: settings
        ? {
            platformName: settings.platformName,
            serviceFeePercent: settings.serviceFeePercent,
            taxPercent: settings.taxPercent,
            hostCommissionPercent: 0,
            instantBookDefault: settings.instantBookDefault,
            maintenanceMode: settings.maintenanceMode,
            allowNewHostRegistrations: settings.allowNewHostRegistrations,
          }
        : null,
    });
  } catch (err) {
    console.error("Bootstrap error:", err);
    return NextResponse.json(
      { error: "Failed to load StayScape data" },
      { status: 500 }
    );
  }
}
