import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const toggleSchema = z.object({
  propertyId: z.string().min(1),
});

export async function GET() {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  const wishlist = await prisma.wishlist.findUnique({
    where: { userId: user.id },
    include: { items: true },
  });

  return NextResponse.json({
    wishlistIds: wishlist ? wishlist.items.map((i) => i.propertyId) : [],
  });
}

export async function POST(req: Request) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid propertyId" }, { status: 400 });
    }

    const wishlist = await prisma.wishlist.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, name: "Saved Stays" },
    });

    const existing = await prisma.wishlistItem.findUnique({
      where: {
        wishlistId_propertyId: {
          wishlistId: wishlist.id,
          propertyId: parsed.data.propertyId,
        },
      },
    });

    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false });
    }

    await prisma.wishlistItem.create({
      data: {
        wishlistId: wishlist.id,
        propertyId: parsed.data.propertyId,
      },
    });

    return NextResponse.json({ saved: true });
  } catch (err) {
    console.error("POST /api/wishlist error:", err);
    return NextResponse.json(
      { error: "Failed to update wishlist" },
      { status: 500 }
    );
  }
}
