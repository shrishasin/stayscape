import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().min(6).optional(),
  address: z.string().trim().min(2).optional(),
  about: z.string().max(1000).optional(),
  avatar: z.string().url().optional(),
  responseTime: z.string().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).optional(),
});

export async function GET() {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      avatar: user.avatar || "",
      role: user.role.toLowerCase(),
      status: user.status.toLowerCase(),
      address: user.address || "",
      about: user.about || "",
      joinedAt: user.joinedAt.toISOString().slice(0, 10),
      rewardPoints: user.rewardPoints,
      referralCode: user.referralCode || "",
      isSuperhost: user.hostProfile?.isSuperhost ?? false,
      hostVerificationStatus:
        user.hostProfile?.verificationStatus.toLowerCase() ?? undefined,
      hostingSince: user.hostProfile?.hostingSince ?? undefined,
      responseRate: user.hostProfile?.responseRate ?? undefined,
      responseTime: user.hostProfile?.responseTime ?? undefined,
    },
  });
}

export async function PATCH(req: Request) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    let nextPasswordHash: string | undefined;

    if (data.newPassword) {
      const fullUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      if (!data.currentPassword || !fullUser?.passwordHash) {
        return NextResponse.json(
          { error: "Current password is required to set a new password" },
          { status: 400 }
        );
      }
      const matches = await bcrypt.compare(
        data.currentPassword,
        fullUser.passwordHash
      );
      if (!matches) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 400 }
        );
      }
      nextPasswordHash = await bcrypt.hash(data.newPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.about !== undefined ? { about: data.about } : {}),
        ...(data.avatar ? { avatar: data.avatar } : {}),
        ...(nextPasswordHash ? { passwordHash: nextPasswordHash } : {}),
      },
      include: { hostProfile: true },
    });

    if (user.role === "HOST" && (data.responseTime || data.about !== undefined)) {
      await prisma.hostProfile.upsert({
        where: { userId: user.id },
        update: {
          ...(data.responseTime ? { responseTime: data.responseTime } : {}),
          ...(data.about !== undefined ? { bio: data.about } : {}),
        },
        create: {
          userId: user.id,
          responseTime: data.responseTime || "Within 1 hour",
          bio: data.about || "",
        },
      });
    }

    return NextResponse.json({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone || "",
        avatar: updated.avatar || "",
        role: updated.role.toLowerCase(),
        status: updated.status.toLowerCase(),
        address: updated.address || "",
        about: updated.about || "",
        rewardPoints: updated.rewardPoints,
        referralCode: updated.referralCode || "",
      },
    });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json(
      { error: "Could not update profile" },
      { status: 500 }
    );
  }
}
