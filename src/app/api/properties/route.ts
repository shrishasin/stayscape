import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeProperty } from "@/lib/serializers";
import type { CancellationPolicy, Prisma } from "@prisma/client";

const createPropertySchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters"),
  shortDescription: z.string().trim().min(10),
  description: z.string().trim().min(10),
  category: z.string().min(1),
  propertyType: z.string().min(1),
  structure: z.string().min(1),
  collections: z.array(z.string()).optional().default([]),
  location: z.object({
    country: z.string().trim().min(1),
    state: z.string().trim().min(1),
    city: z.string().trim().min(1),
    address: z.string().trim().min(1),
    postalCode: z.string().trim().default("400001"),
    lat: z.number().optional().default(15.5),
    lng: z.number().optional().default(73.8),
    mapX: z.number().optional().default(40),
    mapY: z.number().optional().default(45),
  }),
  images: z.array(z.string().min(1)).min(1, "At least 1 image is required"),
  coverImage: z.string().min(1),
  pricePerNight: z.number().int().min(500),
  weekendPrice: z.number().int().min(500),
  seasonalMultiplier: z.number().optional(),
  cleaningFee: z.number().int().min(0).default(0),
  maxGuests: z.number().int().min(1),
  bedrooms: z.number().int().min(1),
  beds: z.number().int().min(1),
  bathrooms: z.number().int().min(1),
  minStay: z.number().int().min(1).default(1),
  maxStay: z.number().int().min(1).default(30),
  amenities: z.array(z.string()).default([]),
  instantBook: z.boolean().default(true),
  cancellationPolicy: z
    .enum(["Flexible", "Moderate", "Strict"])
    .default("Moderate"),
  houseRules: z.array(z.string()).default([]),
  checkInTime: z.string().default("2:00 PM"),
  checkOutTime: z.string().default("11:00 AM"),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const destination = searchParams.get("destination")?.trim();
    const category = searchParams.get("category")?.trim();
    const propertyType = searchParams.get("propertyType")?.trim();
    const minPrice = Number(searchParams.get("minPrice") || 0);
    const maxPrice = Number(searchParams.get("maxPrice") || 1000000);
    const minRating = Number(searchParams.get("minRating") || 0);
    const guests = Number(searchParams.get("guests") || 0);
    const bedrooms = Number(searchParams.get("bedrooms") || 0);
    const instantBook = searchParams.get("instantBook") === "true";
    const amenitiesParam = searchParams.get("amenities");
    const amenities = amenitiesParam
      ? amenitiesParam.split(",").map((a) => a.trim()).filter(Boolean)
      : [];
    const sortBy = searchParams.get("sortBy") || "recommended";

    const where: Prisma.PropertyWhereInput = {
      status: "APPROVED",
      pricePerNight: { gte: minPrice, lte: maxPrice },
      ...(minRating > 0 ? { rating: { gte: minRating } } : {}),
      ...(guests > 0 ? { maxGuests: { gte: guests } } : {}),
      ...(bedrooms > 0 ? { bedrooms: { gte: bedrooms } } : {}),
      ...(category ? { category } : {}),
      ...(propertyType ? { propertyType } : {}),
      ...(instantBook ? { instantBook: true } : {}),
      ...(destination
        ? {
            OR: [
              { city: { contains: destination, mode: "insensitive" } },
              { state: { contains: destination, mode: "insensitive" } },
              { country: { contains: destination, mode: "insensitive" } },
              { title: { contains: destination, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(amenities.length > 0
        ? {
            AND: amenities.map((name) => ({
              amenities: { some: { amenity: { name } } },
            })),
          }
        : {}),
    };

    const orderBy: Prisma.PropertyOrderByWithRelationInput[] =
      sortBy === "price_asc"
        ? [{ pricePerNight: "asc" }]
        : sortBy === "price_desc"
          ? [{ pricePerNight: "desc" }]
          : sortBy === "rating_desc"
            ? [{ rating: "desc" }, { reviewCount: "desc" }]
            : sortBy === "reviews_desc"
              ? [{ reviewCount: "desc" }]
              : [{ isFeatured: "desc" }, { rating: "desc" }];

    const properties = await prisma.property.findMany({
      where,
      include: {
        images: true,
        amenities: { include: { amenity: true } },
        blockedDates: true,
      },
      orderBy,
    });

    return NextResponse.json({
      properties: properties.map(serializeProperty),
    });
  } catch (err) {
    console.error("GET /api/properties error:", err);
    return NextResponse.json(
      { error: "Failed to fetch properties" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const { error, user } = await requireApiAuth(["HOST", "ADMIN"]);
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = createPropertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid property data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const cancelMap: Record<string, CancellationPolicy> = {
      Flexible: "FLEXIBLE",
      Moderate: "MODERATE",
      Strict: "STRICT",
    };

    // Ensure all amenities exist in Amenity table
    const amenityRecords = await Promise.all(
      d.amenities.map((name) =>
        prisma.amenity.upsert({
          where: { name },
          update: {},
          create: { name, groupName: "General" },
        })
      )
    );

    const created = await prisma.property.create({
      data: {
        hostId: user.id,
        title: d.title,
        shortDescription: d.shortDescription,
        description: d.description,
        category: d.category,
        propertyType: d.propertyType,
        structure: d.structure,
        collections: d.collections,
        country: d.location.country,
        state: d.location.state,
        city: d.location.city,
        address: d.location.address,
        postalCode: d.location.postalCode,
        lat: d.location.lat,
        lng: d.location.lng,
        mapX: d.location.mapX,
        mapY: d.location.mapY,
        coverImage: d.coverImage,
        pricePerNight: d.pricePerNight,
        weekendPrice: Math.max(d.pricePerNight, d.weekendPrice),
        seasonalMultiplier: d.seasonalMultiplier ?? null,
        cleaningFee: d.cleaningFee,
        maxGuests: d.maxGuests,
        bedrooms: d.bedrooms,
        beds: d.beds,
        bathrooms: d.bathrooms,
        minStay: d.minStay,
        maxStay: d.maxStay,
        instantBook: d.instantBook,
        cancellationPolicy: cancelMap[d.cancellationPolicy] || "MODERATE",
        houseRules: d.houseRules,
        checkInTime: d.checkInTime,
        checkOutTime: d.checkOutTime,
        rating: 5.0,
        reviewCount: 0,
        isFeatured: true,
        status: "APPROVED",
        images: {
          create: d.images.map((url, idx) => ({
            url,
            isCover: url === d.coverImage || idx === 0,
            sortOrder: idx,
          })),
        },
        amenities: {
          create: amenityRecords.map((am) => ({
            amenityId: am.id,
          })),
        },
      },
      include: {
        images: true,
        amenities: { include: { amenity: true } },
        blockedDates: true,
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "PROPERTY_APPROVED",
        title: "Property published on StayScape",
        message: `${created.title} is now live and discoverable by guests.`,
        link: `/property/${created.id}`,
      },
    });

    return NextResponse.json(
      { property: serializeProperty(created) },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/properties error:", err);
    return NextResponse.json(
      { error: "Failed to create property" },
      { status: 500 }
    );
  }
}
