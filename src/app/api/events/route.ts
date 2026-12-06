import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import { ROLES } from "@/lib/rbac";
import { getTotalDaysCount, getTotalSlotsCount } from "@/lib/slots";

const createEventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  titleHi: z.string().trim().min(1).max(160),
  description: z.string().trim().max(500).optional(),
  startTime: z.string().min(4),
  endTime: z.string().min(4),
  slotDurationMinutes: z.number().int().min(10).max(240).default(30),
  maxPerSlot: z.number().int().min(1).max(10).default(1),
  status: z.enum(["UPCOMING", "ACTIVE", "COMPLETED"]).default("UPCOMING"),
});

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const events = await prisma.pathEvent.findMany({
    orderBy: [{ startTime: "desc" }],
    include: {
      createdBy: { select: { id: true, fullName: true, username: true } },
      _count: { select: { entries: true } },
    },
  });

  const enriched = events.map((ev) => ({
    ...ev,
    totalSlots: getTotalSlotsCount(ev),
    totalDays: getTotalDaysCount(ev),
  }));

  return NextResponse.json({ events: enriched });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (auth.user.role !== ROLES.SUPER_ADMIN) {
    return jsonError("Only Super Admin can launch synchronized Path Prakash events.", 403);
  }

  try {
    const body = await req.json();
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Invalid event details.", 400, parsed.error.flatten());
    }

    const startTime = new Date(parsed.data.startTime);
    const endTime = new Date(parsed.data.endTime);
    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      return jsonError("Invalid start or end timestamp.", 400);
    }
    if (endTime <= startTime) {
      return jsonError("End time must be after start time.", 400);
    }

    const event = await prisma.pathEvent.create({
      data: {
        title: parsed.data.title,
        titleHi: parsed.data.titleHi,
        description: parsed.data.description,
        startTime,
        endTime,
        slotDurationMinutes: parsed.data.slotDurationMinutes,
        maxPerSlot: parsed.data.maxPerSlot,
        timeZone: "Asia/Kolkata",
        status: parsed.data.status,
        createdById: auth.user.id,
      },
    });

    return NextResponse.json(
      {
        event: {
          ...event,
          totalSlots: getTotalSlotsCount(event),
          totalDays: getTotalDaysCount(event),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create event error:", err);
    return jsonError("Failed to create event.", 500);
  }
}
