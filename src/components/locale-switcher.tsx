"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/providers";
import { setPreferredLocaleAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/types";

export function LocaleSwitcher({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const { locale } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function switchTo(next: Locale) {
    if (next === locale) return;
    document.cookie = `locale=${next};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    startTransition(async () => {
      await setPreferredLocaleAction(next);
      router.refresh();
    });
  }

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border p-0.5 text-[11px] font-bold",
        tone === "light" ? "border-border bg-white shadow-sm" : "border-white/25 bg-white/10 backdrop-blur",
        pending && "opacity-60",
        className,
      )}
      role="group"
      aria-label="Language"
    >
      {(["ar", "en"] as Locale[]).map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => switchTo(item)}
          aria-pressed={locale === item}
          className={cn(
            "rounded-full px-3 py-1.5 transition-colors",
            locale === item
              ? tone === "light"
                ? "bg-teal-600 text-white"
                : "bg-white text-teal-800"
              : tone === "light"
                ? "text-slate-500 hover:text-slate-800"
                : "text-white/80 hover:text-white",
          )}
        >
          {item === "ar" ? "العربية" : "EN"}
        </button>
      ))}
    </div>
  );
}
