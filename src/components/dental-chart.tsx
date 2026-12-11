"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers";
import { saveToothAction } from "@/app/actions";
import { cn } from "@/lib/utils";
import type { ToothCondition } from "@/lib/types";

const UPPER = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];

const conditionStyles: Record<ToothCondition, { bg: string; dot: string; ring: string }> = {
  HEALTHY: { bg: "bg-white text-slate-600", dot: "bg-slate-200", ring: "ring-slate-200" },
  CARIES: { bg: "bg-red-50 text-red-700", dot: "bg-red-500", ring: "ring-red-200" },
  FILLING: { bg: "bg-sky-50 text-sky-700", dot: "bg-sky-500", ring: "ring-sky-200" },
  CROWN: { bg: "bg-violet-50 text-violet-700", dot: "bg-violet-500", ring: "ring-violet-200" },
  ROOT_CANAL: { bg: "bg-amber-50 text-amber-700", dot: "bg-amber-500", ring: "ring-amber-200" },
  IMPLANT: { bg: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500", ring: "ring-emerald-200" },
  EXTRACTION: { bg: "bg-orange-50 text-orange-700", dot: "bg-orange-500", ring: "ring-orange-200" },
  MISSING: { bg: "bg-slate-100 text-slate-400", dot: "bg-slate-500", ring: "ring-slate-300" },
};

const CONDITIONS: ToothCondition[] = ["CARIES", "FILLING", "CROWN", "ROOT_CANAL", "IMPLANT", "EXTRACTION", "MISSING", "HEALTHY"];

export function DentalChart({
  patientId,
  teeth,
}: {
  patientId: string;
  teeth: { toothNo: number; condition: string; notes?: string | null }[];
}) {
  const { t, locale } = useI18n();
  const [selected, setSelected] = useState<number | null>(null);
  const map = new Map(teeth.map((tooth) => [tooth.toothNo, tooth]));
  const selectedTooth = selected ? map.get(selected) : undefined;

  function Tooth({ number }: { number: number }) {
    const record = map.get(number);
    const condition = (record?.condition as ToothCondition) || "HEALTHY";
    const style = conditionStyles[condition];
    const isSelected = selected === number;
    return (
      <button
        type="button"
        onClick={() => setSelected(number)}
        className={cn(
          "tooth-btn relative flex h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border border-border text-[11px] font-bold ring-1",
          style.bg,
          style.ring,
          isSelected && "outline outline-2 outline-offset-1 outline-teal-500",
        )}
        aria-label={`${t("patients.tooth")} ${number}`}
        aria-pressed={isSelected}
      >
        <span className={cn("size-2 rounded-full", style.dot)} />
        {number}
      </button>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{t("patients.chartHint")}</p>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {CONDITIONS.map((condition) => (
            <span key={condition} className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
              <span className={cn("size-2 rounded-full", conditionStyles[condition].dot)} />
              {t(`conditions.${condition}`)}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-muted/30 p-3">
        <p className="mb-2 flex items-center justify-center gap-2 text-[10px] font-semibold text-muted-foreground" dir="ltr">
          <span>{t("patients.upperRight")}</span>
          <span>·</span>
          <span>{t("patients.upperLeft")}</span>
        </p>
        <div className="grid grid-cols-16 gap-1" dir="ltr">
          {UPPER.map((number) => (
            <Tooth key={number} number={number} />
          ))}
        </div>

        <div className="my-3 flex items-center gap-2">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground">FDI</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <div className="grid grid-cols-16 gap-1" dir="ltr">
          {LOWER.map((number) => (
            <Tooth key={number} number={number} />
          ))}
        </div>
        <p className="mt-2 flex items-center justify-center gap-2 text-[10px] font-semibold text-muted-foreground" dir="ltr">
          <span>{t("patients.lowerRight")}</span>
          <span>·</span>
          <span>{t("patients.lowerLeft")}</span>
        </p>
      </div>

      {selected ? (
        <form action={saveToothAction} className="rounded-xl border border-teal-200 bg-teal-50/40 p-3">
          <input type="hidden" name="patientId" value={patientId} />
          <input type="hidden" name="toothNo" value={selected} />
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-white px-2 py-1 text-xs font-bold text-teal-800">
              {t("patients.tooth")} {selected}
              {selectedTooth ? ` — ${t(`conditions.${selectedTooth.condition}`)}` : ` — ${t("patients.healthy")}`}
            </span>
            <div className="flex flex-wrap gap-1">
              {CONDITIONS.map((condition) => (
                <button
                  key={condition}
                  type="submit"
                  name="condition"
                  value={condition}
                  className={cn(
                    "rounded-md border border-border bg-white px-2 py-1 text-[10px] font-semibold hover:border-teal-400",
                    conditionStyles[condition].bg,
                  )}
                >
                  {t(`conditions.${condition}`)}
                </button>
              ))}
            </div>
          </div>
          <input
            name="toothNotes"
            placeholder={locale === "ar" ? "ملاحظة على السن (اختياري)" : "Tooth note (optional)"}
            defaultValue={selectedTooth?.notes || ""}
            className="mt-2 h-8 w-full rounded-md border border-border bg-white px-2 text-xs"
          />
        </form>
      ) : (
        <p className="rounded-lg border border-dashed border-border px-3 py-2 text-center text-[11px] text-muted-foreground">
          {t("patients.chartHint")}
        </p>
      )}
    </div>
  );
}
