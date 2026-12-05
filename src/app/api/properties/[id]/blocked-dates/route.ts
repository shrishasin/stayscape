import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid YYYY-MM-DD date"),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireApiAuth(["HOST", "ADMIN"]);
  if (error || !user) return error!;

  try {
    const { id } = await context.params;
    const property = await prisma.property.findUnique({ where: { id } });
    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }
    if (property.hostId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only the property owner or an admin can manage availability" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid date" },
        { status: 400 }
      );
    }

    const targetDate = new Date(`${parsed.data.date}T00:00:00.000Z`);
    const existingBlock = await prisma.blockedDate.findUnique({
      where: {
        propertyId_date: {
          propertyId: id,
          date: targetDate,
        },
      },
    });

    if (existingBlock) {
      await prisma.blockedDate.delete({ where: { id: existingBlock.id } });
      return NextResponse.json({ blocked: false, date: parsed.data.date });
    }

    // Check if an active confirmed/pending booking covers this date
    const activeConflict = await prisma.booking.findFirst({
      where: {
        propertyId: id,
        status: { in: ["CONFIRMED", "PENDING"] },
        checkIn: { lte: targetDate },
        checkOut: { gt: targetDate },
      },
    });
    if (activeConflict) {
      return NextResponse.json(
        { error: "Cannot block a date covered by an active reservation" },
        { status: 409 }
      );
    }

    await prisma.blockedDate.create({
      data: {
        propertyId: id,
        date: targetDate,
        reason: "Host unavailable",
      },
    });

    return NextResponse.json({ blocked: true, date: parsed.data.date });
  } catch (err) {
    console.error("POST /api/properties/[id]/blocked-dates error:", err);
    return NextResponse.json(
      { error: "Failed to toggle blocked date" },
      { status: 500 }
    );
  }
}
