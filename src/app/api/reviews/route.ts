import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeReview } from "@/lib/serializers";

const reviewSchema = z.object({
  propertyId: z.string().min(1),
  bookingId: z.string().min(1),
  cleanliness: z.number().min(1).max(5),
  location: z.number().min(1).max(5),
  communication: z.number().min(1).max(5),
  value: z.number().min(1).max(5),
  comment: z.string().trim().min(10, "Review must be at least 10 characters"),
});

export async function POST(req: Request) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const booking = await prisma.booking.findFirst({
      where: {
        OR: [{ id: d.bookingId }, { bookingCode: d.bookingId }],
        guestId: user.id,
        propertyId: d.propertyId,
        status: "COMPLETED",
      },
    });

    if (!booking) {
      return NextResponse.json(
        { error: "Only guests with a completed reservation can submit a review." },
        { status: 403 }
      );
    }

    const existing = await prisma.review.findUnique({
      where: {
        bookingId_guestId: {
          bookingId: booking.id,
          guestId: user.id,
        },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "You already reviewed this stay." },
        { status: 409 }
      );
    }

    const overallRating = Number(
      ((d.cleanliness + d.location + d.communication + d.value) / 4).toFixed(1)
    );

    const created = await prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          propertyId: d.propertyId,
          bookingId: booking.id,
          guestId: user.id,
          overallRating,
          cleanliness: d.cleanliness,
          location: d.location,
          communication: d.communication,
          value: d.value,
          comment: d.comment,
        },
        include: {
          guest: { select: { name: true, avatar: true } },
        },
      });

      const stats = await tx.review.aggregate({
        where: { propertyId: d.propertyId, reported: false },
        _avg: { overallRating: true },
        _count: { id: true },
      });

      const prop = await tx.property.update({
        where: { id: d.propertyId },
        data: {
          rating: Number((stats._avg.overallRating ?? overallRating).toFixed(2)),
          reviewCount: stats._count.id,
        },
      });

      await tx.notification.create({
        data: {
          userId: prop.hostId,
          type: "REVIEW_RECEIVED",
          title: `New ${overallRating}★ review on ${prop.title}`,
          message: `${user.name} shared feedback on their completed stay.`,
          link: `/property/${prop.id}`,
        },
      });

      return review;
    });

    return NextResponse.json(
      { review: serializeReview(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json(
      { error: "Failed to publish review" },
      { status: 500 }
    );
  }
}
