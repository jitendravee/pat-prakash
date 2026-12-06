import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import {
  canAccessAnalytics,
  getAshramScopeWhere,
  getEntryScopeWhere,
} from "@/lib/rbac";
import { getSlotDayNumber, getTotalSlotsCount } from "@/lib/slots";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!canAccessAnalytics(auth.user)) {
    return jsonError(
      "Analytics are restricted to Ashram, State, and Super Admins.",
      403
    );
  }

  const sp = req.nextUrl.searchParams;
  const eventIdParam = sp.get("eventId") || undefined;
  const stateIdParam = sp.get("stateId") || undefined;
  const ashramIdParam = sp.get("ashramId") || undefined;
  const statusParam = sp.get("status") || undefined;
  const turnTypeParam = sp.get("turnType") || "all"; // "all" | "first" | "repeat"
  const dayParam = sp.get("day") ? Number(sp.get("day")) : undefined;

  // Validate ashramIdParam is inside caller's scope if passed
  if (ashramIdParam && ashramIdParam !== "ALL") {
    const allowed = await prisma.ashram.findFirst({
      where: { AND: [{ id: ashramIdParam }, getAshramScopeWhere(auth.user)] },
      select: { id: true },
    });
    if (!allowed) {
      return jsonError("You cannot view analytics for an ashram outside your scope.", 403);
    }
  }

  // Pick event (requested or active)
  const event = eventIdParam && eventIdParam !== "ALL"
    ? await prisma.pathEvent.findUnique({ where: { id: eventIdParam } })
    : await prisma.pathEvent.findFirst({
        where: { status: "ACTIVE" },
        orderBy: { startTime: "desc" },
      }) ??
      (await prisma.pathEvent.findFirst({ orderBy: { startTime: "desc" } }));

  const scopeWhere = getEntryScopeWhere(auth.user);
  const andClauses: Record<string, unknown>[] = [scopeWhere];
  if (event && eventIdParam !== "ALL") andClauses.push({ eventId: event.id });
  if (stateIdParam && stateIdParam !== "ALL") {
    andClauses.push({ ashram: { stateId: stateIdParam } });
  }
  if (ashramIdParam && ashramIdParam !== "ALL") {
    andClauses.push({ ashramId: ashramIdParam });
  }
  if (statusParam && statusParam !== "ALL") {
    andClauses.push({ status: statusParam });
  }
  if (turnTypeParam === "first") andClauses.push({ isRepeat: false });
  if (turnTypeParam === "repeat") andClauses.push({ isRepeat: true });

  const [entries, scopedAshrams] = await Promise.all([
    prisma.pathEntry.findMany({
      where: { AND: andClauses as never },
      include: {
        devotee: true,
        ashram: {
          include: {
            state: { select: { id: true, name: true, nameHi: true, code: true } },
          },
        },
        event: true,
        createdBy: {
          select: { id: true, username: true, fullName: true, role: true },
        },
      },
    }),
    prisma.ashram.findMany({
      where: {
        AND: [
          getAshramScopeWhere(auth.user),
          { isActive: true },
          stateIdParam && stateIdParam !== "ALL" ? { stateId: stateIdParam } : {},
          ashramIdParam && ashramIdParam !== "ALL" ? { id: ashramIdParam } : {},
        ],
      },
      include: {
        state: { select: { id: true, name: true, nameHi: true, code: true } },
      },
    }),
  ]);

  const filteredEntries =
    dayParam && !Number.isNaN(dayParam)
      ? entries.filter((e) => getSlotDayNumber(e.event, e.slotIndex) === dayParam)
      : entries;

  const uniqueDevoteeIds = new Set<string>();
  let repeatEntries = 0;
  let completedCount = 0;
  let arrivedCount = 0;
  let scheduledCount = 0;
  let missedCount = 0;

  const ashramMap = new Map<
    string,
    {
      ashramId: string;
      ashramName: string;
      ashramNameHi: string;
      city: string;
      stateName: string;
      stateCode: string;
      totalEntries: number;
      firstTimeCount: number;
      repeatCount: number;
      completedCount: number;
      arrivedCount: number;
      scheduledCount: number;
      missedCount: number;
      uniqueDevotees: Set<string>;
    }
  >();

  for (const a of scopedAshrams) {
    ashramMap.set(a.id, {
      ashramId: a.id,
      ashramName: a.name,
      ashramNameHi: a.nameHi,
      city: a.city,
      stateName: a.state.name,
      stateCode: a.state.code,
      totalEntries: 0,
      firstTimeCount: 0,
      repeatCount: 0,
      completedCount: 0,
      arrivedCount: 0,
      scheduledCount: 0,
      missedCount: 0,
      uniqueDevotees: new Set(),
    });
  }

  const stateMap = new Map<
    string,
    {
      stateId: string;
      stateName: string;
      stateNameHi: string;
      code: string;
      totalEntries: number;
      firstTimeCount: number;
      repeatCount: number;
      completedCount: number;
      missedCount: number;
      ashramIds: Set<string>;
    }
  >();

  const operatorMap = new Map<
    string,
    {
      userId: string;
      username: string;
      fullName: string;
      role: string;
      ashramName: string;
      totalLogged: number;
      completedLogged: number;
      arrivedLogged: number;
      repeatLogged: number;
    }
  >();

  const repeatDevoteeMap = new Map<
    string,
    {
      devoteeId: string;
      fullName: string;
      phone: string;
      cityVillage: string;
      ashramName: string;
      turnsCount: number;
      completedTurns: number;
    }
  >();

  // Day & Hour bucket distribution (in IST)
  const dayBuckets = new Map<
    string,
    { label: string; total: number; completed: number; repeat: number; missed: number }
  >();

  for (const e of filteredEntries) {
    uniqueDevoteeIds.add(e.devoteeId);
    if (e.isRepeat) repeatEntries++;
    if (e.status === "COMPLETED") completedCount++;
    else if (e.status === "ARRIVED") arrivedCount++;
    else if (e.status === "SCHEDULED") scheduledCount++;
    else if (e.status === "MISSED") missedCount++;

    // Ashram agg
    const aRow = ashramMap.get(e.ashramId);
    if (aRow) {
      aRow.totalEntries++;
      aRow.uniqueDevotees.add(e.devoteeId);
      if (e.isRepeat) aRow.repeatCount++;
      else aRow.firstTimeCount++;
      if (e.status === "COMPLETED") aRow.completedCount++;
      else if (e.status === "ARRIVED") aRow.arrivedCount++;
      else if (e.status === "SCHEDULED") aRow.scheduledCount++;
      else if (e.status === "MISSED") aRow.missedCount++;
    }

    // State agg
    const st = e.ashram.state;
    const sRow = stateMap.get(st.id) ?? {
      stateId: st.id,
      stateName: st.name,
      stateNameHi: st.nameHi,
      code: st.code,
      totalEntries: 0,
      firstTimeCount: 0,
      repeatCount: 0,
      completedCount: 0,
      missedCount: 0,
      ashramIds: new Set<string>(),
    };
    sRow.totalEntries++;
    if (e.isRepeat) sRow.repeatCount++;
    else sRow.firstTimeCount++;
    if (e.status === "COMPLETED") sRow.completedCount++;
    if (e.status === "MISSED") sRow.missedCount++;
    sRow.ashramIds.add(e.ashramId);
    stateMap.set(st.id, sRow);

    // Operator agg
    const opKey = e.createdBy.id;
    const opRow = operatorMap.get(opKey) ?? {
      userId: e.createdBy.id,
      username: e.createdBy.username,
      fullName: e.createdBy.fullName,
      role: e.createdBy.role,
      ashramName: e.ashram.name,
      totalLogged: 0,
      completedLogged: 0,
      arrivedLogged: 0,
      repeatLogged: 0,
    };
    opRow.totalLogged++;
    if (e.status === "COMPLETED") opRow.completedLogged++;
    if (e.status === "ARRIVED") opRow.arrivedLogged++;
    if (e.isRepeat) opRow.repeatLogged++;
    operatorMap.set(opKey, opRow);

    // Repeat devotee leaderboard
    const dRow = repeatDevoteeMap.get(e.devoteeId) ?? {
      devoteeId: e.devoteeId,
      fullName: e.devotee.fullName,
      phone: e.devotee.phone,
      cityVillage: e.devotee.cityVillage,
      ashramName: e.ashram.name,
      turnsCount: 0,
      completedTurns: 0,
    };
    if (e.status !== "MISSED") dRow.turnsCount++;
    if (e.status === "COMPLETED") dRow.completedTurns++;
    repeatDevoteeMap.set(e.devoteeId, dRow);

    // Day-Time bucket (e.g., "Day 1 (06-12)", "Day 1 (12-18)", etc.)
    const dayNum = getSlotDayNumber(e.event, e.slotIndex);
    const istHour = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        hour12: false,
      }).format(e.slotStartTime)
    );
    const block =
      istHour < 6
        ? "00–06"
        : istHour < 12
          ? "06–12"
          : istHour < 18
            ? "12–18"
            : "18–24";
    const bucketKey = `D${dayNum} ${block}`;
    const bRow = dayBuckets.get(bucketKey) ?? {
      label: bucketKey,
      total: 0,
      completed: 0,
      repeat: 0,
      missed: 0,
    };
    bRow.total++;
    if (e.status === "COMPLETED" || e.status === "ARRIVED") bRow.completed++;
    if (e.isRepeat) bRow.repeat++;
    if (e.status === "MISSED") bRow.missed++;
    dayBuckets.set(bucketKey, bRow);
  }

  const totalEntries = filteredEntries.length;
  const attendedBase = completedCount + arrivedCount + missedCount;
  const attendanceRate =
    attendedBase > 0
      ? Math.round(((completedCount + arrivedCount) / attendedBase) * 100)
      : 0;

  const slotsPerAshram = event ? getTotalSlotsCount(event) : 144;
  const totalPossibleSlots = Math.max(1, scopedAshrams.length * slotsPerAshram);
  const activeBooked = totalEntries - missedCount;
  const slotCoverageRate = Math.min(
    100,
    Math.round((activeBooked / totalPossibleSlots) * 100)
  );

  const byAshram = Array.from(ashramMap.values())
    .map((a) => ({
      ...a,
      uniqueDevotees: a.uniqueDevotees.size,
      attendanceRate:
        a.completedCount + a.arrivedCount + a.missedCount > 0
          ? Math.round(
              ((a.completedCount + a.arrivedCount) /
                (a.completedCount + a.arrivedCount + a.missedCount)) *
                100
            )
          : 0,
    }))
    .sort((a, b) => b.totalEntries - a.totalEntries);

  const byState = Array.from(stateMap.values())
    .map((s) => ({
      ...s,
      ashramCount: s.ashramIds.size,
      ashramIds: undefined,
    }))
    .sort((a, b) => b.totalEntries - a.totalEntries);

  const byOperator = Array.from(operatorMap.values()).sort(
    (a, b) => b.totalLogged - a.totalLogged
  );

  const topRepeatDevotees = Array.from(repeatDevoteeMap.values())
    .filter((d) => d.turnsCount >= 2)
    .sort((a, b) => b.turnsCount - a.turnsCount)
    .slice(0, 15);

  const byStatus = [
    { name: "Completed", value: completedCount, color: "#15803d" },
    { name: "Arrived", value: arrivedCount, color: "#d95f02" },
    { name: "Scheduled", value: scheduledCount, color: "#4338ca" },
    { name: "Missed", value: missedCount, color: "#be123c" },
  ];

  const byTimeBlock = Array.from(dayBuckets.values());

  return NextResponse.json({
    event: event
      ? {
          id: event.id,
          title: event.title,
          titleHi: event.titleHi,
          slotDurationMinutes: event.slotDurationMinutes,
          totalSlots: slotsPerAshram,
        }
      : null,
    summary: {
      totalEntries,
      uniqueDevotees: uniqueDevoteeIds.size,
      repeatEntries,
      repeatRate:
        totalEntries > 0 ? Math.round((repeatEntries / totalEntries) * 100) : 0,
      completedCount,
      arrivedCount,
      scheduledCount,
      missedCount,
      attendanceRate,
      slotCoverageRate,
      totalPossibleSlots,
    },
    byState,
    byAshram,
    byStatus,
    byTimeBlock,
    byOperator,
    topRepeatDevotees,
  });
}
