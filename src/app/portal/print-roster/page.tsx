"use client";

import React, { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { BrandEmblem } from "@/components/BrandEmblem";
import { StatusBadge, TurnBadge } from "@/components/Badges";
import { formatIstTime, getSlotDayNumber } from "@/lib/slots";

interface PrintEntry {
  id: string;
  slotIndex: number;
  slotStartTime: string;
  slotEndTime: string;
  turnNumber: number;
  isRepeat: boolean;
  status: string;
  actualArrivalTime: string | null;
  devotee: {
    fullName: string;
    phone: string;
    cityVillage: string;
    naamDikshaStatus: string;
  };
  ashram: { name: string; city: string };
  event: {
    id: string;
    title: string;
    startTime: string;
    endTime: string;
    slotDurationMinutes: number;
  };
  createdBy: { username: string };
}

export default function PrintRosterPage() {
  const [events, setEvents] = useState<{ id: string; title: string; status: string }[]>([]);
  const [ashrams, setAshrams] = useState<{ id: string; name: string }[]>([]);
  const [eventId, setEventId] = useState("");
  const [ashramId, setAshramId] = useState("");
  const [entries, setEntries] = useState<PrintEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const qEvent = sp.get("eventId") || "";
    const qAshram = sp.get("ashramId") || "";

    async function loadMeta() {
      const [evRes, ashRes] = await Promise.all([
        fetch("/api/events"),
        fetch("/api/ashrams"),
      ]);
      const [evJ, ashJ] = await Promise.all([evRes.json(), ashRes.json()]);
      const evList = evJ.events ?? [];
      const ashList = ashJ.ashrams ?? [];
      setEvents(evList);
      setAshrams(ashList);

      const defaultEv =
        qEvent ||
        evList.find((e: { status: string }) => e.status === "ACTIVE")?.id ||
        evList[0]?.id ||
        "";
      const defaultAsh = qAshram || ashList[0]?.id || "";
      setEventId(defaultEv);
      setAshramId(defaultAsh);
    }
    loadMeta();
  }, []);

  useEffect(() => {
    if (!eventId || !ashramId) return;
    setLoading(true);
    fetch(`/api/entries?eventId=${eventId}&ashramId=${ashramId}`)
      .then((r) => r.json())
      .then((d) => setEntries(d.entries ?? []))
      .finally(() => setLoading(false));
  }, [eventId, ashramId]);

  const currentEvent = events.find((e) => e.id === eventId);
  const currentAshram = ashrams.find((a) => a.id === ashramId);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Screen-only Filter & Print Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EADFCB] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select Event"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="seva-input text-sm font-semibold"
          >
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
          <select
            aria-label="Select Ashram"
            value={ashramId}
            onChange={(e) => setAshramId(e.target.value)}
            className="seva-input text-sm font-semibold"
          >
            {ashrams.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#6B1616] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#841B1B]"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
      </div>

      {/* Printable Roster Sheet */}
      <div className="rounded-2xl border border-[#EADFCB] bg-white p-6 shadow-xs print:border-none print:p-0 print:shadow-none">
        <div className="flex items-center justify-between border-b-2 border-[#6B1616] pb-4">
          <div className="flex items-center gap-3">
            <BrandEmblem size={48} />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#D95F02]">
                Sat Saheb • Path Prakash Seva Roster
              </p>
              <h1 className="font-devotional text-2xl font-bold text-[#6B1616]">
                {currentAshram?.name ?? "Satlok Ashram"}
              </h1>
              <p className="text-sm text-[#57534E]">
                {currentEvent?.title ?? ""}
              </p>
            </div>
          </div>
          <div className="text-right text-xs text-[#57534E]">
            <p className="font-bold text-[#1E1B18]">
              Total Slots Scheduled: {entries.length}
            </p>
            <p>
              Repeat Sevas: {entries.filter((e) => e.isRepeat).length}
            </p>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-[#57534E]">
            Loading roster...
          </p>
        ) : (
          <table className="mt-4 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#EADFCB] bg-[#FDF7EC] text-[#6B1616]">
                <th className="p-2">Day & Slot</th>
                <th className="p-2">Time (IST)</th>
                <th className="p-2">Devotee Name</th>
                <th className="p-2">Phone</th>
                <th className="p-2">City</th>
                <th className="p-2">Turn</th>
                <th className="p-2">Status</th>
                <th className="p-2">Gate Sign</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr
                  key={e.id}
                  className={`print-break-inside-avoid border-b border-[#F3EAD9] ${
                    e.isRepeat ? "bg-purple-50/40" : ""
                  }`}
                >
                  <td className="p-2 font-semibold">
                    D{getSlotDayNumber(e.event, e.slotIndex)} • #{e.slotIndex + 1}
                  </td>
                  <td className="p-2 whitespace-nowrap">
                    {formatIstTime(e.slotStartTime)} –{" "}
                    {formatIstTime(e.slotEndTime)}
                  </td>
                  <td className="p-2 font-bold text-[#1E1B18]">
                    {e.devotee.fullName}
                  </td>
                  <td className="p-2">{e.devotee.phone}</td>
                  <td className="p-2">{e.devotee.cityVillage}</td>
                  <td className="p-2">
                    <TurnBadge turnNumber={e.turnNumber} isRepeat={e.isRepeat} />
                  </td>
                  <td className="p-2">
                    <StatusBadge status={e.status} />
                  </td>
                  <td className="p-2 text-[#78716C]">__________</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
