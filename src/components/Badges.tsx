"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  Crown,
  MapPin,
  Repeat,
  Shield,
  Sparkles,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { formatTurnOrdinal } from "@/lib/slots";
import type { Lang } from "@/lib/i18n";

export function StatusBadge({
  status,
  lang = "en",
}: {
  status: string;
  lang?: Lang;
}) {
  switch (status) {
    case "COMPLETED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {lang === "hi" ? "पूर्ण" : "Completed"}
        </span>
      );
    case "ARRIVED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {lang === "hi" ? "उपस्थित" : "Arrived"}
        </span>
      );
    case "MISSED":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {lang === "hi" ? "छूटा" : "Missed"}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          {lang === "hi" ? "निर्धारित" : "Scheduled"}
        </span>
      );
  }
}

export function TurnBadge({
  turnNumber,
  isRepeat,
  lang = "en",
}: {
  turnNumber: number;
  isRepeat: boolean;
  lang?: Lang;
}) {
  const label = formatTurnOrdinal(turnNumber, lang);
  if (isRepeat || turnNumber >= 2) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-400 bg-gradient-to-r from-purple-100 via-fuchsia-50 to-amber-100 px-2.5 py-0.5 text-xs font-bold text-purple-950 shadow-xs">
        <Repeat className="h-3.5 w-3.5 text-purple-700" aria-hidden="true" />
        <span>{label}</span>
        <Sparkles className="h-3 w-3 text-amber-600" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#EADFCB] bg-[#FDF7EC] px-2.5 py-0.5 text-xs font-medium text-[#7C4A15]">
      {label}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  switch (role) {
    case "SUPER_ADMIN":
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
          <Crown className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
          Super Admin
        </span>
      );
    case "STATE_ADMIN":
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#D49B2A] bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#6B1616]">
          <Shield className="h-3.5 w-3.5 text-[#841B1B]" aria-hidden="true" />
          State Admin
        </span>
      );
    case "ASHRAM_ADMIN":
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-orange-300 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-900">
          <MapPin className="h-3.5 w-3.5 text-orange-700" aria-hidden="true" />
          Ashram Admin
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-800">
          <Users className="h-3.5 w-3.5 text-stone-600" aria-hidden="true" />
          Operator
        </span>
      );
  }
}

export function DikshaLabel(status: string, lang: Lang = "en"): string {
  const map: Record<string, { en: string; hi: string }> = {
    TAKEN: { en: "Naam Diksha Taken", hi: "नाम दीक्षा प्राप्त" },
    FIRST_MANTRA: { en: "Pratham Naam", hi: "प्रथम नाम" },
    SATNAAM: { en: "Satnaam", hi: "सतनाम" },
    SARNAAM: { en: "Sarnaam", hi: "सारनाम" },
    NOT_TAKEN: { en: "Not Yet Initiated", hi: "अदीक्षित" },
  };
  return map[status]?.[lang] ?? status;
}
