import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, requireAuth } from "@/lib/api-response";
import {
  canAccessAnalytics,
  getAshramScopeWhere,
  getEntryScopeWhere,
} from "@/lib/rbac";
import { formatIstDateTime, formatIstTime, getSlotDayNumber } from "@/lib/slots";

function csvEscape(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  if (!canAccessAnalytics(auth.user)) {
    return jsonError("Only Admins can export CSV reports.", 403);
  }

  const sp = req.nextUrl.searchParams;
  const eventId = sp.get("eventId") || undefined;
  const stateId = sp.get("stateId") || undefined;
  const ashramId = sp.get("ashramId") || undefined;
  const status = sp.get("status") || undefined;
  const turnType = sp.get("turnType") || "all";
  const dayParam = sp.get("day") ? Number(sp.get("day")) : undefined;

  if (ashramId && ashramId !== "ALL") {
    const allowed = await prisma.ashram.findFirst({
      where: { AND: [{ id: ashramId }, getAshramScopeWhere(auth.user)] },
      select: { id: true },
    });
    if (!allowed) {
      return jsonError("Cannot export data outside your ashram scope.", 403);
    }
  }

  const andClauses: Record<string, unknown>[] = [getEntryScopeWhere(auth.user)];
  if (eventId && eventId !== "ALL") andClauses.push({ eventId });
  if (stateId && stateId !== "ALL") andClauses.push({ ashram: { stateId } });
  if (ashramId && ashramId !== "ALL") andClauses.push({ ashramId });
  if (status && status !== "ALL") andClauses.push({ status });
  if (turnType === "first") andClauses.push({ isRepeat: false });
  if (turnType === "repeat") andClauses.push({ isRepeat: true });

  const entries = await prisma.pathEntry.findMany({
    where: { AND: andClauses as never },
    orderBy: [{ ashram: { name: "asc" } }, { slotIndex: "asc" }],
    include: {
      devotee: true,
      ashram: {
        include: { state: true },
      },
      event: true,
      createdBy: { select: { fullName: true, username: true } },
    },
  });

  const filtered =
    dayParam && !Number.isNaN(dayParam)
      ? entries.filter((e) => getSlotDayNumber(e.event, e.slotIndex) === dayParam)
      : entries;

  const headers = [
    "Event",
    "State",
    "Ashram",
    "Day",
    "Slot #",
    "Slot Time (IST)",
    "Devotee Name",
    "Phone",
    "Gender",
    "Age",
    "City/Village",
    "Naam Diksha Status",
    "Event Turn #",
    "Lifetime Turn #",
    "Repeat Seva",
    "Status",
    "Actual Arrival (IST)",
    "Remarks",
    "Logged By Operator",
  ];

  const rows = filtered.map((e) => [
    e.event.title,
    e.ashram.state.name,
    e.ashram.name,
    `Day ${getSlotDayNumber(e.event, e.slotIndex)}`,
    e.slotIndex + 1,
    `${formatIstTime(e.slotStartTime)} - ${formatIstTime(e.slotEndTime)}`,
    e.devotee.fullName,
    e.devotee.phone,
    e.devotee.gender,
    e.devotee.age ?? "",
    e.devotee.cityVillage,
    e.devotee.naamDikshaStatus,
    e.turnNumber,
    e.lifetimeTurnNumber,
    e.isRepeat ? "YES (Repeat)" : "NO (1st)",
    e.status,
    e.actualArrivalTime ? formatIstDateTime(e.actualArrivalTime) : "",
    e.remarks ?? "",
    `${e.createdBy.fullName} (@${e.createdBy.username})`,
  ]);

  const csvLines = [
    headers.map(csvEscape).join(","),
    ...rows.map((r) => r.map(csvEscape).join(",")),
  ].join("\r\n");

  const csvWithBom = `\uFEFF${csvLines}`;

  return new NextResponse(csvWithBom, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="path-prakash-seva-report.csv"`,
    },
  });
}
