import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import { ROLES } from "@/lib/rbac";
import { getTotalDaysCount, getTotalSlotsCount } from "@/lib/slots";

const patchEventSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  titleHi: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(500).optional(),
  status: z.enum(["UPCOMING", "ACTIVE", "COMPLETED"]).optional(),
  maxPerSlot: z.number().int().min(1).max(10).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (auth.user.role !== ROLES.SUPER_ADMIN) {
    return jsonError("Only Super Admin can update events.", 403);
  }

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = patchEventSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid event update.", 400, parsed.error.flatten());
    }

    const event = await prisma.pathEvent.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({
      event: {
        ...event,
        totalSlots: getTotalSlotsCount(event),
        totalDays: getTotalDaysCount(event),
      },
    });
  } catch (err) {
    console.error("Update event error:", err);
    return jsonError("Event not found or update failed.", 404);
  }
}
