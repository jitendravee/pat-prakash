import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTotalSlotsCount } from "@/lib/slots";

/**
 * Public landing page overview — exposes aggregate statistics and ashram locations ONLY.
 * Zero devotee PII is returned.
 */
export async function GET() {
  try {
    const [activeEvent, states, totalEntries, repeatEntries] = await Promise.all([
      prisma.pathEvent.findFirst({
        where: { status: { in: ["ACTIVE", "UPCOMING"] } },
        orderBy: [{ status: "asc" }, { startTime: "asc" }],
        select: {
          id: true,
          title: true,
          titleHi: true,
          description: true,
          startTime: true,
          endTime: true,
          slotDurationMinutes: true,
          timeZone: true,
          status: true,
        },
      }),
      prisma.state.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          nameHi: true,
          code: true,
          ashrams: {
            where: { isActive: true },
            orderBy: { name: "asc" },
            select: {
              id: true,
              name: true,
              nameHi: true,
              city: true,
              address: true,
            },
          },
        },
      }),
      prisma.pathEntry.count({
        where: { status: { not: "MISSED" } },
      }),
      prisma.pathEntry.count({
        where: { isRepeat: true, status: { not: "MISSED" } },
      }),
    ]);

    const ashramCount = states.reduce((acc, s) => acc + s.ashrams.length, 0);

    return NextResponse.json({
      activeEvent: activeEvent
        ? {
            ...activeEvent,
            totalSlots: getTotalSlotsCount(activeEvent),
          }
        : null,
      states,
      stats: {
        stateCount: states.length,
        ashramCount,
        totalEntries,
        repeatEntries,
      },
    });
  } catch (err) {
    console.error("Public overview error:", err);
    return NextResponse.json(
      { error: "Failed to load overview" },
      { status: 500 }
    );
  }
}
