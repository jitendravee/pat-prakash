/**
 * Conditional Temporal helper (Modern Web Guidance: coordinate-global-events)
 * Uses native Temporal when available, otherwise loads temporal-polyfill.
 */
import { Temporal as PolyfillTemporal } from "temporal-polyfill";

export function getTemporal() {
  if (
    typeof globalThis !== "undefined" &&
    "Temporal" in globalThis &&
    (globalThis as Record<string, unknown>).Temporal
  ) {
    return (globalThis as unknown as { Temporal: typeof PolyfillTemporal })
      .Temporal;
  }
  return PolyfillTemporal;
}

export function formatZonedTime(
  date: Date | string,
  timeZone = "Asia/Kolkata",
  locale = "en-IN"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  try {
    const T = getTemporal();
    const instant = T.Instant.fromEpochMilliseconds(d.getTime());
    const zdt = instant.toZonedDateTimeISO(timeZone);
    return zdt.toPlainTime().toLocaleString(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return d.toLocaleTimeString(locale, {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }
}

export function formatZonedDateTime(
  date: Date | string,
  timeZone = "Asia/Kolkata",
  locale = "en-IN"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString(locale, {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatZonedDate(
  date: Date | string,
  timeZone = "Asia/Kolkata",
  locale = "en-IN"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString(locale, {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
