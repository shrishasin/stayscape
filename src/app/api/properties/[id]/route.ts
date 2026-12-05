import { NextResponse } from "next/server";
import { z } from "zod";
import { PropertyStatus } from "@prisma/client";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeProperty, serializeReview } from "@/lib/serializers";

const patchPropertySchema = z.object({
  title: z.string().trim().min(3).optional(),
  shortDescription: z.string().trim().min(5).optional(),
  description: z.string().trim().min(5).optional(),
  pricePerNight: z.number().int().min(500).optional(),
  weekendPrice: z.number().int().min(500).optional(),
  cleaningFee: z.number().int().min(0).optional(),
  maxGuests: z.number().int().min(1).optional(),
  houseRules: z.array(z.string()).optional(),
  coverImage: z.string().min(1).optional(),
  images: z.array(z.string().min(1)).optional(),
  amenities: z.array(z.string()).optional(),
  status: z
    .enum(["approved", "pending", "rejected", "suspended", "inactive"])
    .optional(),
  toggleActive: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        images: true,
        amenities: { include: { amenity: true } },
        blockedDates: true,
        reviews: {
          where: { reported: false },
          include: { guest: { select: { name: true, avatar: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    return NextResponse.json({
      property: serializeProperty(property),
      reviews: property.reviews.map(serializeReview),
    });
  } catch (err) {
    console.error("GET /api/properties/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to fetch property" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireApiAuth(["HOST", "ADMIN"]);
  if (error || !user) return error!;

  try {
    const { id } = await context.params;
    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const isOwner = existing.hostId === user.id;
    const isAdmin = user.role === "ADMIN";
    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "Only the property owner or an admin can modify this listing" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = patchPropertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let nextStatus: PropertyStatus | undefined;

    if (d.toggleActive) {
      nextStatus = existing.status === "APPROVED" ? "INACTIVE" : "APPROVED";
    } else if (d.status) {
      if (!isAdmin && ["approved", "rejected", "suspended"].includes(d.status)) {
        return NextResponse.json(
          { error: "Only administrators can moderate listing status" },
          { status: 403 }
        );
      }
      nextStatus = d.status.toUpperCase() as PropertyStatus;
    }

    if (d.images) {
      await prisma.propertyImage.deleteMany({ where: { propertyId: id } });
      await prisma.propertyImage.createMany({
        data: d.images.map((url, idx) => ({
          propertyId: id,
          url,
          isCover: url === (d.coverImage || existing.coverImage) || idx === 0,
          sortOrder: idx,
        })),
      });
    }

    if (d.amenities) {
      await prisma.propertyAmenity.deleteMany({ where: { propertyId: id } });
      const amenityRecords = await Promise.all(
        d.amenities.map((name) =>
          prisma.amenity.upsert({
            where: { name },
            update: {},
            create: { name, groupName: "General" },
          })
        )
      );
      if (amenityRecords.length > 0) {
        await prisma.propertyAmenity.createMany({
          data: amenityRecords.map((a) => ({
            propertyId: id,
            amenityId: a.id,
          })),
          skipDuplicates: true,
        });
      }
    }

    const updated = await prisma.property.update({
      where: { id },
      data: {
        ...(d.title ? { title: d.title } : {}),
        ...(d.shortDescription ? { shortDescription: d.shortDescription } : {}),
        ...(d.description ? { description: d.description } : {}),
        ...(d.pricePerNight !== undefined
          ? { pricePerNight: d.pricePerNight }
          : {}),
        ...(d.weekendPrice !== undefined
          ? { weekendPrice: d.weekendPrice }
          : {}),
        ...(d.cleaningFee !== undefined ? { cleaningFee: d.cleaningFee } : {}),
        ...(d.maxGuests !== undefined ? { maxGuests: d.maxGuests } : {}),
        ...(d.houseRules ? { houseRules: d.houseRules } : {}),
        ...(d.coverImage ? { coverImage: d.coverImage } : {}),
        ...(nextStatus ? { status: nextStatus } : {}),
      },
      include: {
        images: true,
        amenities: { include: { amenity: true } },
        blockedDates: true,
      },
    });

    if (isAdmin && d.status && existing.hostId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: existing.hostId,
          type:
            d.status === "approved" ? "PROPERTY_APPROVED" : "PROPERTY_REJECTED",
          title:
            d.status === "approved"
              ? `Listing approved: ${updated.title}`
              : `Listing status updated: ${updated.title}`,
          message: `Administrator marked ${updated.title} as ${d.status}.`,
          link: "/host/properties",
        },
      });
    }

    return NextResponse.json({ property: serializeProperty(updated) });
  } catch (err) {
    console.error("PATCH /api/properties/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update property" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error, user } = await requireApiAuth(["HOST", "ADMIN"]);
  if (error || !user) return error!;

  try {
    const { id } = await context.params;
    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    if (existing.hostId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only the property owner or an admin can delete this listing" },
        { status: 403 }
      );
    }

    await prisma.property.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("DELETE /api/properties/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete property" },
      { status: 500 }
    );
  }
}
