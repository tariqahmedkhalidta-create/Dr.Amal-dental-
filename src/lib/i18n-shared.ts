import en from "../../messages/en.json";
import ar from "../../messages/ar.json";
import type { Locale } from "./types";

export type Dict = typeof en;
export const dictionaries: Record<Locale, Dict> = { en, ar };
export const locales: Locale[] = ["ar", "en"];

export function isLocale(value?: string | null): value is Locale {
  return value === "ar" || value === "en";
}

export function translate(dict: Dict, key: string): string {
  const parts = key.split(".");
  let current: unknown = dict;
  for (const part of parts) {
    if (typeof current !== "object" || current === null) return key;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : key;
}
