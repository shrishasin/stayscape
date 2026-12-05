import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeReview } from "@/lib/serializers";

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("reply"),
    text: z.string().trim().min(2),
  }),
  z.object({
    action: z.literal("report"),
    reason: z.string().trim().min(3),
  }),
  z.object({
    action: z.literal("dismiss_report"),
  }),
]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const { id } = await context.params;
    const review = await prisma.review.findUnique({
      where: { id },
      include: { property: true },
    });
    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const payload = parsed.data;

    if (payload.action === "reply") {
      if (review.property.hostId !== user.id && user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Only the property host can reply to this review" },
          { status: 403 }
        );
      }
      const updated = await prisma.review.update({
        where: { id },
        data: {
          hostResponse: payload.text,
          hostRespondedAt: new Date(),
        },
        include: { guest: { select: { name: true, avatar: true } } },
      });
      return NextResponse.json({ review: serializeReview(updated) });
    }

    if (payload.action === "report") {
      const updated = await prisma.review.update({
        where: { id },
        data: {
          reported: true,
          reportReason: payload.reason,
        },
        include: { guest: { select: { name: true, avatar: true } } },
      });
      return NextResponse.json({ review: serializeReview(updated) });
    }

    // dismiss_report -> Admin only
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin privileges required" },
        { status: 403 }
      );
    }

    const updated = await prisma.review.update({
      where: { id },
      data: { reported: false, reportReason: null },
      include: { guest: { select: { name: true, avatar: true } } },
    });
    return NextResponse.json({ review: serializeReview(updated) });
  } catch (err) {
    console.error("PATCH /api/reviews/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update review" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireApiAuth(["ADMIN"]);
  if (error || !user) return error!;

  try {
    const { id } = await context.params;
    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id } });

      const stats = await tx.review.aggregate({
        where: { propertyId: review.propertyId, reported: false },
        _avg: { overallRating: true },
        _count: { id: true },
      });

      await tx.property.update({
        where: { id: review.propertyId },
        data: {
          rating: Number((stats._avg.overallRating ?? 0).toFixed(2)),
          reviewCount: stats._count.id,
        },
      });
    });

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("DELETE /api/reviews/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to remove review" },
      { status: 500 }
    );
  }
}
