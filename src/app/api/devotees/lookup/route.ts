import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import { normalizePhone } from "@/lib/slots";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const rawPhone = req.nextUrl.searchParams.get("phone") || "";
  const eventId = req.nextUrl.searchParams.get("eventId") || "";
  const phone = normalizePhone(rawPhone);

  if (phone.length < 10) {
    return jsonError("Please enter a valid 10-digit phone number.", 400);
  }

  const devotee = await prisma.devotee.findUnique({
    where: { phone },
    include: {
      entries: {
        orderBy: { slotStartTime: "desc" },
        take: 15,
        include: {
          ashram: { select: { id: true, name: true, nameHi: true, city: true } },
          event: { select: { id: true, title: true } },
        },
      },
    },
  });

  if (!devotee) {
    return NextResponse.json({
      found: false,
      phone,
      nextTurnNumber: 1,
      nextLifetimeTurnNumber: 1,
      isRepeat: false,
    });
  }

  const nonMissedEntries = devotee.entries.filter((e) => e.status !== "MISSED");
  const eventTurnCount = eventId
    ? await prisma.pathEntry.count({
        where: {
          devoteeId: devotee.id,
          eventId,
          status: { not: "MISSED" },
        },
      })
    : nonMissedEntries.length;

  const lifetimeCount = await prisma.pathEntry.count({
    where: {
      devoteeId: devotee.id,
      status: { not: "MISSED" },
    },
  });

  return NextResponse.json({
    found: true,
    phone,
    devotee: {
      id: devotee.id,
      phone: devotee.phone,
      fullName: devotee.fullName,
      gender: devotee.gender,
      age: devotee.age,
      cityVillage: devotee.cityVillage,
      naamDikshaStatus: devotee.naamDikshaStatus,
    },
    priorEventTurns: eventTurnCount,
    priorLifetimeTurns: lifetimeCount,
    nextTurnNumber: eventTurnCount + 1,
    nextLifetimeTurnNumber: lifetimeCount + 1,
    isRepeat: eventTurnCount + 1 > 1 || lifetimeCount + 1 > 1,
    recentEntries: devotee.entries.map((e) => ({
      id: e.id,
      eventId: e.eventId,
      eventTitle: e.event.title,
      ashramName: e.ashram.name,
      slotIndex: e.slotIndex,
      slotStartTime: e.slotStartTime,
      slotEndTime: e.slotEndTime,
      turnNumber: e.turnNumber,
      status: e.status,
    })),
  });
}
