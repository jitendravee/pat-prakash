import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import {
  canCheckInEntry,
  getAshramScopeWhere,
  getEntryScopeWhere,
  ROLES,
} from "@/lib/rbac";
import {
  getSlotDayNumber,
  getSlotTimes,
  getTotalSlotsCount,
  normalizePhone,
} from "@/lib/slots";

const createEntrySchema = z.object({
  eventId: z.string().trim().min(1),
  ashramId: z.string().trim().min(1).optional(),
  slotIndex: z.number().int().min(0),
  phone: z.string().trim().min(10).max(20),
  fullName: z.string().trim().min(2).max(120),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  age: z.number().int().min(5).max(110).nullable().optional(),
  cityVillage: z.string().trim().min(2).max(100),
  naamDikshaStatus: z.enum([
    "TAKEN",
    "NOT_TAKEN",
    "FIRST_MANTRA",
    "SATNAAM",
    "SARNAAM",
  ]),
  status: z.enum(["SCHEDULED", "ARRIVED", "COMPLETED", "MISSED"]).default("SCHEDULED"),
  actualArrivalTime: z.string().nullable().optional(),
  remarks: z.string().trim().max(400).nullable().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const sp = req.nextUrl.searchParams;
  const eventId = sp.get("eventId") || undefined;
  const stateId = sp.get("stateId") || undefined;
  const ashramId = sp.get("ashramId") || undefined;
  const status = sp.get("status") || undefined;
  const isRepeatParam = sp.get("isRepeat") || undefined;
  const createdById = sp.get("createdById") || undefined;
  const dayParam = sp.get("day") ? Number(sp.get("day")) : undefined;
  const search = sp.get("search")?.trim() || undefined;

  const scopeWhere = getEntryScopeWhere(auth.user);

  // If operator/ashram admin explicitly passes an ashramId outside their scope, reject cleanly
  if (ashramId && ashramId !== "ALL") {
    const allowedAshram = await prisma.ashram.findFirst({
      where: { AND: [{ id: ashramId }, getAshramScopeWhere(auth.user)] },
      select: { id: true },
    });
    if (!allowedAshram) {
      return jsonError("You do not have access to entries for this ashram.", 403);
    }
  }

  const andClauses: Record<string, unknown>[] = [scopeWhere];
  if (eventId && eventId !== "ALL") andClauses.push({ eventId });
  if (ashramId && ashramId !== "ALL") andClauses.push({ ashramId });
  if (stateId && stateId !== "ALL") andClauses.push({ ashram: { stateId } });
  if (status && status !== "ALL") andClauses.push({ status });
  if (createdById && createdById !== "ALL") andClauses.push({ createdById });
  if (isRepeatParam === "true") andClauses.push({ isRepeat: true });
  if (isRepeatParam === "false") andClauses.push({ isRepeat: false });
  if (search) {
    andClauses.push({
      OR: [
        { devotee: { fullName: { contains: search } } },
        { devotee: { phone: { contains: search } } },
        { devotee: { cityVillage: { contains: search } } },
        { remarks: { contains: search } },
      ],
    });
  }

  const entries = await prisma.pathEntry.findMany({
    where: { AND: andClauses as never },
    orderBy: [{ slotIndex: "asc" }, { createdAt: "asc" }],
    include: {
      devotee: true,
      ashram: {
        select: {
          id: true,
          name: true,
          nameHi: true,
          city: true,
          stateId: true,
          state: { select: { id: true, name: true, nameHi: true, code: true } },
        },
      },
      event: {
        select: {
          id: true,
          title: true,
          titleHi: true,
          startTime: true,
          endTime: true,
          slotDurationMinutes: true,
          timeZone: true,
        },
      },
      createdBy: {
        select: { id: true, username: true, fullName: true, role: true },
      },
      updatedBy: {
        select: { id: true, username: true, fullName: true },
      },
    },
  });

  const filteredByDay =
    dayParam && !Number.isNaN(dayParam)
      ? entries.filter(
          (e) => getSlotDayNumber(e.event, e.slotIndex) === dayParam
        )
      : entries;

  return NextResponse.json({ entries: filteredByDay });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createEntrySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Please check the devotee and slot details.", 400, parsed.error.flatten());
    }

    const data = parsed.data;
    const phone = normalizePhone(data.phone);
    if (phone.length !== 10) {
      return jsonError("Phone number must contain 10 digits.", 400);
    }

    // Resolve target ashramId based on role scope
    let targetAshramId = data.ashramId;
    if (
      auth.user.role === ROLES.OPERATOR ||
      auth.user.role === ROLES.ASHRAM_ADMIN
    ) {
      targetAshramId = auth.user.ashramId ?? undefined;
    }

    if (!targetAshramId) {
      return jsonError("Please select an ashram for this Path Prakash slot.", 400);
    }

    const ashram = await prisma.ashram.findUnique({
      where: { id: targetAshramId },
      select: { id: true, stateId: true, isActive: true, name: true },
    });
    if (!ashram || !ashram.isActive) {
      return jsonError("Selected ashram is not active or not found.", 404);
    }

    if (!canCheckInEntry(auth.user, ashram.id, ashram.stateId)) {
      return jsonError("You cannot log entries for an ashram outside your scope.", 403);
    }

    const event = await prisma.pathEvent.findUnique({
      where: { id: data.eventId },
    });
    if (!event) {
      return jsonError("Path Prakash event not found.", 404);
    }

    const totalSlots = getTotalSlotsCount(event);
    if (data.slotIndex < 0 || data.slotIndex >= totalSlots) {
      return jsonError(
        `Slot index must be between 0 and ${Math.max(0, totalSlots - 1)}.`,
        400
      );
    }

    // Check slot capacity (MISSED entries free up the slot)
    const activeSlotEntries = await prisma.pathEntry.findMany({
      where: {
        eventId: event.id,
        ashramId: ashram.id,
        slotIndex: data.slotIndex,
        status: { not: "MISSED" },
      },
      include: { devotee: { select: { phone: true, fullName: true } } },
    });

    if (activeSlotEntries.length >= event.maxPerSlot) {
      return jsonError(
        `Slot #${data.slotIndex + 1} at ${ashram.name} is already assigned to ${activeSlotEntries[0]?.devotee.fullName ?? "another devotee"}. Choose an open slot or mark the existing one Missed.`,
        409
      );
    }

    // Upsert devotee by phone
    const devotee = await prisma.devotee.upsert({
      where: { phone },
      create: {
        phone,
        fullName: data.fullName,
        gender: data.gender,
        age: data.age ?? null,
        cityVillage: data.cityVillage,
        naamDikshaStatus: data.naamDikshaStatus,
      },
      update: {
        fullName: data.fullName,
        gender: data.gender,
        age: data.age ?? null,
        cityVillage: data.cityVillage,
        naamDikshaStatus: data.naamDikshaStatus,
      },
    });

    // Block same devotee twice in same active slot
    if (activeSlotEntries.some((e) => e.devoteeId === devotee.id)) {
      return jsonError(
        "This devotee is already scheduled in this exact slot.",
        409
      );
    }

    // Calculate turn numbers (excluding MISSED)
    const [priorEventTurns, priorLifetimeTurns] = await Promise.all([
      prisma.pathEntry.count({
        where: {
          devoteeId: devotee.id,
          eventId: event.id,
          status: { not: "MISSED" },
        },
      }),
      prisma.pathEntry.count({
        where: {
          devoteeId: devotee.id,
          status: { not: "MISSED" },
        },
      }),
    ]);

    const turnNumber = priorEventTurns + 1;
    const lifetimeTurnNumber = priorLifetimeTurns + 1;
    const isRepeat = turnNumber > 1 || lifetimeTurnNumber > 1;

    const { slotStartTime, slotEndTime } = getSlotTimes(event, data.slotIndex);

    let actualArrivalTime: Date | null = null;
    let actualCompletionTime: Date | null = null;
    if (data.status === "ARRIVED") {
      actualArrivalTime = data.actualArrivalTime
        ? new Date(data.actualArrivalTime)
        : new Date();
    } else if (data.status === "COMPLETED") {
      actualArrivalTime = data.actualArrivalTime
        ? new Date(data.actualArrivalTime)
        : slotStartTime;
      actualCompletionTime = new Date();
    }

    const entry = await prisma.pathEntry.create({
      data: {
        eventId: event.id,
        ashramId: ashram.id,
        devoteeId: devotee.id,
        slotIndex: data.slotIndex,
        slotStartTime,
        slotEndTime,
        turnNumber,
        lifetimeTurnNumber,
        isRepeat,
        status: data.status,
        actualArrivalTime,
        actualCompletionTime,
        remarks: data.remarks || null,
        createdById: auth.user.id,
        updatedById: auth.user.id,
      },
      include: {
        devotee: true,
        ashram: {
          select: {
            id: true,
            name: true,
            nameHi: true,
            city: true,
            stateId: true,
            state: { select: { id: true, name: true, nameHi: true, code: true } },
          },
        },
        createdBy: {
          select: { id: true, username: true, fullName: true, role: true },
        },
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("Create entry error:", err);
    return jsonError("Failed to save Path Prakash entry.", 500);
  }
}
