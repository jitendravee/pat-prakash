import React from "react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getTotalSlotsCount } from "@/lib/slots";
import { LandingPageClient } from "@/components/LandingPageClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [user, activeEvent, states, totalEntries, repeatEntries] =
    await Promise.all([
      getCurrentUser(),
      prisma.pathEvent.findFirst({
        where: { status: { in: ["ACTIVE", "UPCOMING"] } },
        orderBy: [{ status: "asc" }, { startTime: "asc" }],
      }),
      prisma.state.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        include: {
          ashrams: {
            where: { isActive: true },
            orderBy: { name: "asc" },
          },
        },
      }),
      prisma.pathEntry.count({ where: { status: { not: "MISSED" } } }),
      prisma.pathEntry.count({
        where: { isRepeat: true, status: { not: "MISSED" } },
      }),
    ]);

  const ashramCount = states.reduce((sum, s) => sum + s.ashrams.length, 0);

  return (
    <LandingPageClient
      isLoggedIn={Boolean(user)}
      activeEvent={
        activeEvent
          ? {
              id: activeEvent.id,
              title: activeEvent.title,
              titleHi: activeEvent.titleHi,
              description: activeEvent.description,
              startTime: activeEvent.startTime.toISOString(),
              endTime: activeEvent.endTime.toISOString(),
              slotDurationMinutes: activeEvent.slotDurationMinutes,
              status: activeEvent.status,
              totalSlots: getTotalSlotsCount(activeEvent),
            }
          : null
      }
      states={states.map((s) => ({
        id: s.id,
        name: s.name,
        nameHi: s.nameHi,
        code: s.code,
        ashrams: s.ashrams.map((a) => ({
          id: a.id,
          name: a.name,
          nameHi: a.nameHi,
          city: a.city,
          address: a.address,
        })),
      }))}
      stats={{
        stateCount: states.length,
        ashramCount,
        totalEntries,
        repeatEntries,
      }}
    />
  );
}
