import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  userId: z.string().min(1),
  status: z.enum(["verified", "pending", "rejected"]),
});

export async function PATCH(req: Request) {
  const { error, user } = await requireApiAuth(["ADMIN"]);
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const verificationStatus = parsed.data.status.toUpperCase() as
      | "VERIFIED"
      | "PENDING"
      | "REJECTED";

    const profile = await prisma.hostProfile.upsert({
      where: { userId: parsed.data.userId },
      update: { verificationStatus },
      create: {
        userId: parsed.data.userId,
        verificationStatus,
        hostingSince: String(new Date().getFullYear()),
      },
    });

    return NextResponse.json({ hostProfile: profile });
  } catch (err) {
    console.error("PATCH /api/admin/hosts error:", err);
    return NextResponse.json(
      { error: "Failed to update host verification" },
      { status: 500 }
    );
  }
}
