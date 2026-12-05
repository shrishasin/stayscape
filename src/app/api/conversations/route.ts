import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";
import { serializeConversation, serializeMessage } from "@/lib/serializers";

const sendSchema = z.object({
  receiverId: z.string().min(1),
  text: z.string().trim().min(1),
  propertyId: z.string().optional(),
});

const readSchema = z.object({
  conversationId: z.string().min(1),
});

export async function GET() {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  const conversations = await prisma.conversation.findMany({
    where: {
      participants: { some: { userId: user.id } },
    },
    include: {
      participants: true,
      messages: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { lastMessageAt: "desc" },
  });

  return NextResponse.json({
    conversations: conversations.map(serializeConversation),
    messages: conversations.flatMap((c) =>
      c.messages.map((m) => serializeMessage(m, c.propertyId))
    ),
  });
}

export async function POST(req: Request) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = sendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    const { receiverId, text, propertyId } = parsed.data;

    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true, role: true },
    });
    if (!receiver) {
      return NextResponse.json(
        { error: "Recipient not found" },
        { status: 404 }
      );
    }

    // Find existing conversation between these two participants (optionally matching propertyId)
    const candidates = await prisma.conversation.findMany({
      where: {
        AND: [
          { participants: { some: { userId: user.id } } },
          { participants: { some: { userId: receiverId } } },
        ],
      },
      include: { participants: true },
    });

    let conv =
      candidates.find((c) => !propertyId || !c.propertyId || c.propertyId === propertyId) ||
      null;

    const result = await prisma.$transaction(async (tx) => {
      if (!conv) {
        conv = await tx.conversation.create({
          data: {
            propertyId: propertyId ?? null,
            lastMessageAt: new Date(),
            participants: {
              create: [{ userId: user.id }, { userId: receiverId }],
            },
          },
          include: { participants: true },
        });
      } else {
        conv = await tx.conversation.update({
          where: { id: conv.id },
          data: { lastMessageAt: new Date() },
          include: { participants: true },
        });
      }

      const msg = await tx.message.create({
        data: {
          conversationId: conv.id,
          senderId: user.id,
          receiverId,
          text,
        },
      });

      await tx.notification.create({
        data: {
          userId: receiverId,
          type: "NEW_MESSAGE",
          title: `New message from ${user.name}`,
          message: text.length > 80 ? `${text.slice(0, 77)}...` : text,
          link:
            receiver.role === "HOST"
              ? "/host/messages"
              : "/account?tab=messages",
        },
      });

      return { conv, msg };
    });

    return NextResponse.json(
      {
        conversation: serializeConversation(result.conv),
        message: serializeMessage(result.msg, result.conv.propertyId),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/conversations error:", err);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const { error, user } = await requireApiAuth();
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = readSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid conversationId" }, { status: 400 });
    }

    await prisma.message.updateMany({
      where: {
        conversationId: parsed.data.conversationId,
        receiverId: user.id,
        read: false,
      },
      data: { read: true },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/conversations error:", err);
    return NextResponse.json({ error: "Failed to mark read" }, { status: 500 });
  }
}
