"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardCheck,
  Home,
  LogOut,
  Menu,
  Printer,
  Users,
  X,
} from "lucide-react";
import { BrandEmblem } from "./BrandEmblem";
import { LanguageToggle } from "./LanguageToggle";
import { useLanguage } from "./LanguageProvider";
import { RoleBadge } from "./Badges";

export interface PortalUser {
  id: string;
  username: string;
  fullName: string;
  phone: string;
  role: "SUPER_ADMIN" | "STATE_ADMIN" | "ASHRAM_ADMIN" | "OPERATOR";
  stateId: string | null;
  ashramId: string | null;
  state: { id: string; name: string; nameHi: string; code: string } | null;
  ashram: {
    id: string;
    name: string;
    nameHi: string;
    city: string;
    stateId: string;
  } | null;
}

export function PortalShell({
  user,
  children,
}: {
  user: PortalUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const isOperator = user.role === "OPERATOR";
  const isStateOrSuper =
    user.role === "SUPER_ADMIN" || user.role === "STATE_ADMIN";

  const navItems = [
    {
      href: "/portal/desk",
      label: t("navDesk"),
      icon: ClipboardCheck,
      show: true,
    },
    {
      href: "/portal/analytics",
      label: t("navAnalytics"),
      icon: BarChart3,
      show: !isOperator,
    },
    {
      href: "/portal/team",
      label: t("navTeam"),
      icon: Users,
      show: !isOperator,
    },
    {
      href: "/portal/ashrams",
      label: t("navAshramsMgmt"),
      icon: Building2,
      show: isStateOrSuper,
    },
    {
      href: "/portal/events",
      label: t("navEvents"),
      icon: CalendarClock,
      show: !isOperator,
    },
    {
      href: "/portal/print-roster",
      label: t("printRoster"),
      icon: Printer,
      show: true,
    },
  ].filter((item) => item.show);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const scopeLabel =
    user.role === "SUPER_ADMIN"
      ? "All India • Headquarters"
      : user.role === "STATE_ADMIN"
        ? `${lang === "hi" ? user.state?.nameHi : user.state?.name} State`
        : `${lang === "hi" ? user.ashram?.nameHi : user.ashram?.name}`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#6B1616] text-[#FFFDF7]">
      <div>
        <div className="flex items-center justify-between gap-2 border-b border-white/15 px-4 py-4">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            onClick={() => setMobileNavOpen(false)}
          >
            <BrandEmblem size={40} />
            <div>
              <p className="font-devotional text-base font-bold leading-tight text-[#FDE68A]">
                {t("satSaheb")}
              </p>
              <p className="text-xs font-medium text-white/90">
                {t("brandSubtitle")}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Profile Card */}
        <div className="mx-3 mt-4 rounded-xl border border-white/15 bg-[#841B1B]/70 p-3">
          <p className="truncate text-sm font-bold text-white">
            {user.fullName}
          </p>
          <p className="mt-0.5 text-xs text-[#FDE68A]/90">@{user.username}</p>
          <div className="mt-2">
            <RoleBadge role={user.role} />
          </div>
          <p className="mt-2 truncate text-xs text-white/80">{scopeLabel}</p>
        </div>

        <nav aria-label="Portal navigation" className="mt-5 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-[#D95F02] text-white shadow-sm"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/15 p-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-white/85 hover:bg-white/10"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          {t("navHome")}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl bg-black/20 px-3 py-2.5 text-xs font-bold text-[#FDE68A] transition hover:bg-black/35"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {t("signOut")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#1E1B18] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-68 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#EADFCB] bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EADFCB] bg-white text-[#6B1616] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#D95F02]">
                {t("satSaheb")} • {scopeLabel}
              </p>
              <p className="font-devotional text-base font-bold text-[#6B1616] sm:text-lg">
                {t("brandSubtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageToggle compact />
            <button
              type="button"
              onClick={handleLogout}
              className="hidden items-center gap-1.5 rounded-xl border border-[#EADFCB] bg-white px-3 py-1.5 text-xs font-semibold text-[#6B1616] hover:bg-[#FDF7EC] sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {t("signOut")}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 print-only-full">{children}</main>
      </div>
    </div>
  );
}
