"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  Stethoscope,
  Users,
  MessageCircle,
} from "lucide-react";
import { useI18n } from "@/components/providers";
import { Logo } from "@/components/brand";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

const items = [
  { href: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard, roles: ["ADMIN", "RECEPTIONIST", "DENTIST", "ACCOUNTANT"] },
  { href: "/patients", key: "nav.patients", icon: Users, roles: ["ADMIN", "RECEPTIONIST", "DENTIST", "ACCOUNTANT"] },
  { href: "/appointments", key: "nav.appointments", icon: CalendarDays, roles: ["ADMIN", "RECEPTIONIST", "DENTIST"] },
  { href: "/billing", key: "nav.billing", icon: ReceiptText, roles: ["ADMIN", "RECEPTIONIST", "ACCOUNTANT"] },
  { href: "/whatsapp", key: "nav.whatsapp", icon: MessageCircle, roles: ["ADMIN", "RECEPTIONIST"] },
  { href: "/inventory", key: "nav.inventory", icon: Package, roles: ["ADMIN", "RECEPTIONIST"] },
  { href: "/settings", key: "nav.settings", icon: Settings, roles: ["ADMIN"] },
];

export function Sidebar({ role, clinicName }: { role: Role; clinicName: string }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const allowed = items.filter((item) => item.roles.includes(role));

  return (
    <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 flex-col border-e border-border bg-white/95 backdrop-blur md:flex">
      <div className="flex items-center gap-3 px-5 py-5">
        <Logo />
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold leading-tight text-slate-900">{t("common.shortName")}</p>
          <p className="mt-0.5 truncate text-[10px] font-medium text-muted-foreground">{clinicName}</p>
        </div>
      </div>

      <div className="mx-5 mb-2 h-px bg-border" />
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80">{t("nav.management")}</p>
        {allowed.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all",
                active
                  ? "bg-teal-50 text-teal-800 shadow-[inset_3px_0_0_0] shadow-teal-500"
                  : "text-slate-500 hover:bg-muted hover:text-slate-900",
              )}
            >
              <Icon className={cn("size-[18px]", active ? "text-teal-600" : "text-slate-400 group-hover:text-slate-600")} />
              <span className="truncate">{t(item.key)}</span>
            </Link>
          );
        })}
      </nav>

      <div className="m-3 rounded-xl bg-gradient-to-br from-teal-700 to-cyan-900 p-4 text-white">
        <div className="flex items-center gap-2 text-xs font-bold">
          <Stethoscope className="size-4" /> {t("common.appName")}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-teal-100/90">{t("auth.secure")}</p>
      </div>
    </aside>
  );
}
