import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/api-auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  serviceFeePercent: z.number().int().min(0).max(25).optional(),
  taxPercent: z.number().int().min(0).max(30).optional(),
  pendingExpiryHours: z.number().int().min(1).max(168).optional(),
  allowNewHostRegistrations: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const { error, user } = await requireApiAuth(["ADMIN"]);
  if (error || !user) return error!;

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings" }, { status: 400 });
    }

    const updated = await prisma.platformSettings.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: {
        id: "default",
        ...parsed.data,
      },
    });

    return NextResponse.json({
      platformSettings: {
        platformName: updated.platformName,
        serviceFeePercent: updated.serviceFeePercent,
        taxPercent: updated.taxPercent,
        hostCommissionPercent: 0,
        instantBookDefault: updated.instantBookDefault,
        maintenanceMode: updated.maintenanceMode,
        allowNewHostRegistrations: updated.allowNewHostRegistrations,
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
