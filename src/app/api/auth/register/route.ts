import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().min(8, "Enter a valid phone number"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password is too long"),
  role: z.enum(["guest", "host"]).optional().default("guest"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const targetRole = parsed.data.role === "host" ? "HOST" : "GUEST";
    if (targetRole === "HOST") {
      const settings = await prisma.platformSettings.findUnique({
        where: { id: "default" },
      });
      if (settings && !settings.allowNewHostRegistrations) {
        return NextResponse.json(
          { error: "New host registrations are currently paused by admin." },
          { status: 403 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const prefix =
      parsed.data.name
        .split(" ")[0]
        .replace(/[^a-zA-Z0-9]/g, "")
        .toUpperCase() || "STAY";
    const referralCode = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        phone: parsed.data.phone,
        passwordHash,
        avatar:
          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80",
        role: targetRole,
        status: "ACTIVE",
        address: "India",
        about: "New StayScape member excited to explore unique homestays.",
        rewardPoints: 500,
        referralCode,
        ...(targetRole === "HOST"
          ? {
              hostProfile: {
                create: {
                  isSuperhost: false,
                  verificationStatus: "PENDING",
                  hostingSince: String(new Date().getFullYear()),
                  responseRate: 100,
                  responseTime: "Within 1 hour",
                  bio: "New StayScape host.",
                },
              },
            }
          : {}),
        wishlists: {
          create: {
            name: "Saved Stays",
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        avatar: true,
        rewardPoints: true,
        referralCode: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Registration error:", err);
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("Can't reach database server") || msg.includes("P1001")) {
      return NextResponse.json(
        {
          error:
            "Database server is unreachable. Please ensure PostgreSQL is running.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "Could not register account" },
      { status: 500 }
    );
  }
}
