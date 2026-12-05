import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeUser } from "@/lib/serializers";

const patchUserSchema = z.object({
  userId: z.string().min(1),
  toggleStatus: z.boolean().optional(),
  role: z.enum(["guest", "host", "admin"]).optional(),
});

export async function PATCH(req: Request) {
  const { error, user } = await requireApiAuth(["ADMIN"]);
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { userId, toggleStatus, role } = parsed.data;
    const target = await prisma.user.findUnique({
      where: { id: userId },
      include: { hostProfile: true },
    });

    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const nextStatus = toggleStatus
      ? target.status === "ACTIVE"
        ? "SUSPENDED"
        : "ACTIVE"
      : target.status;

    const nextRole = role
      ? (role.toUpperCase() as "GUEST" | "HOST" | "ADMIN")
      : target.role;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        status: nextStatus,
        role: nextRole,
        ...(nextRole === "HOST" && !target.hostProfile
          ? {
              hostProfile: {
                create: {
                  verificationStatus: "VERIFIED",
                  hostingSince: String(new Date().getFullYear()),
                  responseRate: 98,
                  responseTime: "Within 1 hour",
                },
              },
            }
          : {}),
      },
      include: { hostProfile: true },
    });

    return NextResponse.json({ user: serializeUser(updated) });
  } catch (err) {
    console.error("PATCH /api/admin/users error:", err);
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}
