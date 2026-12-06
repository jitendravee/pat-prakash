import { formatZonedDate, formatZonedDateTime, formatZonedTime } from "./temporal";

export interface EventTimeSpec {
  startTime: Date | string;
  endTime: Date | string;
  slotDurationMinutes: number;
  timeZone?: string;
}

export interface ComputedSlot {
  slotIndex: number;
  dayNumber: number;
  startTime: Date;
  endTime: Date;
  startLabel: string;
  endLabel: string;
  rangeLabel: string;
  dateLabel: string;
}

export function getTotalSlotsCount(event: EventTimeSpec): number {
  const startMs = new Date(event.startTime).getTime();
  const endMs = new Date(event.endTime).getTime();
  const slotMs = Math.max(5, event.slotDurationMinutes) * 60 * 1000;
  if (endMs <= startMs) return 0;
  return Math.floor((endMs - startMs) / slotMs);
}

export function getSlotTimes(event: EventTimeSpec, slotIndex: number) {
  const startMs = new Date(event.startTime).getTime();
  const slotMs = Math.max(5, event.slotDurationMinutes) * 60 * 1000;
  const slotStartTime = new Date(startMs + slotIndex * slotMs);
  const slotEndTime = new Date(slotStartTime.getTime() + slotMs);
  return { slotStartTime, slotEndTime };
}

export function getSlotDayNumber(event: EventTimeSpec, slotIndex: number): number {
  const slotsPerDay = Math.max(
    1,
    Math.round((24 * 60) / Math.max(5, event.slotDurationMinutes))
  );
  return Math.floor(slotIndex / slotsPerDay) + 1;
}

export function getTotalDaysCount(event: EventTimeSpec): number {
  const totalSlots = getTotalSlotsCount(event);
  if (totalSlots === 0) return 1;
  return getSlotDayNumber(event, totalSlots - 1);
}

export function getEventSlots(event: EventTimeSpec): ComputedSlot[] {
  const total = getTotalSlotsCount(event);
  const tz = event.timeZone || "Asia/Kolkata";
  const slots: ComputedSlot[] = [];
  for (let i = 0; i < total; i++) {
    const { slotStartTime, slotEndTime } = getSlotTimes(event, i);
    const startLabel = formatZonedTime(slotStartTime, tz);
    const endLabel = formatZonedTime(slotEndTime, tz);
    slots.push({
      slotIndex: i,
      dayNumber: getSlotDayNumber(event, i),
      startTime: slotStartTime,
      endTime: slotEndTime,
      startLabel,
      endLabel,
      rangeLabel: `${startLabel} – ${endLabel}`,
      dateLabel: formatZonedDate(slotStartTime, tz),
    });
  }
  return slots;
}

export function getCurrentSlotIndex(
  event: EventTimeSpec,
  now: Date = new Date()
): number | null {
  const startMs = new Date(event.startTime).getTime();
  const endMs = new Date(event.endTime).getTime();
  const nowMs = now.getTime();
  if (nowMs < startMs || nowMs >= endMs) return null;
  const slotMs = Math.max(5, event.slotDurationMinutes) * 60 * 1000;
  return Math.floor((nowMs - startMs) / slotMs);
}

export function formatIstTime(date: Date | string, tz = "Asia/Kolkata"): string {
  return formatZonedTime(date, tz);
}

export function formatIstDateTime(
  date: Date | string,
  tz = "Asia/Kolkata"
): string {
  return formatZonedDateTime(date, tz);
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  if (digits.length > 10 && digits.startsWith("0")) {
    return digits.slice(-10);
  }
  return digits.slice(-10);
}

export function formatTurnOrdinal(turn: number, lang: "en" | "hi" = "en"): string {
  if (lang === "hi") {
    const map: Record<number, string> = {
      1: "पहली सेवा",
      2: "दूसरी सेवा",
      3: "तीसरी सेवा",
      4: "चौथी सेवा",
      5: "पाँचवीं सेवा",
    };
    return map[turn] ?? `${turn}वीं सेवा`;
  }
  const mod100 = turn % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${turn}th Seva`;
  const mod10 = turn % 10;
  if (mod10 === 1) return `${turn}st Seva`;
  if (mod10 === 2) return `${turn}nd Seva`;
  if (mod10 === 3) return `${turn}rd Seva`;
  return `${turn}th Seva`;
}
