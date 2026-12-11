import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function money(value: number, locale: Locale = "en") {
  const formatted = new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US", {
    maximumFractionDigits: 0,
  }).format(value || 0);
  return locale === "ar" ? `${formatted} ر.س` : `SAR ${formatted}`;
}

export function num(value: number, locale: Locale = "en") {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US").format(value || 0);
}

export function formatDate(value?: string | Date | null, locale: Locale = "en", withTime = false) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

export function formatTime(value?: string | Date | null, locale: Locale = "en") {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function isoDay(date: Date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function toE164(input: string): string | null {
  let d = (input || "").replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (d.startsWith("00966")) d = d.slice(5);
  if (d.startsWith("966")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  if (!d.startsWith("5")) return null;
  if (d.length !== 9) return null;
  return `+966${d}`;
}

export function waLink(phone: string, message: string) {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

// Keeps an LTR phone number in the right order inside RTL text or a <select> option.
export function ltrIsolate(value: string) {
  return `\u2066${value}\u2069`;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function renderTemplate(
  body: string,
  vars: { patientName: string; clinicName: string; clinicPhone: string; appointmentDate?: string; appointmentTime?: string },
) {
  return body
    .replace(/\{patient_name\}/g, vars.patientName)
    .replace(/\{clinic_name\}/g, vars.clinicName)
    .replace(/\{clinic_phone\}/g, vars.clinicPhone)
    .replace(/\{appointment_date\}/g, vars.appointmentDate ?? "—")
    .replace(/\{appointment_time\}/g, vars.appointmentTime ?? "—");
}

export function dayName(date: Date, locale: Locale, short = true) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", {
    weekday: short ? "short" : "long",
  }).format(date);
}

export function percentage(part: number, total: number) {
  if (!total) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}
