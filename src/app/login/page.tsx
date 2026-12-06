"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  LogIn,
  Sparkles,
} from "lucide-react";
import { BrandEmblem } from "@/components/BrandEmblem";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/components/LanguageProvider";

const DEMO_ACCOUNTS = [
  { label: "Super Admin (All India)", username: "superadmin", role: "SUPER_ADMIN" },
  { label: "State Head (Maharashtra)", username: "mh_admin", role: "STATE_ADMIN" },
  { label: "State Head (Haryana)", username: "hr_admin", role: "STATE_ADMIN" },
  { label: "Ashram Head (Pune)", username: "pune_admin", role: "ASHRAM_ADMIN" },
  { label: "Ashram Head (Dhanana)", username: "dhanana_admin", role: "ASHRAM_ADMIN" },
  { label: "Operator (Pune Gate 1)", username: "pune_op1", role: "OPERATOR" },
  { label: "Operator (Dhanana Desk)", username: "dhanana_op1", role: "OPERATOR" },
];

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDemo, setShowDemo] = useState(true);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Sign in failed.");
        setSubmitting(false);
        return;
      }
      router.push("/portal");
      router.refresh();
    } catch {
      setErrorMsg("Network error. Please try again.");
      setSubmitting(false);
    }
  };

  const quickFill = (demoUser: string) => {
    setUsername(demoUser);
    setPassword("Seva@123");
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-md items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6B1616] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("navHome")}
        </Link>
        <LanguageToggle compact />
      </div>

      <main className="mx-auto mt-6 max-w-md">
        <div className="rounded-2xl border border-[#EADFCB] bg-white p-6 shadow-lg sm:p-8">
          <div className="flex flex-col items-center text-center">
            <BrandEmblem size={58} />
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#FDF7EC] px-3 py-0.5 text-xs font-bold text-[#D95F02]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              {t("satSaheb")}
            </span>
            <h1 className="font-devotional mt-2 text-2xl font-bold text-[#6B1616]">
              {t("loginTitle")}
            </h1>
            <p className="mt-1 text-sm text-[#57534E]">{t("loginSubtitle")}</p>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-sm text-rose-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="login-username"
                className="text-sm font-semibold text-[#1E1B18]"
              >
                {t("usernameLabel")} <span aria-hidden="true" className="text-rose-700">*</span>
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. pune_op1 or superadmin"
                className="seva-input w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-sm font-semibold text-[#1E1B18]"
                >
                  {t("passwordLabel")} <span aria-hidden="true" className="text-rose-700">*</span>
                </label>
                <button
                  type="button"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? t("hidePassword") : t("showPassword")}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1616] hover:underline"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("hidePassword")}
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      {t("showPassword")}
                    </>
                  )}
                </button>
              </div>
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="seva-input w-full"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="seva-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#D95F02] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#B44B00] disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {submitting ? t("signingIn") : t("signInBtn")}
            </button>
          </form>

          {/* Collapsible Demo Accounts Reference */}
          <div className="mt-6 border-t border-[#EADFCB] pt-4">
            <button
              type="button"
              aria-expanded={showDemo}
              onClick={() => setShowDemo((v) => !v)}
              className="flex w-full items-center justify-between text-left text-xs font-bold text-[#6B1616]"
            >
              <span>{t("demoAccountsTitle")}</span>
              {showDemo ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {showDemo ? (
              <div className="mt-3 grid grid-cols-1 gap-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => quickFill(acc.username)}
                    className="flex items-center justify-between rounded-lg border border-[#EADFCB] bg-[#FFFDF7] px-3 py-2 text-left text-xs transition hover:border-[#D95F02] hover:bg-[#FDF7EC]"
                  >
                    <span className="font-semibold text-[#1E1B18]">{acc.label}</span>
                    <span className="font-mono text-[11px] font-bold text-[#6B1616]">
                      @{acc.username}
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
