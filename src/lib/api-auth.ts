import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireApiAuth(allowedRoles?: UserRole[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      error: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
      user: null,
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      avatar: true,
      phone: true,
      address: true,
      about: true,
      rewardPoints: true,
      referralCode: true,
      joinedAt: true,
      hostProfile: true,
    },
  });

  if (!dbUser) {
    return {
      error: NextResponse.json({ error: "User not found" }, { status: 401 }),
      user: null,
    };
  }

  if (dbUser.status === "SUSPENDED") {
    return {
      error: NextResponse.json(
        { error: "Account is suspended" },
        { status: 403 }
      ),
      user: null,
    };
  }

  if (allowedRoles && !allowedRoles.includes(dbUser.role)) {
    return {
      error: NextResponse.json(
        { error: "Forbidden: insufficient permissions" },
        { status: 403 }
      ),
      user: null,
    };
  }

  return { error: null, user: dbUser };
}
