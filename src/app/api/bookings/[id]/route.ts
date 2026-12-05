import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeBooking } from "@/lib/serializers";

const patchSchema = z.object({
  action: z.enum(["cancel", "accept", "reject", "complete"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const action = parsed.data.action;

    const existing = await prisma.booking.findFirst({
      where: {
        OR: [{ id }, { bookingCode: id }],
      },
      include: { property: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const isGuest = existing.guestId === user.id;
    const isHost = existing.hostId === user.id;
    const isAdmin = user.role === "ADMIN";

    if (action === "cancel") {
      if (!isGuest && !isAdmin) {
        return NextResponse.json(
          { error: "Only the guest or an administrator can cancel this booking" },
          { status: 403 }
        );
      }
      if (existing.status !== "PENDING" && existing.status !== "CONFIRMED") {
        return NextResponse.json(
          { error: "Only pending or confirmed reservations can be cancelled" },
          { status: 400 }
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        const b = await tx.booking.update({
          where: { id: existing.id },
          data: { status: "CANCELLED", cancelledAt: new Date() },
        });
        await tx.notification.createMany({
          data: [
            {
              userId: existing.guestId,
              type: "BOOKING_CANCELLED",
              title: `Reservation ${existing.bookingCode} cancelled`,
              message: `Your stay at ${existing.property.title} was cancelled.`,
              link: "/account?tab=trips",
            },
            {
              userId: existing.hostId,
              type: "BOOKING_CANCELLED",
              title: `Reservation ${existing.bookingCode} cancelled`,
              message: `Guest cancelled ${existing.property.title}. Dates are now open.`,
              link: "/host/bookings",
            },
          ],
        });
        return b;
      });

      return NextResponse.json({ booking: serializeBooking(updated) });
    }

    // Host actions: accept / reject / complete
    if (!isHost && !isAdmin) {
      return NextResponse.json(
        { error: "Only the property host or admin can perform this action" },
        { status: 403 }
      );
    }

    if (action === "accept") {
      if (existing.status !== "PENDING") {
        return NextResponse.json(
          { error: "Only pending requests can be accepted" },
          { status: 400 }
        );
      }

      const accepted = await prisma.$transaction(
        async (tx) => {
          if (
            existing.pendingExpiresAt &&
            existing.pendingExpiresAt < new Date()
          ) {
            await tx.booking.update({
              where: { id: existing.id },
              data: { status: "CANCELLED", cancelledAt: new Date() },
            });
            return {
              error: "This pending reservation request has expired.",
              status: 409 as const,
            };
          }

          const conflict = await tx.booking.findFirst({
            where: {
              id: { not: existing.id },
              propertyId: existing.propertyId,
              status: "CONFIRMED",
              checkIn: { lt: existing.checkOut },
              checkOut: { gt: existing.checkIn },
            },
          });

          if (conflict) {
            return {
              error: "Cannot accept: dates overlap an existing confirmed booking.",
              status: 409 as const,
            };
          }

          const b = await tx.booking.update({
            where: { id: existing.id },
            data: { status: "CONFIRMED", pendingExpiresAt: null },
          });

          await tx.notification.create({
            data: {
              userId: existing.guestId,
              type: "BOOKING_CONFIRMED",
              title: `Host approved ${existing.bookingCode}`,
              message: `Your reservation at ${existing.property.title} is now confirmed!`,
              link: "/account?tab=trips",
            },
          });

          return { booking: b };
        },
        { isolationLevel: "Serializable" }
      );

      if ("error" in accepted) {
        return NextResponse.json(
          { error: accepted.error },
          { status: accepted.status }
        );
      }

      return NextResponse.json({ booking: serializeBooking(accepted.booking) });
    }

    if (action === "reject") {
      if (existing.status !== "PENDING") {
        return NextResponse.json(
          { error: "Only pending requests can be rejected" },
          { status: 400 }
        );
      }
      const rejected = await prisma.$transaction(async (tx) => {
        const b = await tx.booking.update({
          where: { id: existing.id },
          data: { status: "REJECTED", cancelledAt: new Date() },
        });
        await tx.notification.create({
          data: {
            userId: existing.guestId,
            type: "BOOKING_REJECTED",
            title: `Reservation ${existing.bookingCode} declined`,
            message: `The host could not accommodate your request at ${existing.property.title}.`,
            link: "/account?tab=trips",
          },
        });
        return b;
      });
      return NextResponse.json({ booking: serializeBooking(rejected) });
    }

    // complete
    const completed = await prisma.booking.update({
      where: { id: existing.id },
      data: { status: "COMPLETED" },
    });
    return NextResponse.json({ booking: serializeBooking(completed) });
  } catch (err) {
    console.error("PATCH /api/bookings/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update booking" },
      { status: 500 }
    );
  }
}
