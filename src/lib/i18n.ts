import "server-only";
import { cookies } from "next/headers";
import { dictionaries, isLocale, translate, type Dict } from "./i18n-shared";
import type { Locale } from "./types";

export { dictionaries, isLocale, locales, translate } from "./i18n-shared";
export type { Dict } from "./i18n-shared";

export async function getLocale(fallback?: string | null): Promise<Locale> {
  const store = await cookies();
  const cookieLocale = store.get("locale")?.value;
  if (isLocale(cookieLocale)) return cookieLocale;
  if (isLocale(fallback)) return fallback;
  return "ar";
}

export async function getDictionary(locale?: Locale): Promise<Dict> {
  const resolved = locale ?? (await getLocale());
  return dictionaries[resolved];
}
