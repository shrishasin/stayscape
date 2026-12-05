import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const supportSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().trim().email("Enter a valid email"),
  category: z.string().trim().min(1),
  bookingId: z.string().trim().optional(),
  message: z
    .string()
    .trim()
    .min(10, "Please describe your question (min 10 characters)"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = supportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid inquiry data" },
        { status: 400 }
      );
    }

    const session = await auth();
    const ticketCode = `SUP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketCode,
        userId: session?.user?.id ?? null,
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        category: parsed.data.category,
        bookingId: parsed.data.bookingId || null,
        message: parsed.data.message,
      },
    });

    return NextResponse.json(
      { ticketCode: ticket.ticketCode, id: ticket.id },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/support error:", err);
    return NextResponse.json(
      { error: "Failed to submit support inquiry" },
      { status: 500 }
    );
  }
}
