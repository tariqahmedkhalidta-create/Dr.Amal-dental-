"use client";

import { createContext, useContext } from "react";
import type { Dict } from "@/lib/i18n-shared";
import type { Locale } from "@/lib/types";
import { translate } from "@/lib/i18n-shared";

type I18nValue = {
  locale: Locale;
  dict: Dict;
  dir: "rtl" | "ltr";
  t: (key: string) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, dict, children }: { locale: Locale; dict: Dict; children: React.ReactNode }) {
  const value: I18nValue = {
    locale,
    dict,
    dir: locale === "ar" ? "rtl" : "ltr",
    t: (key: string) => translate(dict, key),
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used inside I18nProvider");
  }
  return context;
}
