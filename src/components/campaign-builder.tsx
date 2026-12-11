"use client";

import { useMemo, useState } from "react";
import { MessageCircle, Plus, Search, Send, Users } from "lucide-react";
import { Modal } from "@/components/modal";
import { useI18n } from "@/components/providers";
import { Badge, Button, Field, Input, Label, Progress, Select, Textarea } from "@/components/ui";
import { createCampaignAction } from "@/app/actions";
import { cn, formatDate, waLink } from "@/lib/utils";
import type { PatientView, TemplateView } from "@/lib/types";

export function CampaignBuilder({
  patients,
  templates,
  defaultOpen,
}: {
  patients: PatientView[];
  templates: TemplateView[];
  defaultOpen?: boolean;
}) {
  const { t, locale } = useI18n();
  const [templateKey, setTemplateKey] = useState(templates[0]?.key || "");
  const [bodyAr, setBodyAr] = useState(templates[0]?.bodyAr || "");
  const [bodyEn, setBodyEn] = useState(templates[0]?.bodyEn || "");
  const [audience, setAudience] = useState("ALL");
  const [months, setMonths] = useState("6");
  const [category, setCategory] = useState("Orthodontics");
  const [channel, setChannel] = useState("WAME");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [previewLang, setPreviewLang] = useState<"ar" | "en">("ar");

  const available = useMemo(() => patients.filter((p) => !p.unsubscribed), [patients]);
  const recipients = useMemo(() => {
    if (audience === "MANUAL") return available.filter((p) => selected.includes(p.id));
    if (audience === "INACTIVE") {
      const cutoff = Date.now() - Math.max(1, Number(months) || 6) * 30 * 86400000;
      return available.filter((p) => !p.lastVisit || new Date(p.lastVisit).getTime() < cutoff);
    }
    if (audience === "CATEGORY") return available.filter((p) => p.treatmentCategory === category);
    return available;
  }, [audience, available, category, months, selected]);

  const manualMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return available
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (digits && p.phone.replace(/\D/g, "").includes(digits)))
      .slice(0, 80);
  }, [available, search]);

  const sample = recipients[0] || available[0];
  const previewBody = (previewLang === "ar" ? bodyAr : bodyEn)
    .replace(/{patient_name}/g, sample?.name || "—")
    .replace(/{clinic_name}/g, locale === "ar" ? "عيادة الدكتورة أمل الأمير لطب الأسنان" : "Dr. Amal Al-Amir Dental Clinic")
    .replace(/{clinic_phone}/g, "+966500000000")
    .replace(/{appointment_date}/g, formatDate(new Date().toISOString(), locale))
    .replace(/{appointment_time}/g, "10:30");

  function applyTemplate(key: string) {
    setTemplateKey(key);
    const template = templates.find((item) => item.key === key);
    if (template) {
      setBodyAr(template.bodyAr);
      setBodyEn(template.bodyEn);
    }
  }

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }

  return (
    <Modal
      label={t("whatsapp.newCampaign")}
      title={t("whatsapp.newCampaign")}
      icon={<Plus className="size-4" />}
      defaultOpen={defaultOpen}
      wide
    >
      <form action={createCampaignAction} className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <Field>
            <Label htmlFor="campaignName">{t("whatsapp.campaignName")}</Label>
            <Input id="campaignName" name="name" required placeholder={locale === "ar" ? "عرض تبييض — ديسمبر" : "Whitening offer — December"} />
          </Field>

          <Field>
            <Label htmlFor="templateKey">{t("whatsapp.template")}</Label>
            <Select id="templateKey" name="templateKey" value={templateKey} onChange={(event) => applyTemplate(event.target.value)}>
              {templates.map((template) => (
                <option key={template.key} value={template.key}>
                  {locale === "ar" ? template.nameAr : template.nameEn} · {template.category}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field>
              <Label htmlFor="bodyAr">{t("whatsapp.messageAr")}</Label>
              <Textarea id="bodyAr" name="bodyAr" rows={5} required dir="rtl" value={bodyAr} onChange={(event) => setBodyAr(event.target.value)} />
            </Field>
            <Field>
              <Label htmlFor="bodyEn">{t("whatsapp.messageEn")}</Label>
              <Textarea id="bodyEn" name="bodyEn" rows={5} required dir="ltr" value={bodyEn} onChange={(event) => setBodyEn(event.target.value)} />
            </Field>
          </div>
          <p className="text-[10px] text-muted-foreground">{t("whatsapp.variablesHint")}</p>

          <div className="rounded-xl border border-border p-3">
            <Label htmlFor="audience">{t("whatsapp.audience")}</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              <Select id="audience" name="audience" value={audience} onChange={(event) => setAudience(event.target.value)}>
                <option value="ALL">{t("whatsapp.allPatients")}</option>
                <option value="INACTIVE">{t("whatsapp.inactive6")}</option>
                <option value="CATEGORY">{t("whatsapp.byCategory")}</option>
                <option value="MANUAL">{t("whatsapp.manual")}</option>
              </Select>
              {audience === "INACTIVE" ? (
                <div>
                  <Input name="filterValue" type="number" min={1} max={60} value={months} onChange={(event) => setMonths(event.target.value)} aria-label={t("whatsapp.inactiveMonths")} />
                  <p className="mt-1 text-[10px] text-muted-foreground">{t("whatsapp.inactiveMonths")}</p>
                </div>
              ) : null}
              {audience === "CATEGORY" ? (
                <Select name="filterValue" value={category} onChange={(event) => setCategory(event.target.value)} aria-label={t("whatsapp.byCategory")}>
                  {["General", "Orthodontics", "Cosmetic", "Restorative", "Surgery"].map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </Select>
              ) : null}
            </div>

            {audience === "MANUAL" ? (
              <div className="mt-3 space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t("whatsapp.searchPatients")}
                    className="h-8 w-full rounded-lg border border-input bg-white ps-8 pe-2 text-xs"
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>{t("whatsapp.selected")}: {selected.length}</span>
                  <button type="button" onClick={() => setSelected([])} className="font-semibold text-teal-700 hover:underline">{t("whatsapp.clear")}</button>
                </div>
                <div className="max-h-44 space-y-0.5 overflow-y-auto rounded-lg border border-border p-1">
                  {manualMatches.map((patient) => (
                    <label key={patient.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-[11px] hover:bg-muted">
                      <input type="checkbox" checked={selected.includes(patient.id)} onChange={() => toggle(patient.id)} className="size-3.5 accent-teal-600" />
                      <span className="min-w-0 flex-1 truncate font-medium text-slate-700">{patient.name}</span>
                      <span className="text-[9px] text-muted-foreground" dir="ltr">{patient.phone}</span>
                    </label>
                  ))}
                  {manualMatches.length === 0 ? <p className="p-2 text-center text-[10px] text-muted-foreground">{t("common.noResults")}</p> : null}
                </div>
              </div>
            ) : null}
          </div>

          <div>
            <Label>{t("whatsapp.mode")}</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { value: "WAME", title: t("whatsapp.clickToChat"), hint: t("whatsapp.wameHint") },
                { value: "CLOUD", title: t("whatsapp.cloudApi"), hint: t("whatsapp.cloudHint") },
              ].map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "cursor-pointer rounded-xl border p-3 transition",
                    channel === option.value ? "border-teal-500 bg-teal-50/60 ring-1 ring-teal-200" : "border-border hover:bg-muted/40",
                  )}
                >
                  <input type="radio" name="channel" value={option.value} checked={channel === option.value} onChange={() => setChannel(option.value)} className="sr-only" />
                  <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                    {option.value === "WAME" ? <MessageCircle className="size-3.5 text-emerald-600" /> : <Send className="size-3.5 text-sky-600" />}
                    {option.title}
                  </span>
                  <span className="mt-1 block text-[9px] leading-relaxed text-muted-foreground">{option.hint}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3 lg:col-span-2">
          <div className="rounded-xl border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <Badge variant="primary"><Users className="size-3" /> {recipients.length} {t("whatsapp.recipientsCount")}</Badge>
              <span className="text-[9px] text-muted-foreground">{t("whatsapp.unsubscribedNote")}</span>
            </div>
            <div className="mt-3 flex rounded-lg border border-border bg-white p-0.5 text-[10px] font-bold">
              {(["ar", "en"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setPreviewLang(lang)}
                  className={cn("flex-1 rounded-md px-2 py-1", previewLang === lang ? "bg-teal-600 text-white" : "text-muted-foreground")}
                >
                  {lang === "ar" ? "العربية" : "English"}
                </button>
              ))}
            </div>
            <div className="mt-2 min-h-32 whitespace-pre-line rounded-lg border border-border bg-white p-3 text-[11px] leading-relaxed text-slate-700" dir={previewLang === "ar" ? "rtl" : "ltr"}>
              {previewBody}
            </div>
            {sample ? (
              <a
                href={waLink(sample.phone, previewBody)}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 hover:underline"
              >
                <MessageCircle className="size-3" /> {t("whatsapp.preview")} → {sample.name}
              </a>
            ) : null}
          </div>

          <div className="rounded-xl border border-border p-3 text-[11px]">
            <p className="font-semibold text-slate-700">{t("whatsapp.audience")}</p>
            <div className="mt-2 space-y-1 text-muted-foreground">
              <div className="flex justify-between"><span>{t("whatsapp.recipientsCount")}</span><span className="font-bold text-slate-800">{recipients.length}</span></div>
              <div className="flex justify-between"><span>{t("whatsapp.channel")}</span><span className="font-bold text-slate-800">{dictChannel(t, channel)}</span></div>
            </div>
            <Progress value={Math.min(100, (recipients.length / Math.max(1, available.length)) * 100)} className="mt-2" />
          </div>

          <input type="hidden" name="recipientIds" value={JSON.stringify(selected)} />
          <Button type="submit" className="w-full" disabled={recipients.length === 0}>
            <Send className="size-4" /> {t("whatsapp.createCampaign")}
          </Button>
          {recipients.length === 0 ? <p className="text-center text-[10px] text-rose-600">{t("whatsapp.noRecipients")}</p> : null}
        </div>
      </form>
    </Modal>
  );
}

function dictChannel(t: (key: string) => string, channel: string) {
  return channel === "CLOUD" ? t("whatsapp.modeCloud") : t("whatsapp.modeWame");
}
