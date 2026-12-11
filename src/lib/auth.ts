import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, UserView } from "./types";

const COOKIE = "clinic_session";
const MAX_AGE = 60 * 60 * 24 * 7;

const DEV_SECRET = "amal-dental-dev-secret-change-in-production";
let warned = false;

function secret() {
  const value = process.env.AUTH_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production" && !warned) {
    warned = true;
    console.warn("[auth] AUTH_SECRET is not set. Sessions use the development secret. Set AUTH_SECRET before sharing the app.");
  }
  return DEV_SECRET;
}

function sign(payload: string) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export async function createSession(user: UserView) {
  const payload = Buffer.from(
    JSON.stringify({ ...user, exp: Date.now() + MAX_AGE * 1000 }),
    "utf8",
  ).toString("base64url");
  const token = `${payload}.${sign(payload)}`;
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getSessionUser(): Promise<UserView | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  if (sign(payload) !== signature) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Date.now()) return null;
    return {
      id: data.id,
      name: data.name,
      email: data.email,
      role: data.role,
      phone: data.phone ?? null,
      preferredLocale: data.preferredLocale === "en" ? "en" : "ar",
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<UserView> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

const access: Record<Role, string[]> = {
  ADMIN: ["dashboard", "patients", "appointments", "billing", "whatsapp", "inventory", "settings"],
  RECEPTIONIST: ["dashboard", "patients", "appointments", "billing", "whatsapp", "inventory"],
  DENTIST: ["dashboard", "patients", "appointments"],
  ACCOUNTANT: ["dashboard", "patients", "billing"],
};

export function canAccess(role: Role, area: string) {
  return access[role]?.includes(area) ?? false;
}
