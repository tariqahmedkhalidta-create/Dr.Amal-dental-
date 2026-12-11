"use client";

import { Plus } from "lucide-react";
import { Modal } from "@/components/modal";
import { useI18n } from "@/components/providers";
import { Button, Field, Input, Label, Select, Textarea } from "@/components/ui";
import { createAppointmentAction } from "@/app/actions";
import { ltrIsolate } from "@/lib/utils";

export function NewAppointmentDialog({
  patients,
  services,
  dentists,
  defaultDate,
  defaultOpen = false,
}: {
  patients: { id: string; name: string; phone: string; fileNo?: string }[];
  services: { id: string; nameAr: string; nameEn: string; price: number }[];
  dentists: { id: string; name: string }[];
  defaultDate: string;
  defaultOpen?: boolean;
}) {
  const { t, locale } = useI18n();
  return (
    <Modal label={t("appointments.newAppointment")} title={t("appointments.newAppointment")} icon={<Plus className="size-4" />} defaultOpen={defaultOpen}>
      <form action={createAppointmentAction} className="space-y-4">
        <Field>
          <Label htmlFor="patientId">{t("appointments.selectPatient")}</Label>
          <Select id="patientId" name="patientId" required defaultValue="">
            <option value="" disabled>
              {t("appointments.selectPatient")}
            </option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {ltrIsolate(p.phone)} · #{p.fileNo ?? p.id.replace("p-", "")}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <Label htmlFor="serviceId">{t("appointments.selectService")}</Label>
            <Select id="serviceId" name="serviceId" defaultValue={services[0]?.id}>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {locale === "ar" ? s.nameAr : s.nameEn} — {s.price} {t("common.currency")}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            <Label htmlFor="dentistId">{t("appointments.dentist")}</Label>
            <Select id="dentistId" name="dentistId" defaultValue={dentists[0]?.id}>
              {dentists.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            <Label htmlFor="date">{t("common.date")}</Label>
            <Input id="date" name="date" type="date" required defaultValue={defaultDate} />
          </Field>
          <Field>
            <Label htmlFor="time">{t("appointments.start")}</Label>
            <Input id="time" name="time" type="time" required defaultValue="10:00" step={900} />
          </Field>
          <Field>
            <Label htmlFor="duration">{t("appointments.duration")}</Label>
            <Select id="duration" name="duration" defaultValue="45">
              {[15, 30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m} {t("common.minutes")}
                </option>
              ))}
            </Select>
          </Field>
          <Field>
            <Label htmlFor="chair">{t("appointments.chair")}</Label>
            <Select id="chair" name="chair" defaultValue="1">
              {[1, 2, 3, 4].map((c) => (
                <option key={c} value={c}>
                  {t("common.chair")} {c}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field>
          <Label htmlFor="notes">{t("common.notes")}</Label>
          <Textarea id="notes" name="notes" rows={2} placeholder={t("common.optional")} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit">{t("appointments.create")}</Button>
        </div>
      </form>
    </Modal>
  );
}
