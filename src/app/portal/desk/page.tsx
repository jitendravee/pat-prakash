"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  List,
  MapPin,
  Phone,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { ModalDialog } from "@/components/ModalDialog";
import { DikshaLabel, StatusBadge, TurnBadge } from "@/components/Badges";
import { useLanguage } from "@/components/LanguageProvider";
import {
  formatIstTime,
  formatTurnOrdinal,
  getCurrentSlotIndex,
  getEventSlots,
  getTotalDaysCount,
  normalizePhone,
} from "@/lib/slots";

interface EventItem {
  id: string;
  title: string;
  titleHi: string;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  maxPerSlot: number;
  timeZone: string;
  status: string;
}

interface AshramItem {
  id: string;
  name: string;
  nameHi: string;
  city: string;
  stateId: string;
  state: { id: string; name: string; nameHi: string; code: string };
}

interface EntryItem {
  id: string;
  eventId: string;
  ashramId: string;
  slotIndex: number;
  slotStartTime: string;
  slotEndTime: string;
  turnNumber: number;
  lifetimeTurnNumber: number;
  isRepeat: boolean;
  status: "SCHEDULED" | "ARRIVED" | "COMPLETED" | "MISSED";
  actualArrivalTime: string | null;
  actualCompletionTime: string | null;
  remarks: string | null;
  createdById: string;
  devotee: {
    id: string;
    phone: string;
    fullName: string;
    gender: "MALE" | "FEMALE" | "OTHER";
    age: number | null;
    cityVillage: string;
    naamDikshaStatus:
      | "TAKEN"
      | "NOT_TAKEN"
      | "FIRST_MANTRA"
      | "SATNAAM"
      | "SARNAAM";
  };
  ashram: {
    id: string;
    name: string;
    nameHi: string;
    city: string;
    stateId: string;
    state: { id: string; name: string; nameHi: string; code: string };
  };
  createdBy: {
    id: string;
    username: string;
    fullName: string;
    role: string;
  };
}

interface CurrentUser {
  id: string;
  username: string;
  fullName: string;
  role: "SUPER_ADMIN" | "STATE_ADMIN" | "ASHRAM_ADMIN" | "OPERATOR";
  stateId: string | null;
  ashramId: string | null;
}

interface LookupResult {
  found: boolean;
  phone: string;
  nextTurnNumber: number;
  nextLifetimeTurnNumber: number;
  isRepeat: boolean;
  devotee?: EntryItem["devotee"];
  recentEntries?: {
    id: string;
    ashramName: string;
    slotIndex: number;
    slotStartTime: string;
    turnNumber: number;
    status: string;
  }[];
}

export default function SevaDeskPage() {
  const { lang, t } = useLanguage();

  const [me, setMe] = useState<CurrentUser | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [ashrams, setAshrams] = useState<AshramItem[]>([]);
  const [entries, setEntries] = useState<EntryItem[]>([]);

  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [selectedAshramId, setSelectedAshramId] = useState<string>("");
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [viewMode, setViewMode] = useState<"timeline" | "table">("timeline");
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [turnFilter, setTurnFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  // Add / Edit Entry Modal state
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<EntryItem | null>(null);
  const [formSlotIndex, setFormSlotIndex] = useState<number>(0);
  const [formPhone, setFormPhone] = useState("");
  const [formFullName, setFormFullName] = useState("");
  const [formGender, setFormGender] = useState<"MALE" | "FEMALE" | "OTHER">(
    "MALE"
  );
  const [formAge, setFormAge] = useState("");
  const [formCityVillage, setFormCityVillage] = useState("");
  const [formDiksha, setFormDiksha] = useState<
    "TAKEN" | "NOT_TAKEN" | "FIRST_MANTRA" | "SATNAAM" | "SARNAAM"
  >("TAKEN");
  const [formStatus, setFormStatus] = useState<
    "SCHEDULED" | "ARRIVED" | "COMPLETED" | "MISSED"
  >("SCHEDULED");
  const [formRemarks, setFormRemarks] = useState("");
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<EntryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const showToast = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const [meRes, evRes, ashRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/events"),
          fetch("/api/ashrams"),
        ]);
        const [meData, evData, ashData] = await Promise.all([
          meRes.json(),
          evRes.json(),
          ashRes.json(),
        ]);
        if (cancelled) return;

        setMe(meData.user ?? null);
        const evList: EventItem[] = evData.events ?? [];
        const ashList: AshramItem[] = ashData.ashrams ?? [];
        setEvents(evList);
        setAshrams(ashList);

        const activeEv =
          evList.find((e) => e.status === "ACTIVE") ?? evList[0] ?? null;
        if (activeEv) {
          setSelectedEventId(activeEv.id);
          const curIdx = getCurrentSlotIndex(activeEv);
          if (curIdx !== null) {
            const slotsPerDay = Math.max(
              1,
              Math.round((24 * 60) / activeEv.slotDurationMinutes)
            );
            setSelectedDay(Math.floor(curIdx / slotsPerDay) + 1);
          }
        }

        if (meData.user?.ashramId) {
          setSelectedAshramId(meData.user.ashramId);
        } else if (ashList.length > 0) {
          // Prefer Pune Center for clean demo view, else first
          const pune = ashList.find((a) => a.id === "ashram_pune");
          setSelectedAshramId(pune ? pune.id : ashList[0].id);
        }
      } catch {
        showToast("err", "Failed to load desk metadata.");
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const loadEntries = useCallback(async () => {
    if (!selectedEventId || !selectedAshramId) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        eventId: selectedEventId,
        ashramId: selectedAshramId,
      });
      const res = await fetch(`/api/entries?${qs.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setEntries(data.entries ?? []);
      } else {
        showToast("err", data.error || "Failed to load entries.");
      }
    } catch {
      showToast("err", "Network error loading slot entries.");
    } finally {
      setLoading(false);
    }
  }, [selectedEventId, selectedAshramId]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const allSlots = useMemo(() => {
    if (!selectedEvent) return [];
    return getEventSlots(selectedEvent);
  }, [selectedEvent]);

  const totalDays = useMemo(() => {
    if (!selectedEvent) return 1;
    return getTotalDaysCount(selectedEvent);
  }, [selectedEvent]);

  const currentSlotIdx = useMemo(() => {
    if (!selectedEvent) return null;
    return getCurrentSlotIndex(selectedEvent);
  }, [selectedEvent]);

  // Active (non-MISSED) entry mapped by slotIndex
  const activeEntryBySlot = useMemo(() => {
    const map = new Map<number, EntryItem>();
    for (const e of entries) {
      if (e.status !== "MISSED") {
        map.set(e.slotIndex, e);
      }
    }
    return map;
  }, [entries]);

  const missedEntriesBySlot = useMemo(() => {
    const map = new Map<number, EntryItem[]>();
    for (const e of entries) {
      if (e.status === "MISSED") {
        const list = map.get(e.slotIndex) ?? [];
        list.push(e);
        map.set(e.slotIndex, list);
      }
    }
    return map;
  }, [entries]);

  const daySlots = useMemo(
    () => allSlots.filter((s) => s.dayNumber === selectedDay),
    [allSlots, selectedDay]
  );

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      if (turnFilter === "repeat" && !e.isRepeat) return false;
      if (turnFilter === "first" && e.isRepeat) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        const hay = `${e.devotee.fullName} ${e.devotee.phone} ${e.devotee.cityVillage} ${e.remarks ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [entries, statusFilter, turnFilter, searchText]);

  const dayFilteredEntries = useMemo(() => {
    const daySet = new Set(daySlots.map((s) => s.slotIndex));
    return filteredEntries.filter((e) => daySet.has(e.slotIndex));
  }, [filteredEntries, daySlots]);

  const nowReadingEntry =
    currentSlotIdx !== null ? activeEntryBySlot.get(currentSlotIdx) ?? null : null;
  const upNextEntry =
    currentSlotIdx !== null
      ? activeEntryBySlot.get(currentSlotIdx + 1) ?? null
      : null;

  const findNextOpenSlotIndex = (): number => {
    const startFrom = currentSlotIdx ?? 0;
    for (let i = startFrom; i < allSlots.length; i++) {
      if (!activeEntryBySlot.has(i)) return i;
    }
    return 0;
  };

  // Trigger phone lookup automatically when 10 digits entered
  const runPhoneLookup = async (rawPhone: string) => {
    const clean = normalizePhone(rawPhone);
    if (clean.length !== 10 || !selectedEventId) {
      setLookupResult(null);
      return;
    }
    setLookupLoading(true);
    try {
      const qs = new URLSearchParams({
        phone: clean,
        eventId: selectedEventId,
      });
      const res = await fetch(`/api/devotees/lookup?${qs.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setLookupResult(data);
        if (data.found && data.devotee && !editingEntry) {
          setFormFullName(data.devotee.fullName);
          setFormGender(data.devotee.gender);
          setFormAge(data.devotee.age ? String(data.devotee.age) : "");
          setFormCityVillage(data.devotee.cityVillage);
          setFormDiksha(data.devotee.naamDikshaStatus);
        }
      }
    } catch {
      // Ignore transient lookup failures
    } finally {
      setLookupLoading(false);
    }
  };

  const openAddModal = (slotIdx?: number) => {
    setEditingEntry(null);
    setFormSlotIndex(slotIdx ?? findNextOpenSlotIndex());
    setFormPhone("");
    setFormFullName("");
    setFormGender("MALE");
    setFormAge("");
    setFormCityVillage("");
    setFormDiksha("TAKEN");
    setFormStatus("SCHEDULED");
    setFormRemarks("");
    setLookupResult(null);
    setFormError(null);
    setEntryModalOpen(true);
  };

  const openEditModal = (entry: EntryItem) => {
    setEditingEntry(entry);
    setFormSlotIndex(entry.slotIndex);
    setFormPhone(entry.devotee.phone);
    setFormFullName(entry.devotee.fullName);
    setFormGender(entry.devotee.gender);
    setFormAge(entry.devotee.age ? String(entry.devotee.age) : "");
    setFormCityVillage(entry.devotee.cityVillage);
    setFormDiksha(entry.devotee.naamDikshaStatus);
    setFormStatus(entry.status);
    setFormRemarks(entry.remarks ?? "");
    setLookupResult(null);
    setFormError(null);
    setEntryModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedEventId || !selectedAshramId) {
      setFormError("Select an event and ashram first.");
      return;
    }

    const cleanPhone = normalizePhone(formPhone);
    if (!editingEntry && cleanPhone.length !== 10) {
      setFormError("Please enter a valid 10-digit phone number.");
      return;
    }

    setFormSubmitting(true);
    try {
      const ageNum = formAge.trim() ? Number(formAge.trim()) : null;
      if (editingEntry) {
        const res = await fetch(`/api/entries/${editingEntry.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slotIndex: formSlotIndex,
            fullName: formFullName,
            gender: formGender,
            age: ageNum,
            cityVillage: formCityVillage,
            naamDikshaStatus: formDiksha,
            status: formStatus,
            remarks: formRemarks || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || "Failed to update entry.");
          setFormSubmitting(false);
          return;
        }
        showToast("ok", "Path Prakash entry updated.");
      } else {
        const res = await fetch("/api/entries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventId: selectedEventId,
            ashramId: selectedAshramId,
            slotIndex: formSlotIndex,
            phone: cleanPhone,
            fullName: formFullName,
            gender: formGender,
            age: ageNum,
            cityVillage: formCityVillage,
            naamDikshaStatus: formDiksha,
            status: formStatus,
            remarks: formRemarks || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || "Failed to save entry.");
          setFormSubmitting(false);
          return;
        }
        const turnMsg = data.entry?.isRepeat
          ? ` (${formatTurnOrdinal(data.entry.turnNumber, lang)}!)`
          : "";
        showToast("ok", `Devotee assigned to Slot #${formSlotIndex + 1}${turnMsg}`);
      }

      setEntryModalOpen(false);
      await loadEntries();
    } catch {
      setFormError("Network error while saving entry.");
    } finally {
      setFormSubmitting(false);
    }
  };

  const quickStatusUpdate = async (
    entry: EntryItem,
    nextStatus: "ARRIVED" | "COMPLETED" | "MISSED" | "SCHEDULED"
  ) => {
    try {
      const res = await fetch(`/api/entries/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Status update failed.");
        return;
      }
      showToast(
        "ok",
        `${entry.devotee.fullName} marked as ${nextStatus}.`
      );
      await loadEntries();
    } catch {
      showToast("err", "Network error updating status.");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/entries/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Delete failed.");
      } else {
        showToast("ok", `Deleted entry for ${deleteTarget.devotee.fullName}.`);
        setDeleteTarget(null);
        await loadEntries();
      }
    } catch {
      showToast("err", "Network error deleting entry.");
    } finally {
      setDeleting(false);
    }
  };

  const isAdmin = me && me.role !== "OPERATOR";
  const canEditFieldsFor = (entry: EntryItem) => {
    if (!me) return false;
    if (me.role !== "OPERATOR") return true;
    return entry.createdById === me.id;
  };

  const currentAshram = ashrams.find((a) => a.id === selectedAshramId) ?? null;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg ${
            toast.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-rose-300 bg-rose-50 text-rose-900"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-rose-700" />
          )}
          <span>{toast.msg}</span>
        </div>
      ) : null}

      {/* Top Controls & Heading */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-devotional text-2xl font-bold text-[#6B1616]">
            {t("navDesk")}
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            {currentAshram
              ? `${lang === "hi" ? currentAshram.nameHi : currentAshram.name} • ${currentAshram.state.name}`
              : "Loading ashram..."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="desk-event" className="sr-only">
              Select Event
            </label>
            <select
              id="desk-event"
              value={selectedEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value);
                setSelectedDay(1);
              }}
              className="seva-input text-sm font-semibold"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {lang === "hi" ? ev.titleHi : ev.title} ({ev.status})
                </option>
              ))}
            </select>
          </div>

          {me && (me.role === "SUPER_ADMIN" || me.role === "STATE_ADMIN") ? (
            <div>
              <label htmlFor="desk-ashram" className="sr-only">
                Select Ashram
              </label>
              <select
                id="desk-ashram"
                value={selectedAshramId}
                onChange={(e) => setSelectedAshramId(e.target.value)}
                className="seva-input text-sm font-semibold"
              >
                {ashrams.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.state.code})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => openAddModal()}
            className="seva-btn inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D95F02] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#B44B00]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("addDevoteeBtn")}
          </button>
        </div>
      </div>

      {/* Live Now Reading & Up Next Spotlight */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#D49B2A] bg-gradient-to-br from-[#FFFDF7] to-[#FEF3C7]/60 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B44B00]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#D95F02]" />
              {t("nowReading")}
              {currentSlotIdx !== null ? ` • Slot #${currentSlotIdx + 1}` : ""}
            </span>
            {nowReadingEntry ? (
              <TurnBadge
                turnNumber={nowReadingEntry.turnNumber}
                isRepeat={nowReadingEntry.isRepeat}
                lang={lang}
              />
            ) : null}
          </div>
          {nowReadingEntry ? (
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-[#6B1616]">
                  {nowReadingEntry.devotee.fullName}
                </p>
                <p className="text-xs text-[#57534E]">
                  {nowReadingEntry.devotee.phone} •{" "}
                  {nowReadingEntry.devotee.cityVillage} •{" "}
                  {formatIstTime(nowReadingEntry.slotStartTime)} –{" "}
                  {formatIstTime(nowReadingEntry.slotEndTime)}
                </p>
              </div>
              <StatusBadge status={nowReadingEntry.status} lang={lang} />
            </div>
          ) : (
            <div className="mt-2.5 flex items-center justify-between">
              <p className="text-sm text-[#57534E]">
                {currentSlotIdx !== null
                  ? "No devotee assigned to current live slot yet."
                  : "Event is not currently inside live slot window."}
              </p>
              {currentSlotIdx !== null ? (
                <button
                  type="button"
                  onClick={() => openAddModal(currentSlotIdx)}
                  className="rounded-lg bg-[#6B1616] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#841B1B]"
                >
                  + {t("assignSlot")}
                </button>
              ) : null}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#EADFCB] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B1616]">
              <Clock className="h-3.5 w-3.5 text-[#D95F02]" aria-hidden="true" />
              {t("upNext")}
              {currentSlotIdx !== null ? ` • Slot #${currentSlotIdx + 2}` : ""}
            </span>
            {upNextEntry ? (
              <TurnBadge
                turnNumber={upNextEntry.turnNumber}
                isRepeat={upNextEntry.isRepeat}
                lang={lang}
              />
            ) : null}
          </div>
          {upNextEntry ? (
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-[#1E1B18]">
                  {upNextEntry.devotee.fullName}
                </p>
                <p className="text-xs text-[#57534E]">
                  {upNextEntry.devotee.phone} • {upNextEntry.devotee.cityVillage} •{" "}
                  {formatIstTime(upNextEntry.slotStartTime)} –{" "}
                  {formatIstTime(upNextEntry.slotEndTime)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={upNextEntry.status} lang={lang} />
                {upNextEntry.status === "SCHEDULED" ? (
                  <button
                    type="button"
                    onClick={() => quickStatusUpdate(upNextEntry, "ARRIVED")}
                    className="rounded-lg bg-[#D95F02] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#B44B00]"
                  >
                    {t("markArrived")}
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="mt-2.5 text-sm text-[#57534E]">
              Next 30-minute slot is currently open.
            </p>
          )}
        </div>
      </div>

      {/* Day Tabs, Search & View Mode Switcher */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#EADFCB] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Day Tabs */}
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Event Days">
            {Array.from({ length: totalDays }, (_, i) => i + 1).map((dayNum) => (
              <button
                key={dayNum}
                type="button"
                role="tab"
                aria-selected={selectedDay === dayNum}
                onClick={() => setSelectedDay(dayNum)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition ${
                  selectedDay === dayNum
                    ? "bg-[#6B1616] text-white shadow-xs"
                    : "border border-[#EADFCB] bg-[#FFFDF7] text-[#57534E] hover:bg-[#FDF7EC]"
                }`}
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                Day {dayNum}
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div className="inline-flex rounded-xl border border-[#EADFCB] bg-[#FFFDF7] p-1">
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "timeline"
                  ? "bg-[#D95F02] text-white"
                  : "text-[#57534E] hover:text-[#6B1616]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {t("timelineView")}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "table"
                  ? "bg-[#D95F02] text-white"
                  : "text-[#57534E] hover:text-[#6B1616]"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              {t("tableView")}
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        <search>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid gap-3 sm:grid-cols-12"
          >
            <div className="relative sm:col-span-6">
              <label htmlFor="desk-search" className="sr-only">
                Search devotee by name, phone, or village
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#57534E]"
                aria-hidden="true"
              />
              <input
                id="desk-search"
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search devotee name, phone, or city..."
                className="seva-input w-full pl-9 text-sm"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="desk-status-filter" className="sr-only">
                Filter by status
              </label>
              <select
                id="desk-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="seva-input w-full text-sm"
              >
                <option value="ALL">All Statuses</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="ARRIVED">Arrived</option>
                <option value="COMPLETED">Completed</option>
                <option value="MISSED">Missed</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="desk-turn-filter" className="sr-only">
                Filter by turn type
              </label>
              <select
                id="desk-turn-filter"
                value={turnFilter}
                onChange={(e) => setTurnFilter(e.target.value)}
                className="seva-input w-full text-sm"
              >
                <option value="ALL">All Turns (1st & Repeat)</option>
                <option value="first">1st Time Sevas Only</option>
                <option value="repeat">Repeat Sevas (2nd/3rd+) Only</option>
              </select>
            </div>
          </form>
        </search>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="rounded-2xl border border-[#EADFCB] bg-white p-10 text-center text-sm text-[#57534E]">
          Loading Path Prakash slots...
        </div>
      ) : viewMode === "timeline" ? (
        <div className="space-y-2.5">
          {daySlots.map((slot) => {
            const entry = activeEntryBySlot.get(slot.slotIndex) ?? null;
            const missedList = missedEntriesBySlot.get(slot.slotIndex) ?? [];
            const isCurrent = slot.slotIndex === currentSlotIdx;

            // Apply search / status / turn filters when active
            const hasFilter =
              searchText.trim() !== "" ||
              statusFilter !== "ALL" ||
              turnFilter !== "ALL";
            if (hasFilter) {
              if (!entry) return null;
              if (!dayFilteredEntries.some((fe) => fe.id === entry.id)) {
                return null;
              }
            }

            return (
              <div
                key={slot.slotIndex}
                className={`rounded-2xl border p-4 transition ${
                  entry?.isRepeat
                    ? "border-purple-300 border-l-4 border-l-purple-600 bg-purple-50/40"
                    : isCurrent
                      ? "border-[#D95F02] border-l-4 border-l-[#D95F02] bg-[#FEF3C7]/40 shadow-sm"
                      : entry
                        ? "border-[#EADFCB] bg-white"
                        : "border-dashed border-[#D6C7AE] bg-[#FFFDF7]"
                }`}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  {/* Slot Time Column */}
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-14 shrink-0 flex-col items-center justify-center rounded-xl text-center ${
                        isCurrent
                          ? "bg-[#D95F02] text-white"
                          : entry
                            ? "bg-[#6B1616] text-white"
                            : "bg-[#FDF7EC] text-[#6B1616]"
                      }`}
                    >
                      <span className="text-[10px] font-bold uppercase opacity-80">
                        Slot
                      </span>
                      <span className="text-sm font-extrabold leading-none">
                        #{slot.slotIndex + 1}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-bold text-[#1E1B18]">
                        {slot.rangeLabel}
                      </p>
                      <p className="text-xs text-[#57534E]">
                        Day {slot.dayNumber} • {slot.dateLabel}
                        {isCurrent ? " • LIVE NOW" : ""}
                      </p>
                    </div>
                  </div>

                  {/* Devotee Details or Open Slot */}
                  {entry ? (
                    <div className="flex flex-1 flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:pl-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-base font-bold text-[#6B1616]">
                            {entry.devotee.fullName}
                          </p>
                          <TurnBadge
                            turnNumber={entry.turnNumber}
                            isRepeat={entry.isRepeat}
                            lang={lang}
                          />
                          <StatusBadge status={entry.status} lang={lang} />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534E]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#1E1B18]">
                            <Phone className="h-3 w-3 text-[#D95F02]" />
                            {entry.devotee.phone}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-[#D95F02]" />
                            {entry.devotee.cityVillage}
                          </span>
                          <span>
                            {DikshaLabel(entry.devotee.naamDikshaStatus, lang)}
                          </span>
                          {entry.actualArrivalTime ? (
                            <span className="font-semibold text-emerald-800">
                              Arrived: {formatIstTime(entry.actualArrivalTime)}
                            </span>
                          ) : null}
                          <span className="text-[11px] text-[#78716C]">
                            By @{entry.createdBy.username}
                          </span>
                        </div>
                        {entry.remarks ? (
                          <p className="text-xs italic text-[#57534E]">
                            Note: {entry.remarks}
                          </p>
                        ) : null}
                      </div>

                      {/* Quick Action Buttons */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {entry.status === "SCHEDULED" ? (
                          <button
                            type="button"
                            onClick={() => quickStatusUpdate(entry, "ARRIVED")}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#D95F02] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#B44B00]"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            {t("markArrived")}
                          </button>
                        ) : null}
                        {entry.status === "SCHEDULED" ||
                        entry.status === "ARRIVED" ? (
                          <button
                            type="button"
                            onClick={() => quickStatusUpdate(entry, "COMPLETED")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t("markCompleted")}
                          </button>
                        ) : null}
                        {entry.status !== "MISSED" &&
                        entry.status !== "COMPLETED" ? (
                          <button
                            type="button"
                            onClick={() => quickStatusUpdate(entry, "MISSED")}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {t("markMissed")}
                          </button>
                        ) : null}
                        {canEditFieldsFor(entry) ? (
                          <button
                            type="button"
                            onClick={() => openEditModal(entry)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#EADFCB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#6B1616] hover:bg-[#FDF7EC]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            {t("editEntry")}
                          </button>
                        ) : null}
                        {isAdmin ? (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(entry)}
                            aria-label={`Delete entry for ${entry.devotee.fullName}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-1 items-center justify-between gap-3 lg:pl-4">
                      <div>
                        <p className="text-sm font-medium text-[#78716C]">
                          {t("openSlot")}
                        </p>
                        {missedList.length > 0 ? (
                          <p className="text-xs text-rose-700">
                            Previously missed:{" "}
                            {missedList.map((m) => m.devotee.fullName).join(", ")}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => openAddModal(slot.slotIndex)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#D95F02] bg-white px-3.5 py-2 text-xs font-bold text-[#D95F02] transition hover:bg-[#D95F02] hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t("assignSlot")}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Responsive Semantic Table View */
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="desk-table-caption"
          className="table-wrapper"
        >
          <table>
            <caption id="desk-table-caption" className="visually-hidden">
              Day {selectedDay} Path Prakash Seva Entries
            </caption>
            <thead>
              <tr>
                <th>Devotee</th>
                <th>Slot (IST)</th>
                <th>Phone & City</th>
                <th>Turn</th>
                <th>Diksha</th>
                <th>Status & Arrival</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {dayFilteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#57534E]">
                    No entries match the current Day {selectedDay} filters.
                  </td>
                </tr>
              ) : (
                dayFilteredEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    className={entry.isRepeat ? "repeat-row" : ""}
                  >
                    <th>
                      <div className="font-bold text-[#6B1616]">
                        {entry.devotee.fullName}
                      </div>
                      <div className="text-xs font-normal text-[#57534E]">
                        Logged by @{entry.createdBy.username}
                      </div>
                    </th>
                    <td data-label="Slot (IST)">
                      <span className="font-semibold">
                        #{entry.slotIndex + 1}
                      </span>{" "}
                      <span className="text-xs text-[#57534E]">
                        ({formatIstTime(entry.slotStartTime)} –{" "}
                        {formatIstTime(entry.slotEndTime)})
                      </span>
                    </td>
                    <td data-label="Phone & City">
                      <div>{entry.devotee.phone}</div>
                      <div className="text-xs text-[#57534E]">
                        {entry.devotee.cityVillage}
                      </div>
                    </td>
                    <td data-label="Turn">
                      <TurnBadge
                        turnNumber={entry.turnNumber}
                        isRepeat={entry.isRepeat}
                        lang={lang}
                      />
                    </td>
                    <td data-label="Diksha">
                      {DikshaLabel(entry.devotee.naamDikshaStatus, lang)}
                    </td>
                    <td data-label="Status & Arrival">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={entry.status} lang={lang} />
                        {entry.actualArrivalTime ? (
                          <span className="text-xs text-emerald-800">
                            {formatIstTime(entry.actualArrivalTime)}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td data-label="Actions">
                      <div className="flex flex-wrap gap-1">
                        {entry.status === "SCHEDULED" ? (
                          <button
                            type="button"
                            onClick={() => quickStatusUpdate(entry, "ARRIVED")}
                            className="rounded-md bg-[#D95F02] px-2 py-1 text-xs font-bold text-white"
                          >
                            {t("markArrived")}
                          </button>
                        ) : null}
                        {entry.status === "ARRIVED" ? (
                          <button
                            type="button"
                            onClick={() => quickStatusUpdate(entry, "COMPLETED")}
                            className="rounded-md bg-emerald-700 px-2 py-1 text-xs font-bold text-white"
                          >
                            {t("markCompleted")}
                          </button>
                        ) : null}
                        {canEditFieldsFor(entry) ? (
                          <button
                            type="button"
                            onClick={() => openEditModal(entry)}
                            className="rounded-md border border-[#EADFCB] px-2 py-1 text-xs font-semibold text-[#6B1616]"
                          >
                            {t("editEntry")}
                          </button>
                        ) : null}
                        {isAdmin ? (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(entry)}
                            className="rounded-md border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700"
                          >
                            {t("deleteEntry")}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Entry Modal (<dialog>) */}
      <ModalDialog
        open={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        title={
          editingEntry
            ? `Edit Entry — ${editingEntry.devotee.fullName}`
            : "Assign Devotee to Path Prakash Slot"
        }
        subtitle={
          currentAshram
            ? `${currentAshram.name} • 30-Minute Sequential Slot`
            : undefined
        }
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2.5 text-sm text-rose-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
              <span>{formError}</span>
            </div>
          ) : null}

          {/* Phone Number + Auto-Lookup */}
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="entry-phone"
              className="text-sm font-semibold text-[#1E1B18]"
            >
              Phone Number (10-digit lookup for Repeat Seva){" "}
              <span aria-hidden="true" className="text-rose-700">*</span>
            </label>
            <div className="flex gap-2">
              <input
                id="entry-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                required
                disabled={Boolean(editingEntry)}
                value={formPhone}
                onChange={(e) => {
                  const v = e.target.value;
                  setFormPhone(v);
                  const digits = normalizePhone(v);
                  if (digits.length === 10 && !editingEntry) {
                    runPhoneLookup(digits);
                  } else if (digits.length < 10) {
                    setLookupResult(null);
                  }
                }}
                placeholder="e.g. 9822501000"
                className="seva-input flex-1 disabled:bg-stone-100"
              />
              {!editingEntry ? (
                <button
                  type="button"
                  onClick={() => runPhoneLookup(formPhone)}
                  disabled={lookupLoading}
                  className="rounded-xl border border-[#D49B2A] bg-[#FDF7EC] px-3.5 text-xs font-bold text-[#6B1616] hover:bg-[#FEF3C7]"
                >
                  {lookupLoading ? "Checking..." : "Lookup"}
                </button>
              ) : null}
            </div>
          </div>

          {/* Returning Devotee Repeat Seva Alert */}
          {lookupResult?.found ? (
            <div
              className={`rounded-xl border p-3.5 ${
                lookupResult.isRepeat
                  ? "border-purple-400 bg-gradient-to-r from-purple-50 to-amber-50"
                  : "border-emerald-300 bg-emerald-50"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {lookupResult.isRepeat ? (
                    <Repeat className="h-4 w-4 text-purple-700" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-emerald-700" />
                  )}
                  <p className="text-sm font-bold text-purple-950">
                    Returning Devotee Found —{" "}
                    {formatTurnOrdinal(lookupResult.nextTurnNumber, lang)} in this
                    Event!
                  </p>
                </div>
                <TurnBadge
                  turnNumber={lookupResult.nextTurnNumber}
                  isRepeat={lookupResult.isRepeat}
                  lang={lang}
                />
              </div>
              {lookupResult.recentEntries &&
              lookupResult.recentEntries.length > 0 ? (
                <ul className="mt-2 space-y-1 text-xs text-[#57534E]">
                  {lookupResult.recentEntries.slice(0, 3).map((re) => (
                    <li key={re.id}>
                      • Slot #{re.slotIndex + 1} ({formatIstTime(re.slotStartTime)})
                      at {re.ashramName} — {re.status}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label
                htmlFor="entry-fullname"
                className="text-sm font-semibold text-[#1E1B18]"
              >
                Full Name <span aria-hidden="true" className="text-rose-700">*</span>
              </label>
              <input
                id="entry-fullname"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                value={formFullName}
                onChange={(e) => setFormFullName(e.target.value)}
                placeholder="Devotee full name"
                className="seva-input w-full"
              />
            </div>

            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm font-semibold text-[#1E1B18]">
                Gender <span aria-hidden="true" className="text-rose-700">*</span>
              </legend>
              <div className="flex flex-wrap gap-4">
                {(["MALE", "FEMALE", "OTHER"] as const).map((g) => (
                  <label
                    key={g}
                    className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium"
                  >
                    <input
                      type="radio"
                      name="gender"
                      value={g}
                      checked={formGender === g}
                      onChange={() => setFormGender(g)}
                      className="h-4 w-4 accent-[#D95F02]"
                    />
                    <span>
                      {g === "MALE"
                        ? "Male"
                        : g === "FEMALE"
                          ? "Female"
                          : "Other"}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="entry-age"
                className="text-sm font-semibold text-[#1E1B18]"
              >
                Age
              </label>
              <input
                id="entry-age"
                name="age"
                type="text"
                inputMode="numeric"
                pattern="\d{1,3}"
                value={formAge}
                onChange={(e) => setFormAge(e.target.value)}
                placeholder="e.g. 38"
                className="seva-input w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="entry-city"
                className="text-sm font-semibold text-[#1E1B18]"
              >
                Village / City <span aria-hidden="true" className="text-rose-700">*</span>
              </label>
              <input
                id="entry-city"
                name="cityVillage"
                type="text"
                required
                value={formCityVillage}
                onChange={(e) => setFormCityVillage(e.target.value)}
                placeholder="e.g. Chakan, Pune"
                className="seva-input w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="entry-diksha"
                className="text-sm font-semibold text-[#1E1B18]"
              >
                Naam Diksha Status
              </label>
              <select
                id="entry-diksha"
                name="naamDikshaStatus"
                value={formDiksha}
                onChange={(e) =>
                  setFormDiksha(e.target.value as typeof formDiksha)
                }
                className="seva-input w-full"
              >
                <option value="TAKEN">Naam Diksha Taken</option>
                <option value="FIRST_MANTRA">Pratham Naam</option>
                <option value="SATNAAM">Satnaam</option>
                <option value="SARNAAM">Sarnaam</option>
                <option value="NOT_TAKEN">Not Yet Initiated</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="entry-status"
                className="text-sm font-semibold text-[#1E1B18]"
              >
                Arrival Status
              </label>
              <select
                id="entry-status"
                name="status"
                value={formStatus}
                onChange={(e) =>
                  setFormStatus(e.target.value as typeof formStatus)
                }
                className="seva-input w-full"
              >
                <option value="SCHEDULED">Scheduled (Upcoming)</option>
                <option value="ARRIVED">Arrived at Ashram</option>
                <option value="COMPLETED">Completed Path</option>
                <option value="MISSED">Missed Slot</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label
                htmlFor="entry-slot"
                className="text-sm font-semibold text-[#1E1B18]"
              >
                30-Minute Sequential Slot{" "}
                <span aria-hidden="true" className="text-rose-700">*</span>
              </label>
              <select
                id="entry-slot"
                name="slotIndex"
                value={formSlotIndex}
                onChange={(e) => setFormSlotIndex(Number(e.target.value))}
                className="seva-input w-full"
              >
                {allSlots.map((s) => {
                  const occ = activeEntryBySlot.get(s.slotIndex);
                  const isOwn = editingEntry && editingEntry.slotIndex === s.slotIndex;
                  return (
                    <option
                      key={s.slotIndex}
                      value={s.slotIndex}
                      disabled={Boolean(occ && !isOwn)}
                    >
                      Day {s.dayNumber} • Slot #{s.slotIndex + 1} ({s.rangeLabel})
                      {occ && !isOwn
                        ? ` — Occupied (${occ.devotee.fullName})`
                        : " — Open"}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label
                htmlFor="entry-remarks"
                className="text-sm font-semibold text-[#1E1B18]"
              >
                Remarks (Optional)
              </label>
              <textarea
                id="entry-remarks"
                name="remarks"
                rows={2}
                value={formRemarks}
                onChange={(e) => setFormRemarks(e.target.value)}
                placeholder="Any special notes for Path Prakash coordinator..."
                className="seva-input w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-3 border-t border-[#EADFCB] pt-4">
            <button
              type="button"
              onClick={() => setEntryModalOpen(false)}
              className="rounded-xl border border-[#EADFCB] bg-white px-4 py-2.5 text-sm font-semibold text-[#57534E] hover:bg-[#FDF7EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formSubmitting}
              className="rounded-xl bg-[#D95F02] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#B44B00] disabled:opacity-60"
            >
              {formSubmitting
                ? "Saving..."
                : editingEntry
                  ? "Save Changes"
                  : "Confirm Slot Entry"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Confirmation Dialog */}
      <ModalDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Path Prakash Entry?"
        maxWidthClass="w-[min(92vw,440px)]"
      >
        <p className="text-sm text-[#57534E]">
          Are you sure you want to remove the slot entry for{" "}
          <strong className="text-[#1E1B18]">
            {deleteTarget?.devotee.fullName}
          </strong>{" "}
          (Slot #{deleteTarget ? deleteTarget.slotIndex + 1 : ""})? This cannot be
          undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => setDeleteTarget(null)}
            className="rounded-xl border border-[#EADFCB] bg-white px-4 py-2 text-sm font-semibold text-[#1E1B18] hover:bg-[#FDF7EC]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={confirmDelete}
            className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-bold text-white hover:bg-rose-800 disabled:opacity-60"
          >
            {deleting ? "Deleting..." : "Delete Entry"}
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}
