"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Crown,
  Layers,
  MapPin,
  Repeat,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { BrandEmblem } from "./BrandEmblem";
import { LanguageToggle } from "./LanguageToggle";
import { useLanguage } from "./LanguageProvider";
import { formatIstDateTime } from "@/lib/slots";

interface AshramItem {
  id: string;
  name: string;
  nameHi: string;
  city: string;
  address: string;
}

interface StateItem {
  id: string;
  name: string;
  nameHi: string;
  code: string;
  ashrams: AshramItem[];
}

interface ActiveEventItem {
  id: string;
  title: string;
  titleHi: string;
  description: string | null;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  status: string;
  totalSlots: number;
}

interface LandingPageClientProps {
  activeEvent: ActiveEventItem | null;
  states: StateItem[];
  stats: {
    stateCount: number;
    ashramCount: number;
    totalEntries: number;
    repeatEntries: number;
  };
  isLoggedIn: boolean;
}

export function LandingPageClient({
  activeEvent,
  states,
  stats,
  isLoggedIn,
}: LandingPageClientProps) {
  const { lang, t } = useLanguage();

  const pillars = [
    {
      icon: CalendarClock,
      title: t("pillar1Title"),
      desc: t("pillar1Desc"),
    },
    {
      icon: Clock,
      title: t("pillar2Title"),
      desc: t("pillar2Desc"),
    },
    {
      icon: Repeat,
      title: t("pillar3Title"),
      desc: t("pillar3Desc"),
    },
    {
      icon: ShieldCheck,
      title: t("pillar4Title"),
      desc: t("pillar4Desc"),
    },
  ];

  const roles = [
    {
      tier: "Layer 1 • Gate & Slot Desk",
      icon: Users,
      title: t("roleOperator"),
      desc: t("roleOperatorDesc"),
      accent: "border-l-[#D95F02]",
    },
    {
      tier: "Layer 2 • Ashram Head",
      icon: MapPin,
      title: t("roleAshramAdmin"),
      desc: t("roleAshramAdminDesc"),
      accent: "border-l-[#841B1B]",
    },
    {
      tier: "Layer 3 • State Head",
      icon: Layers,
      title: t("roleStateAdmin"),
      desc: t("roleStateAdminDesc"),
      accent: "border-l-[#D49B2A]",
    },
    {
      tier: "Layer 4 • Central Headquarters",
      icon: Crown,
      title: t("roleSuperAdmin"),
      desc: t("roleSuperAdminDesc"),
      accent: "border-l-purple-700",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#1E1B18]">
      {/* Top Devotional Utility Bar (inspired by jagatgururampalji.org / satlokashram.org) */}
      <div className="bg-[#6B1616] text-[#FFFDF7]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
          <div className="flex items-center gap-2 font-medium">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#841B1B] px-2.5 py-0.5 font-semibold text-[#FDE68A]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {t("satSaheb")}
            </span>
            <span className="hidden text-[#FDE68A]/90 sm:inline">
              {t("topBannerTagline")}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <LanguageToggle compact />
            <Link
              href={isLoggedIn ? "/portal" : "/login"}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D95F02] px-3 py-1 font-semibold text-white transition hover:bg-[#B44B00]"
            >
              {isLoggedIn ? t("goToPortal") : t("portalLogin")}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#EADFCB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <BrandEmblem size={46} />
            <div>
              <p className="font-devotional text-lg font-bold leading-tight text-[#6B1616]">
                {t("brandTitle")}
              </p>
              <p className="text-xs font-semibold tracking-wide text-[#D95F02]">
                {t("brandSubtitle")}
              </p>
            </div>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-semibold text-[#57534E] md:flex"
          >
            <a href="#top" className="hover:text-[#6B1616]">
              {t("navHome")}
            </a>
            <a href="#about" className="hover:text-[#6B1616]">
              {t("navAbout")}
            </a>
            <a href="#ashrams" className="hover:text-[#6B1616]">
              {t("navAshrams")}
            </a>
            <a href="#hierarchy" className="hover:text-[#6B1616]">
              {t("navHierarchy")}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block">
              <LanguageToggle />
            </div>
            <Link
              href={isLoggedIn ? "/portal" : "/login"}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6B1616] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#841B1B]"
            >
              {isLoggedIn ? t("goToPortal") : t("portalLogin")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="top"
        className="relative overflow-hidden border-b border-[#EADFCB] bg-[#2D0B0B]"
      >
        <img
          src="/images/hero-satlok-ashram.png"
          alt="Serene Satlok Ashram campus at sunrise"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#3F0D0D]/95 via-[#5C1515]/85 to-[#2B0B0B]/80"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/50 bg-[#841B1B]/80 px-3.5 py-1.5 text-xs font-semibold text-[#FDE68A]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#F59E0B]" />
              {t("heroBadge")}
            </div>

            <h1 className="font-devotional mt-5 text-3xl font-bold leading-tight text-white sm:text-5xl">
              {t("heroTitle")}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#FDE68A]/90 sm:text-lg">
              {t("heroSubtitle")}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href={isLoggedIn ? "/portal" : "/login"}
                className="inline-flex items-center gap-2 rounded-xl bg-[#D95F02] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-[#B44B00]"
              >
                {t("heroCtaPrimary")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#ashrams"
                className="inline-flex items-center gap-2 rounded-xl border border-[#FDE68A]/40 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <MapPin className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                {t("heroCtaSecondary")}
              </a>
            </div>
          </div>

          {/* Synchronized Live Event Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#D49B2A]/40 bg-[#FFFDF7] p-6 text-[#1E1B18] shadow-2xl">
              <div className="flex items-center justify-between gap-2 border-b border-[#EADFCB] pb-4">
                <div className="flex items-center gap-2.5">
                  <BrandEmblem size={38} />
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#D95F02]">
                      {t("liveEventLabel")}
                    </span>
                    <h2 className="font-devotional text-lg font-bold text-[#6B1616]">
                      {activeEvent
                        ? lang === "hi"
                          ? activeEvent.titleHi
                          : activeEvent.title
                        : "Path Prakash Seva"}
                    </h2>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                  {activeEvent?.status ?? "ACTIVE"}
                </span>
              </div>

              {activeEvent ? (
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-xl bg-[#FDF7EC] px-3.5 py-2.5">
                    <span className="font-medium text-[#57534E]">
                      {t("startsAtLabel")}
                    </span>
                    <span className="font-bold text-[#6B1616]">
                      {formatIstDateTime(activeEvent.startTime)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#FDF7EC] px-3.5 py-2.5">
                    <span className="font-medium text-[#57534E]">
                      Slot Rhythm
                    </span>
                    <span className="font-bold text-[#1E1B18]">
                      {activeEvent.slotDurationMinutes} min × {activeEvent.totalSlots}{" "}
                      turns
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-[#EADFCB] bg-white p-3">
                  <p className="text-xl font-extrabold text-[#6B1616]">
                    {stats.ashramCount}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#57534E]">
                    {t("ashramsCountLabel")}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EADFCB] bg-white p-3">
                  <p className="text-xl font-extrabold text-[#D95F02]">
                    {stats.totalEntries}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-[#57534E]">
                    {t("sevasLoggedLabel")}
                  </p>
                </div>
                <div className="rounded-xl border border-purple-200 bg-purple-50 p-3">
                  <p className="text-xl font-extrabold text-purple-800">
                    {stats.repeatEntries}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-purple-900">
                    {t("repeatTurnsLabel")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Path Prakash Seva Section */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#EADFCB] bg-white p-2 shadow-md">
              <img
                src="/images/path-prakash-granth.png"
                alt="Sacred Granth resting on wooden rehal with marigold flowers and brass diya"
                className="aspect-[4/3] w-full rounded-xl object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF7EC] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#D95F02]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              {t("satSaheb")} • Amarvaani Path
            </span>
            <h2 className="font-devotional mt-3 text-3xl font-bold text-[#6B1616]">
              {t("aboutTitle")}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#57534E]">
              {t("aboutSubtitle")}
            </p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              {pillars.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[#EADFCB] bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#FDF7EC] text-[#D95F02]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-bold text-[#6B1616]">{item.title}</h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Participating Satlok Ashrams Directory */}
      <section
        id="ashrams"
        className="border-y border-[#EADFCB] bg-[#FDF7EC]/70 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <h2 className="font-devotional text-3xl font-bold text-[#6B1616]">
              {t("ashramsSectionTitle")}
            </h2>
            <p className="mt-2 text-base text-[#57534E]">
              {t("ashramsSectionSubtitle")}
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {states.map((st) => (
              <div
                key={st.id}
                className="flex flex-col rounded-2xl border border-[#EADFCB] bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between border-b border-[#F3EAD9] pb-3">
                  <div>
                    <h3 className="font-devotional text-lg font-bold text-[#6B1616]">
                      {lang === "hi" ? st.nameHi : st.name}
                    </h3>
                    <p className="text-xs text-[#57534E]">
                      {lang === "hi" ? st.name : st.nameHi}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#FDF7EC] px-2.5 py-1 text-xs font-bold text-[#D95F02]">
                    {st.code} • {st.ashrams.length}
                  </span>
                </div>

                <ul className="mt-4 space-y-3">
                  {st.ashrams.map((a) => (
                    <li
                      key={a.id}
                      className="flex items-start gap-2.5 text-sm"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#D95F02]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold text-[#1E1B18]">
                          {lang === "hi" ? a.nameHi : a.name}
                        </p>
                        <p className="text-xs text-[#57534E]">{a.address}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Tier Hierarchy Overview */}
      <section id="hierarchy" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="font-devotional text-3xl font-bold text-[#6B1616]">
            {t("hierarchyTitle")}
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-base text-[#57534E]">
            {t("hierarchySubtitle")}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map((r) => {
            const Icon = r.icon;
            return (
              <div
                key={r.title}
                className={`rounded-2xl border border-[#EADFCB] border-l-4 ${r.accent} bg-white p-5 shadow-xs`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[#D95F02]">
                  {r.tier}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Icon className="h-5 w-5 text-[#6B1616]" aria-hidden="true" />
                  <h3 className="font-bold text-[#1E1B18]">{r.title}</h3>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[#57534E]">
                  {r.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href={isLoggedIn ? "/portal" : "/login"}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6B1616] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#841B1B]"
          >
            {isLoggedIn ? t("goToPortal") : t("portalLogin")}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EADFCB] bg-[#6B1616] py-10 text-[#FFFDF7]">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
          <div className="flex justify-center">
            <BrandEmblem size={44} />
          </div>
          <p className="font-devotional mt-3 text-lg text-[#FDE68A]">
            {t("footerQuote")}
          </p>
          <p className="mt-2 text-xs text-[#FFFDF7]/80">
            {t("footerDisclaimer")}
          </p>
        </div>
      </footer>
    </div>
  );
}
