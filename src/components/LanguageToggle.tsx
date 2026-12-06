"use client";

import React from "react";
import { Languages } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { lang, toggleLang } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={lang === "en" ? "Switch language to Hindi" : "Switch language to English"}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#D49B2A]/60 bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#6B1616] shadow-xs transition hover:bg-[#FDF7EC]"
    >
      <Languages className="h-3.5 w-3.5 text-[#D95F02]" aria-hidden="true" />
      {compact ? (
        <span>{lang === "en" ? "हिंदी" : "EN"}</span>
      ) : (
        <span>{lang === "en" ? "English | हिंदी" : "हिंदी | English"}</span>
      )}
    </button>
  );
}
