"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/modal";
import { useI18n } from "@/components/providers";
import { Button, Card, Field, Input, Label, Select, Textarea } from "@/components/ui";
import { createInvoiceAction } from "@/app/actions";
import { ltrIsolate, money } from "@/lib/utils";

type Service = { id: string; nameAr: string; nameEn: string; price: number };
type Item = { serviceId: string; descAr: string; descEn: string; qty: number; price: number };

export function NewInvoiceButton({
  patients,
  services,
  vatRate,
  defaultOpen,
}: {
  patients: { id: string; name: string; phone: string }[];
  services: Service[];
  vatRate: number;
  defaultOpen?: boolean;
}) {
  const { t, locale } = useI18n();
  const [items, setItems] = useState<Item[]>(() =>
    services[0] ? [{ serviceId: services[0].id, descAr: services[0].nameAr, descEn: services[0].nameEn, qty: 1, price: services[0].price }] : [],
  );
  const [discount, setDiscount] = useState(0);
  const [insurance, setInsurance] = useState(0);

  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.price * item.qty, 0), [items]);
  const vat = Math.max(0, Math.round((subtotal - discount - insurance) * (vatRate / 100)));
  const total = Math.max(0, subtotal - discount - insurance + vat);

  function updateItem(index: number, patch: Partial<Item>) {
    setItems((current) => current.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function pickService(index: number, serviceId: string) {
    const service = services.find((s) => s.id === serviceId);
    if (!service) return;
    updateItem(index, { serviceId, descAr: service.nameAr, descEn: service.nameEn, price: service.price });
  }

  return (
    <Modal label={t("billing.newInvoice")} title={t("billing.newInvoice")} icon={<Plus className="size-4" />} defaultOpen={defaultOpen}>
      <form action={createInvoiceAction} className="space-y-4">
        <Field>
          <Label htmlFor="patientId">{t("billing.selectPatient")}</Label>
          <Select id="patientId" name="patientId" required defaultValue="">
            <option value="" disabled>{t("billing.selectPatient")}</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.name} · {ltrIsolate(p.phone)}</option>
            ))}
          </Select>
        </Field>

        <div className="space-y-2">
          <Label>{t("billing.item")}</Label>
          {items.map((item, index) => (
            <Card key={index} className="grid gap-2 p-2 sm:grid-cols-[1fr_64px_88px_32px]">
              <Select value={item.serviceId} onChange={(event) => pickService(index, event.target.value)} className="h-8 text-xs">
                {services.map((service) => (
                  <option key={service.id} value={service.id}>{locale === "ar" ? service.nameAr : service.nameEn}</option>
                ))}
              </Select>
              <Input
                type="number"
                min={1}
                value={item.qty}
                onChange={(event) => updateItem(index, { qty: Math.max(1, Number(event.target.value) || 1) })}
                className="h-8 text-xs"
                aria-label={t("common.qty")}
              />
              <Input
                type="number"
                min={0}
                value={item.price}
                onChange={(event) => updateItem(index, { price: Math.max(0, Number(event.target.value) || 0) })}
                className="h-8 text-xs"
                aria-label={t("common.price")}
              />
              <button
                type="button"
                onClick={() => setItems((current) => current.filter((_, i) => i !== index))}
                className="grid size-8 place-items-center rounded-lg text-rose-500 hover:bg-rose-50"
                aria-label={t("common.delete")}
              >
                <Trash2 className="size-3.5" />
              </button>
            </Card>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const service = services[0];
              if (service) setItems((current) => [...current, { serviceId: service.id, descAr: service.nameAr, descEn: service.nameEn, qty: 1, price: service.price }]);
            }}
          >
            <Plus className="size-3.5" /> {t("billing.addItem")}
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <Label htmlFor="discount">{t("common.discount")}</Label>
            <Input id="discount" name="discount" type="number" min={0} value={discount} onChange={(event) => setDiscount(Math.max(0, Number(event.target.value) || 0))} className="h-9" />
          </Field>
          <Field>
            <Label htmlFor="insuranceCovered">{t("billing.insuranceCovered")}</Label>
            <Input id="insuranceCovered" name="insuranceCovered" type="number" min={0} value={insurance} onChange={(event) => setInsurance(Math.max(0, Number(event.target.value) || 0))} className="h-9" />
          </Field>
        </div>

        <Field>
          <Label htmlFor="invNotes">{t("common.notes")}</Label>
          <Textarea id="invNotes" name="notes" rows={2} placeholder={t("common.optional")} />
        </Field>

        <input type="hidden" name="itemsJson" value={JSON.stringify(items.map(({ descAr, descEn, qty, price }) => ({ descAr, descEn, qty, price })))} />

        <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs">
          <div className="flex justify-between py-0.5"><span className="text-muted-foreground">{t("common.subtotal")}</span><span className="font-semibold">{money(subtotal, locale)}</span></div>
          <div className="flex justify-between py-0.5"><span className="text-muted-foreground">{t("common.vat")} ({vatRate}%)</span><span className="font-semibold">{money(vat, locale)}</span></div>
          <div className="mt-1 flex justify-between border-t border-border pt-1.5 text-sm font-extrabold"><span>{t("common.total")}</span><span>{money(total, locale)}</span></div>
        </div>

        <Button type="submit" className="w-full" disabled={items.length === 0}>{t("billing.createInvoice")}</Button>
      </form>
    </Modal>
  );
}
