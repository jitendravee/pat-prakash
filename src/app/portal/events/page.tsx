"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarClock, Clock, Plus, Sparkles } from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { useLanguage } from "@/components/LanguageProvider";
import { formatIstDateTime } from "@/lib/slots";

interface EventItem {
  id: string;
  title: string;
  titleHi: string;
  description: string | null;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  maxPerSlot: number;
  status: "UPCOMING" | "ACTIVE" | "COMPLETED";
  totalSlots: number;
  totalDays: number;
  _count: { entries: number };
}

export default function EventsPage() {
  const { t } = useLanguage();
  const [me, setMe] = useState<{ role: string } | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [description, setDescription] = useState("");
  const [startLocal, setStartLocal] = useState("");
  const [durationDays, setDurationDays] = useState(3);
  const [slotMinutes, setSlotMinutes] = useState(30);
  const [status, setStatus] = useState<"UPCOMING" | "ACTIVE">("UPCOMING");
  const [err, setErr] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, evRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/events"),
      ]);
      const [meJ, evJ] = await Promise.all([meRes.json(), evRes.json()]);
      setMe(meJ.user ?? null);
      setEvents(evJ.events ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const computedTotalSlots = Math.floor((durationDays * 24 * 60) / slotMinutes);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const startDate = new Date(startLocal);
    if (Number.isNaN(startDate.getTime())) {
      setErr("Please choose a valid start date & time.");
      return;
    }
    const endDate = new Date(
      startDate.getTime() + durationDays * 24 * 60 * 60 * 1000
    );

    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        titleHi,
        description: description || undefined,
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        slotDurationMinutes: slotMinutes,
        maxPerSlot: 1,
        status,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setErr(d.error || "Failed to create event.");
      return;
    }
    setModalOpen(false);
    setTitle("");
    setTitleHi("");
    setDescription("");
    await loadEvents();
  };

  const changeStatus = async (
    ev: EventItem,
    nextStatus: "UPCOMING" | "ACTIVE" | "COMPLETED"
  ) => {
    await fetch(`/api/events/${ev.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadEvents();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-devotional text-2xl font-bold text-[#6B1616]">
            {t("navEvents")}
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Synchronized Path Prakash schedules that start simultaneously across
            all participating Satlok Ashrams.
          </p>
        </div>

        {me?.role === "SUPER_ADMIN" ? (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#D95F02] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#B44B00]"
          >
            <Plus className="h-4 w-4" />
            Launch Synchronized Event
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#EADFCB] bg-white p-10 text-center text-sm text-[#57534E]">
          Loading events...
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      ev.status === "ACTIVE"
                        ? "bg-emerald-100 text-emerald-800"
                        : ev.status === "UPCOMING"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-stone-200 text-stone-800"
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    {ev.status}
                  </span>
                  <h2 className="font-devotional mt-2 text-xl font-bold text-[#6B1616]">
                    {ev.title}
                  </h2>
                  <p className="text-xs font-medium text-[#57534E]">
                    {ev.titleHi}
                  </p>
                </div>
              </div>

              {ev.description ? (
                <p className="mt-3 text-sm text-[#57534E]">{ev.description}</p>
              ) : null}

              <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl bg-[#FFFDF7] p-3 text-xs">
                <div>
                  <span className="text-[#57534E]">Starts (IST):</span>
                  <p className="font-bold text-[#1E1B18]">
                    {formatIstDateTime(ev.startTime)}
                  </p>
                </div>
                <div>
                  <span className="text-[#57534E]">Ends (IST):</span>
                  <p className="font-bold text-[#1E1B18]">
                    {formatIstDateTime(ev.endTime)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#D95F02]" />
                  <span>
                    <strong>{ev.slotDurationMinutes} min</strong> / slot (
                    {ev.totalSlots} slots)
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <CalendarClock className="h-3.5 w-3.5 text-[#6B1616]" />
                  <span>
                    <strong>{ev._count.entries}</strong> sevas logged
                  </span>
                </div>
              </div>

              {me?.role === "SUPER_ADMIN" ? (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#F3EAD9] pt-3">
                  {(["UPCOMING", "ACTIVE", "COMPLETED"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={ev.status === st}
                      onClick={() => changeStatus(ev, st)}
                      className={`rounded-lg px-3 py-1 text-xs font-bold ${
                        ev.status === st
                          ? "bg-[#6B1616] text-white"
                          : "border border-[#EADFCB] text-[#57534E] hover:bg-[#FDF7EC]"
                      }`}
                    >
                      Set {st}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Launch Synchronized Path Prakash Event"
        subtitle="Starts simultaneously at every Satlok Ashram with sequential 30-min slots."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {err ? (
            <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900">
              {err}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-title" className="text-sm font-semibold">
              Event Title (English)
            </label>
            <input
              id="ev-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Bodh Diwas — 3-Day Akhand Path Prakash"
              className="seva-input"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-title-hi" className="text-sm font-semibold">
              Event Title (Hindi)
            </label>
            <input
              id="ev-title-hi"
              required
              value={titleHi}
              onChange={(e) => setTitleHi(e.target.value)}
              placeholder="e.g. बोध दिवस — 3 दिवसीय अखंड पाठ प्रकाश"
              className="seva-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5 sm:col-span-3">
              <label htmlFor="ev-start" className="text-sm font-semibold">
                Synchronized Start Time
              </label>
              <input
                id="ev-start"
                type="datetime-local"
                required
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
                className="seva-input"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ev-days" className="text-sm font-semibold">
                Duration (Days)
              </label>
              <select
                id="ev-days"
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="seva-input"
              >
                <option value={1}>1 Day (24 hrs)</option>
                <option value={2}>2 Days (48 hrs)</option>
                <option value={3}>3 Days (72 hrs)</option>
                <option value={5}>5 Days (120 hrs)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ev-slot-min" className="text-sm font-semibold">
                Minutes / Slot
              </label>
              <select
                id="ev-slot-min"
                value={slotMinutes}
                onChange={(e) => setSlotMinutes(Number(e.target.value))}
                className="seva-input"
              >
                <option value={15}>15 mins</option>
                <option value={30}>30 mins</option>
                <option value={60}>60 mins</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="ev-status" className="text-sm font-semibold">
                Initial Status
              </label>
              <select
                id="ev-status"
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "UPCOMING" | "ACTIVE")
                }
                className="seva-input"
              >
                <option value="UPCOMING">UPCOMING</option>
                <option value="ACTIVE">ACTIVE</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-[#D49B2A] bg-[#FDF7EC] p-3 text-xs font-semibold text-[#6B1616]">
            Live Slot Preview: {durationDays} day(s) × {slotMinutes}-minute turns ={" "}
            <strong className="text-[#D95F02]">{computedTotalSlots} sequential slots</strong>{" "}
            per ashram.
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-desc" className="text-sm font-semibold">
              Description (Optional)
            </label>
            <textarea
              id="ev-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="seva-input"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[#EADFCB] px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#D95F02] px-5 py-2 text-sm font-bold text-white"
            >
              Launch Event
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
