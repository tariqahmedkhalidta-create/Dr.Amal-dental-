"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui";
import { cn } from "@/lib/utils";

export function Modal({
  label,
  title,
  children,
  variant = "default",
  size = "default",
  className,
  icon,
  defaultOpen = false,
  wide = false,
}: {
  label: React.ReactNode;
  title: string;
  children: React.ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <Button type="button" variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        {icon}
        {label}
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-sm sm:items-center">
          <div className="absolute inset-0" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className={cn("relative z-10 my-6 w-full animate-fade-up rounded-2xl border border-border bg-white shadow-2xl", wide ? "max-w-3xl" : "max-w-lg")}>
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <h2 className="text-sm font-bold text-slate-900">{title}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className={cn("p-5", className)}>{children}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
