"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarDays, ChevronDown, LayoutDashboard, LogOut, Menu, MessageCircle, Package, ReceiptText, Search, Settings, Users, X } from "lucide-react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Logo } from "@/components/brand";
import { useI18n } from "@/components/providers";
import { logoutAction } from "@/app/actions";
import { Avatar, Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { Role, UserView } from "@/lib/types";

const nav = [
  { href: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard, roles: ["ADMIN", "RECEPTIONIST", "DENTIST", "ACCOUNTANT"] },
  { href: "/patients", key: "nav.patients", icon: Users, roles: ["ADMIN", "RECEPTIONIST", "DENTIST", "ACCOUNTANT"] },
  { href: "/appointments", key: "nav.appointments", icon: CalendarDays, roles: ["ADMIN", "RECEPTIONIST", "DENTIST"] },
  { href: "/billing", key: "nav.billing", icon: ReceiptText, roles: ["ADMIN", "RECEPTIONIST", "ACCOUNTANT"] },
  { href: "/whatsapp", key: "nav.whatsapp", icon: MessageCircle, roles: ["ADMIN", "RECEPTIONIST"] },
  { href: "/inventory", key: "nav.inventory", icon: Package, roles: ["ADMIN", "RECEPTIONIST"] },
  { href: "/settings", key: "nav.settings", icon: Settings, roles: ["ADMIN"] },
];

export function Header({
  user,
  clinicName,
  notifications,
  demo,
}: {
  user: UserView;
  clinicName: string;
  notifications: { lowStock: number; labDue: number; unpaid: number };
  demo: boolean;
}) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const total = notifications.lowStock + notifications.labDue + notifications.unpaid;
  const allowed = nav.filter((item) => item.roles.includes(user.role as Role));

  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setMounted(true), []);

  // Close on any route change.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Close on Escape, and lock page scroll while the drawer is open.
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  // Close when the viewport grows to desktop width.
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/85 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 md:px-6">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label={t("nav.openMenu")}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          className="flex size-9 items-center justify-center rounded-lg border border-border bg-white text-slate-600 md:hidden"
        >
          <Menu className="size-5" />
        </button>

        {menuOpen && mounted
          ? createPortal(
              <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={t("nav.openMenu")}>
            <button
              type="button"
              aria-label={t("nav.closeMenu")}
              onClick={closeMenu}
              className="absolute inset-0 h-full w-full cursor-default bg-slate-900/40 backdrop-blur-[2px]"
            />
            <div
              id="mobile-nav-drawer"
              className="absolute inset-y-0 start-0 flex h-full w-[82%] max-w-xs flex-col border-e border-border bg-white shadow-2xl"
            >
              <div className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-4">
                <Logo size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{t("common.shortName")}</span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={closeMenu}
                  aria-label={t("nav.closeMenu")}
                  className="flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-muted"
                >
                  <X className="size-4.5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
                {allowed.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMenu}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold",
                        active ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-muted",
                      )}
                    >
                      <Icon className="size-4.5" /> {t(item.key)}
                    </Link>
                  );
                })}
              </nav>
              <div className="shrink-0 border-t border-border px-4 py-3">
                <p className="truncate text-xs font-bold text-slate-800">{user.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
              </div>
            </div>
          </div>,
              document.body,
            )
          : null}

        <div className="flex items-center gap-2 md:hidden">
          <Logo size="sm" />
          <span className="max-w-32 truncate text-xs font-bold">{t("common.shortName")}</span>
        </div>

        <div className="hidden min-w-0 flex-col lg:flex">
          <span className="truncate text-sm font-bold text-slate-800">{clinicName}</span>
          <span className="text-[10px] font-medium text-muted-foreground">{t("common.tagline")}</span>
        </div>

        <form action="/patients" className="relative ms-auto hidden w-full max-w-xs lg:block">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            name="q"
            placeholder={t("common.searchPatients")}
            className="h-9 w-full rounded-full border border-border bg-muted/50 ps-9 pe-3 text-xs outline-none transition focus:border-teal-400 focus:bg-white focus:ring-2 focus:ring-teal-100"
          />
        </form>

        <div className="ms-auto flex items-center gap-2 lg:ms-0">
          {demo ? (
            <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700 xl:inline">
              {t("common.demoBadge")}
            </span>
          ) : null}
          <LocaleSwitcher />

          <details className="relative">
            <summary className="relative flex size-9 cursor-pointer list-none items-center justify-center rounded-full border border-border bg-white text-slate-600 hover:bg-muted [&::-webkit-details-marker]:hidden">
              <Bell className="size-[18px]" />
              {total > 0 ? (
                <span className="absolute -end-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-rose-500 text-[9px] font-bold text-white">
                  {total > 9 ? "9+" : total}
                </span>
              ) : null}
            </summary>
            <div className="absolute end-0 top-11 w-72 rounded-xl border border-border bg-white p-2 shadow-xl">
              <p className="px-3 py-2 text-xs font-bold text-slate-800">{t("notifications.title")}</p>
              {[
                { href: "/inventory?tab=stock", label: t("notifications.lowStock"), value: notifications.lowStock },
                { href: "/inventory?tab=labs", label: t("notifications.labDue"), value: notifications.labDue },
                { href: "/billing", label: t("notifications.unpaid"), value: notifications.unpaid },
              ].map((item) => (
                <Link key={item.label} href={item.href} className="flex items-center justify-between rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-muted">
                  <span>{item.label}</span>
                  <Badge variant={item.value > 0 ? "warning" : "outline"}>{item.value}</Badge>
                </Link>
              ))}
            </div>
          </details>

          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-border bg-white py-1 pe-2 ps-1 [&::-webkit-details-marker]:hidden">
              <Avatar name={user.name} className="size-7 text-[10px]" />
              <span className="hidden max-w-28 truncate text-xs font-bold text-slate-700 sm:block">{user.name}</span>
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </summary>
            <div className="absolute end-0 top-11 w-64 rounded-xl border border-border bg-white p-2 shadow-xl">
              <div className="px-3 py-2">
                <p className="text-sm font-bold text-slate-900">{user.name}</p>
                <p className="text-[11px] text-muted-foreground">{user.email}</p>
                <Badge variant="primary" className="mt-2">{t(`roles.${user.role}`)}</Badge>
              </div>
              <div className="my-1 h-px bg-border" />
              <Link href="/settings" className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-muted">
                <Settings className="size-4" /> {t("common.profile")}
              </Link>
              <form action={logoutAction}>
                <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50">
                  <LogOut className="size-4" /> {t("common.logout")}
                </button>
              </form>
              <p className="px-3 py-2 text-[10px] text-muted-foreground">
                {t("settings.preferredLocale")}: {locale === "ar" ? "العربية" : "English"}
              </p>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
