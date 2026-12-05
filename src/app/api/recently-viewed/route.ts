import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  propertyId: z.string().min(1),
});

export async function POST(req: Request) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid propertyId" }, { status: 400 });
    }

    await prisma.recentlyViewed.upsert({
      where: {
        userId_propertyId: {
          userId: user.id,
          propertyId: parsed.data.propertyId,
        },
      },
      update: { viewedAt: new Date() },
      create: {
        userId: user.id,
        propertyId: parsed.data.propertyId,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/recently-viewed error:", err);
    return NextResponse.json({ error: "Failed to record view" }, { status: 500 });
  }
}
