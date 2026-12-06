"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  Activity,
  Award,
  CheckCircle2,
  Download,
  Filter,
  Layers,
  Printer,
  Repeat,
  ShieldAlert,
  Users,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { RoleBadge, TurnBadge } from "@/components/Badges";

interface AnalyticsData {
  event: {
    id: string;
    title: string;
    titleHi: string;
    slotDurationMinutes: number;
    totalSlots: number;
  } | null;
  summary: {
    totalEntries: number;
    uniqueDevotees: number;
    repeatEntries: number;
    repeatRate: number;
    completedCount: number;
    arrivedCount: number;
    scheduledCount: number;
    missedCount: number;
    attendanceRate: number;
    slotCoverageRate: number;
    totalPossibleSlots: number;
  };
  byState: {
    stateId: string;
    stateName: string;
    code: string;
    totalEntries: number;
    firstTimeCount: number;
    repeatCount: number;
    completedCount: number;
    missedCount: number;
    ashramCount: number;
  }[];
  byAshram: {
    ashramId: string;
    ashramName: string;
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
    uniqueDevotees: number;
    attendanceRate: number;
  }[];
  byStatus: { name: string; value: number; color: string }[];
  byTimeBlock: {
    label: string;
    total: number;
    completed: number;
    repeat: number;
    missed: number;
  }[];
  byOperator: {
    userId: string;
    username: string;
    fullName: string;
    role: string;
    ashramName: string;
    totalLogged: number;
    completedLogged: number;
    arrivedLogged: number;
    repeatLogged: number;
  }[];
  topRepeatDevotees: {
    devoteeId: string;
    fullName: string;
    phone: string;
    cityVillage: string;
    ashramName: string;
    turnsCount: number;
    completedTurns: number;
  }[];
}

export default function AnalyticsPage() {
  const { lang, t } = useLanguage();

  const [me, setMe] = useState<{
    role: string;
    stateId: string | null;
    ashramId: string | null;
  } | null>(null);
  const [events, setEvents] = useState<{ id: string; title: string; titleHi: string; status: string }[]>([]);
  const [states, setStates] = useState<{ id: string; name: string; code: string }[]>([]);
  const [ashrams, setAshrams] = useState<{ id: string; name: string; stateId: string }[]>([]);

  const [eventId, setEventId] = useState("ALL");
  const [stateId, setStateId] = useState("ALL");
  const [ashramId, setAshramId] = useState("ALL");
  const [day, setDay] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [turnType, setTurnType] = useState("all");

  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    async function init() {
      const [meRes, evRes, stRes, ashRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/events"),
        fetch("/api/states"),
        fetch("/api/ashrams"),
      ]);
      const [meJ, evJ, stJ, ashJ] = await Promise.all([
        meRes.json(),
        evRes.json(),
        stRes.json(),
        ashRes.json(),
      ]);
      setMe(meJ.user ?? null);
      if (meJ.user?.role === "OPERATOR") {
        setForbidden(true);
        setLoading(false);
        return;
      }
      const evList = evJ.events ?? [];
      setEvents(evList);
      const active = evList.find((e: { status: string }) => e.status === "ACTIVE");
      if (active) setEventId(active.id);
      setStates(stJ.states ?? []);
      setAshrams(ashJ.ashrams ?? []);
    }
    init();
  }, []);

  const loadAnalytics = useCallback(async () => {
    if (forbidden) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (eventId !== "ALL") qs.set("eventId", eventId);
      if (stateId !== "ALL") qs.set("stateId", stateId);
      if (ashramId !== "ALL") qs.set("ashramId", ashramId);
      if (day !== "ALL") qs.set("day", day);
      if (status !== "ALL") qs.set("status", status);
      if (turnType !== "all") qs.set("turnType", turnType);

      const res = await fetch(`/api/analytics?${qs.toString()}`);
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      const json = await res.json();
      if (res.ok) setData(json);
    } finally {
      setLoading(false);
    }
  }, [eventId, stateId, ashramId, day, status, turnType, forbidden]);

  useEffect(() => {
    if (me && me.role !== "OPERATOR") {
      loadAnalytics();
    }
  }, [me, loadAnalytics]);

  if (forbidden) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-amber-300 bg-amber-50 p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-amber-800" />
        <h1 className="font-devotional mt-3 text-xl font-bold text-[#6B1616]">
          Admin Access Required
        </h1>
        <p className="mt-2 text-sm text-[#57534E]">
          Analytics dashboards are accessible to Ashram Heads, State Heads, and
          Super Admin. Operators can manage slots on the Seva Desk.
        </p>
        <Link
          href="/portal/desk"
          className="mt-5 inline-flex rounded-xl bg-[#D95F02] px-4 py-2 text-sm font-bold text-white"
        >
          Go to Seva Desk
        </Link>
      </div>
    );
  }

  const exportUrl = (() => {
    const qs = new URLSearchParams();
    if (eventId !== "ALL") qs.set("eventId", eventId);
    if (stateId !== "ALL") qs.set("stateId", stateId);
    if (ashramId !== "ALL") qs.set("ashramId", ashramId);
    if (day !== "ALL") qs.set("day", day);
    if (status !== "ALL") qs.set("status", status);
    if (turnType !== "all") qs.set("turnType", turnType);
    return `/api/exports/entries?${qs.toString()}`;
  })();

  const printUrl = (() => {
    const qs = new URLSearchParams();
    if (eventId !== "ALL") qs.set("eventId", eventId);
    if (ashramId !== "ALL") qs.set("ashramId", ashramId);
    return `/portal/print-roster?${qs.toString()}`;
  })();

  const visibleAshrams =
    stateId === "ALL"
      ? ashrams
      : ashrams.filter((a) => a.stateId === stateId);

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-devotional text-2xl font-bold text-[#6B1616]">
            {t("navAnalytics")}
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            {data?.event
              ? lang === "hi"
                ? data.event.titleHi
                : data.event.title
              : "Hierarchical Path Prakash Seva Performance"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={exportUrl}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D49B2A] bg-[#FFFDF7] px-4 py-2.5 text-xs font-bold text-[#6B1616] hover:bg-[#FDF7EC]"
          >
            <Download className="h-4 w-4 text-[#D95F02]" />
            {t("exportCsv")}
          </a>
          <Link
            href={printUrl}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6B1616] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#841B1B]"
          >
            <Printer className="h-4 w-4" />
            {t("printRoster")}
          </Link>
        </div>
      </div>

      {/* Multi-Filter Bar */}
      <search className="rounded-2xl border border-[#EADFCB] bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6B1616]">
          <Filter className="h-3.5 w-3.5 text-[#D95F02]" />
          Drill-Down Filters
        </div>
        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
        >
          <div>
            <label htmlFor="an-event" className="mb-1 block text-xs font-semibold text-[#57534E]">
              Event
            </label>
            <select
              id="an-event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="seva-input w-full text-xs font-semibold"
            >
              <option value="ALL">All Events</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          {me?.role === "SUPER_ADMIN" ? (
            <div>
              <label htmlFor="an-state" className="mb-1 block text-xs font-semibold text-[#57534E]">
                State
              </label>
              <select
                id="an-state"
                value={stateId}
                onChange={(e) => {
                  setStateId(e.target.value);
                  setAshramId("ALL");
                }}
                className="seva-input w-full text-xs font-semibold"
              >
                <option value="ALL">All States</option>
                {states.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.code})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {me?.role === "SUPER_ADMIN" || me?.role === "STATE_ADMIN" ? (
            <div>
              <label htmlFor="an-ashram" className="mb-1 block text-xs font-semibold text-[#57534E]">
                Ashram
              </label>
              <select
                id="an-ashram"
                value={ashramId}
                onChange={(e) => setAshramId(e.target.value)}
                className="seva-input w-full text-xs font-semibold"
              >
                <option value="ALL">All Scoped Ashrams</option>
                {visibleAshrams.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label htmlFor="an-day" className="mb-1 block text-xs font-semibold text-[#57534E]">
              Event Day
            </label>
            <select
              id="an-day"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="seva-input w-full text-xs font-semibold"
            >
              <option value="ALL">All Days</option>
              <option value="1">Day 1</option>
              <option value="2">Day 2</option>
              <option value="3">Day 3</option>
            </select>
          </div>

          <div>
            <label htmlFor="an-status" className="mb-1 block text-xs font-semibold text-[#57534E]">
              Status
            </label>
            <select
              id="an-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="seva-input w-full text-xs font-semibold"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="ARRIVED">Arrived</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="MISSED">Missed</option>
            </select>
          </div>

          <div>
            <label htmlFor="an-turn" className="mb-1 block text-xs font-semibold text-[#57534E]">
              Seva Turn Type
            </label>
            <select
              id="an-turn"
              value={turnType}
              onChange={(e) => setTurnType(e.target.value)}
              className="seva-input w-full text-xs font-semibold"
            >
              <option value="all">All Turns</option>
              <option value="first">1st Seva Only</option>
              <option value="repeat">Repeat Sevas (2nd+)</option>
            </select>
          </div>
        </form>
      </search>

      {loading || !summary ? (
        <div className="rounded-2xl border border-[#EADFCB] bg-white p-12 text-center text-sm text-[#57534E]">
          Computing Path Prakash analytics...
        </div>
      ) : (
        <>
          {/* 6 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            <div className="rounded-2xl border border-[#EADFCB] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#57534E]">
                <span>Total Seva Slots</span>
                <Layers className="h-4 w-4 text-[#D95F02]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#6B1616]">
                {summary.totalEntries}
              </p>
              <p className="mt-1 text-xs text-[#57534E]">
                {summary.scheduledCount} upcoming
              </p>
            </div>

            <div className="rounded-2xl border border-[#EADFCB] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#57534E]">
                <span>Unique Devotees</span>
                <Users className="h-4 w-4 text-[#6B1616]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#1E1B18]">
                {summary.uniqueDevotees}
              </p>
              <p className="mt-1 text-xs text-[#57534E]">Matched by phone</p>
            </div>

            <div className="rounded-2xl border border-purple-300 bg-purple-50/70 p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-purple-900">
                <span>Repeat Sevas (2nd+)</span>
                <Repeat className="h-4 w-4 text-purple-700" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-purple-900">
                {summary.repeatEntries}
              </p>
              <p className="mt-1 text-xs font-semibold text-purple-800">
                {summary.repeatRate}% of total slots
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                <span>Attendance Rate</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-emerald-800">
                {summary.attendanceRate}%
              </p>
              <p className="mt-1 text-xs text-emerald-900">
                {summary.completedCount} done • {summary.arrivedCount} arrived
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-rose-900">
                <span>Missed Slots</span>
                <XCircle className="h-4 w-4 text-rose-700" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-rose-800">
                {summary.missedCount}
              </p>
              <p className="mt-1 text-xs text-rose-900">Reopened for standby</p>
            </div>

            <div className="rounded-2xl border border-[#EADFCB] bg-[#FDF7EC] p-4 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#7C4A15]">
                <span>Slot Fill Rate</span>
                <Activity className="h-4 w-4 text-[#D95F02]" />
              </div>
              <p className="mt-2 text-2xl font-extrabold text-[#D95F02]">
                {summary.slotCoverageRate}%
              </p>
              <p className="mt-1 text-xs text-[#57534E]">
                of {summary.totalPossibleSlots} total slots
              </p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Bar Chart: Ashram Comparison (1st vs Repeat) */}
            <div className="rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs lg:col-span-7">
              <h2 className="font-devotional text-lg font-bold text-[#6B1616]">
                Ashram-Wise Sevas (1st Time vs Repeat)
              </h2>
              <p className="mb-4 text-xs text-[#57534E]">
                Click any ashram row below to drill down into that center.
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.byAshram.slice(0, 8)}
                    margin={{ top: 10, right: 16, left: -12, bottom: 24 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D5" />
                    <XAxis
                      dataKey="city"
                      tick={{ fontSize: 11, fill: "#57534E" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#57534E" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar
                      dataKey="firstTimeCount"
                      name="1st Seva"
                      stackId="a"
                      fill="#D95F02"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="repeatCount"
                      name="Repeat Seva (2nd+)"
                      stackId="a"
                      fill="#7E22CE"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Donut Chart: Status Breakdown */}
            <div className="rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs lg:col-span-5">
              <h2 className="font-devotional text-lg font-bold text-[#6B1616]">
                Slot Completion & Arrival Split
              </h2>
              <p className="mb-4 text-xs text-[#57534E]">
                Distribution across Completed, Arrived, Scheduled, and Missed.
              </p>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.byStatus.filter((s) => s.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {data.byStatus
                        .filter((s) => s.value > 0)
                        .map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Area Chart: Day-Time Block Flow */}
            <div className="rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs lg:col-span-12">
              <h2 className="font-devotional text-lg font-bold text-[#6B1616]">
                6-Hour Block Attendance Trend (IST)
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.byTimeBlock}
                    margin={{ top: 10, right: 20, left: -10, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D5" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#57534E" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#57534E" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total Assigned"
                      stroke="#6B1616"
                      fill="#FDE68A"
                      fillOpacity={0.6}
                    />
                    <Area
                      type="monotone"
                      dataKey="completed"
                      name="Attended / Done"
                      stroke="#15803D"
                      fill="#86EFAC"
                      fillOpacity={0.5}
                    />
                    <Area
                      type="monotone"
                      dataKey="repeat"
                      name="Repeat Turns"
                      stroke="#7E22CE"
                      fill="#E9D5FF"
                      fillOpacity={0.6}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Table 1: Ashram Leaderboard */}
          <section className="space-y-2">
            <h2 className="font-devotional text-xl font-bold text-[#6B1616]">
              Ashram Performance Breakdown
            </h2>
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="ashram-leaderboard-cap"
              className="table-wrapper"
            >
              <table>
                <caption id="ashram-leaderboard-cap" className="visually-hidden">
                  Ashram Performance Breakdown
                </caption>
                <thead>
                  <tr>
                    <th>Satlok Ashram</th>
                    <th>State</th>
                    <th>Total Sevas</th>
                    <th>Unique Devotees</th>
                    <th>Repeat Turns</th>
                    <th>Completed</th>
                    <th>Missed</th>
                    <th>Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byAshram.map((a) => (
                    <tr
                      key={a.ashramId}
                      className="cursor-pointer hover:bg-[#FDF7EC]/70"
                      onClick={() =>
                        setAshramId(
                          ashramId === a.ashramId ? "ALL" : a.ashramId
                        )
                      }
                    >
                      <th>
                        <span className="font-bold text-[#6B1616]">
                          {a.ashramName}
                        </span>
                        <span className="block text-xs font-normal text-[#57534E]">
                          {a.city}
                        </span>
                      </th>
                      <td data-label="State">{a.stateName}</td>
                      <td data-label="Total Sevas" className="font-bold">
                        {a.totalEntries}
                      </td>
                      <td data-label="Unique Devotees">{a.uniqueDevotees}</td>
                      <td data-label="Repeat Turns">
                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-bold text-purple-900">
                          {a.repeatCount}
                        </span>
                      </td>
                      <td data-label="Completed">{a.completedCount}</td>
                      <td data-label="Missed">{a.missedCount}</td>
                      <td data-label="Attendance %" className="font-bold text-emerald-800">
                        {a.attendanceRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Table 2 & 3: Operator Activity + Top Repeat Devotees */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-2">
              <h2 className="font-devotional text-xl font-bold text-[#6B1616]">
                Sevadar / Operator Activity
              </h2>
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="op-activity-cap"
                className="table-wrapper"
              >
                <table>
                  <caption id="op-activity-cap" className="visually-hidden">
                    Operator Entry Activity
                  </caption>
                  <thead>
                    <tr>
                      <th>Sevadar</th>
                      <th>Role</th>
                      <th>Ashram</th>
                      <th>Logged</th>
                      <th>Repeats</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.byOperator.map((op) => (
                      <tr key={op.userId}>
                        <th>
                          <div className="font-semibold text-[#1E1B18]">
                            {op.fullName}
                          </div>
                          <div className="text-xs font-normal text-[#57534E]">
                            @{op.username}
                          </div>
                        </th>
                        <td data-label="Role">
                          <RoleBadge role={op.role} />
                        </td>
                        <td data-label="Ashram">{op.ashramName}</td>
                        <td data-label="Logged" className="font-bold text-[#6B1616]">
                          {op.totalLogged}
                        </td>
                        <td data-label="Repeats">{op.repeatLogged}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="font-devotional flex items-center gap-2 text-xl font-bold text-[#6B1616]">
                <Award className="h-5 w-5 text-purple-700" />
                Top Repeat Seva Devotees
              </h2>
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="repeat-dev-cap"
                className="table-wrapper"
              >
                <table>
                  <caption id="repeat-dev-cap" className="visually-hidden">
                    Top Repeat Seva Devotees
                  </caption>
                  <thead>
                    <tr>
                      <th>Devotee</th>
                      <th>Phone</th>
                      <th>Ashram</th>
                      <th>Total Turns</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topRepeatDevotees.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-[#57534E]">
                          No repeat turns matching current filters.
                        </td>
                      </tr>
                    ) : (
                      data.topRepeatDevotees.map((d) => (
                        <tr key={d.devoteeId} className="repeat-row">
                          <th>
                            <div className="font-bold text-[#6B1616]">
                              {d.fullName}
                            </div>
                            <div className="text-xs font-normal text-[#57534E]">
                              {d.cityVillage}
                            </div>
                          </th>
                          <td data-label="Phone">{d.phone}</td>
                          <td data-label="Ashram">{d.ashramName}</td>
                          <td data-label="Total Turns">
                            <TurnBadge
                              turnNumber={d.turnsCount}
                              isRepeat={true}
                              lang={lang}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
