import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, Printer, ReceiptText } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { addPaymentAction } from "@/app/actions";
import { InvoiceBadge } from "@/components/badges";
import { Modal } from "@/components/modal";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, Label, Select, Table, Td, Th, Tr } from "@/components/ui";
import { formatDate, money } from "@/lib/utils";

export default async function InvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  if (!["ADMIN", "RECEPTIONIST", "ACCOUNTANT"].includes(user.role)) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">{dict.common.notAuthorized}</Card>;
  }
  const [invoice, settings] = await Promise.all([repo.getInvoice(id), repo.getSettings()]);
  if (!invoice) notFound();
  const balance = Math.max(0, invoice.total - invoice.paid);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/billing" className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-slate-800">
            <ArrowLeft className="size-3.5 rtl:rotate-180" /> {dict.billing.invoices}
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold text-slate-900" dir="ltr">{invoice.number}</h1>
            <InvoiceBadge status={invoice.status} label={dict.billing.status[invoice.status]} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{formatDate(invoice.date, locale, true)} · {invoice.patientName}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/print/invoice/${invoice.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-muted">
            <Printer className="size-4" /> {dict.billing.printInvoice}
          </Link>
          {balance > 0 ? (
            <Modal label={dict.billing.recordPayment} title={dict.billing.recordPayment} icon={<CreditCard className="size-4" />}>
              <form action={addPaymentAction} className="space-y-3">
                <input type="hidden" name="invoiceId" value={invoice.id} />
                <div className="rounded-lg bg-muted/50 p-3 text-xs">
                  <span className="text-muted-foreground">{dict.billing.balanceDue}: </span>
                  <strong className="text-rose-600">{money(balance, locale)}</strong>
                </div>
                <Field>
                  <Label htmlFor="amount">{dict.common.amount}</Label>
                  <Input id="amount" name="amount" type="number" min={1} max={balance} defaultValue={balance} required />
                </Field>
                <Field>
                  <Label htmlFor="method">{dict.billing.paymentMethod}</Label>
                  <Select id="method" name="method" defaultValue="CASH">
                    <option value="CASH">{dict.billing.cash}</option>
                    <option value="CARD">{dict.billing.card}</option>
                    <option value="TRANSFER">{dict.billing.transfer}</option>
                    <option value="INSURANCE">{dict.billing.insurance}</option>
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor="reference">{dict.common.details} ({dict.common.optional})</Label>
                  <Input id="reference" name="reference" dir="ltr" placeholder="TXN-..." />
                </Field>
                <Button type="submit" className="w-full">{dict.billing.recordPayment}</Button>
              </form>
            </Modal>
          ) : null}
        </div>
      </div>

      {query.ok === "paid" ? <Alert tone="success" className="mb-4">{dict.billing.paymentRecorded}</Alert> : null}
      {query.error === "payment" ? <Alert tone="danger" className="mb-4">{dict.billing.paymentError}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="text-sm font-extrabold text-teal-800">{locale === "ar" ? settings.clinicNameAr : settings.clinicNameEn}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{locale === "ar" ? settings.addressAr : settings.addressEn}</p>
                <p className="text-[11px] text-muted-foreground" dir="ltr">{settings.phone}</p>
              </div>
              <div className="text-end">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{dict.billing.invoice}</p>
                <p className="text-sm font-extrabold" dir="ltr">{invoice.number}</p>
                <p className="text-[10px] text-muted-foreground">{formatDate(invoice.date, locale)}</p>
              </div>
            </div>

            <div className="grid gap-3 py-4 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold uppercase text-muted-foreground">{dict.billing.billTo}</p>
                <Link href={`/patients/${invoice.patientId}`} className="text-xs font-bold text-slate-800 hover:text-teal-700">{invoice.patientName}</Link>
                <p className="text-[10px] text-muted-foreground" dir="ltr">#{invoice.patientId.replace("p-", "")}</p>
              </div>
              <div className="sm:text-end">
                <p className="text-[10px] font-bold uppercase text-muted-foreground">{dict.billing.vatNumber}</p>
                <p className="text-xs font-semibold text-slate-700" dir="ltr">{settings.vatNumber}</p>
              </div>
            </div>

            <Table>
              <thead><tr><Th>{dict.billing.item}</Th><Th>{dict.common.qty}</Th><Th>{dict.common.price}</Th><Th className="text-end">{dict.common.total}</Th></tr></thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <Tr key={index}>
                    <Td className="text-xs font-medium text-slate-700">{locale === "ar" ? item.descAr : item.descEn}</Td>
                    <Td className="text-xs">{item.qty}</Td>
                    <Td className="text-xs">{money(item.price, locale)}</Td>
                    <Td className="text-end text-xs font-semibold">{money(item.price * item.qty, locale)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>

            <div className="ms-auto mt-4 max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">{dict.common.subtotal}</span><span>{money(invoice.subtotal, locale)}</span></div>
              {invoice.discount > 0 ? <div className="flex justify-between text-emerald-700"><span>{dict.common.discount}</span><span>-{money(invoice.discount, locale)}</span></div> : null}
              {invoice.insuranceCovered > 0 ? <div className="flex justify-between text-sky-700"><span>{dict.billing.insuranceCovered}</span><span>-{money(invoice.insuranceCovered, locale)}</span></div> : null}
              <div className="flex justify-between"><span className="text-muted-foreground">{dict.common.vat} ({settings.vatRate}%)</span><span>{money(invoice.vat, locale)}</span></div>
              <div className="flex justify-between border-t border-border pt-1.5 text-sm font-extrabold"><span>{dict.common.total}</span><span>{money(invoice.total, locale)}</span></div>
              <div className="flex justify-between text-emerald-700"><span>{dict.common.paid}</span><span>{money(invoice.paid, locale)}</span></div>
              <div className="flex justify-between font-bold text-rose-600"><span>{dict.billing.balanceDue}</span><span>{money(balance, locale)}</span></div>
            </div>

            {invoice.notes ? <p className="mt-4 rounded-lg bg-muted/50 p-3 text-[11px] text-slate-600">{invoice.notes}</p> : null}
            <p className="mt-4 text-center text-[10px] text-muted-foreground">{dict.billing.thanks}</p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>{dict.common.status}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{dict.billing.amountPaid}</span><span className="font-bold text-emerald-700">{money(invoice.paid, locale)}</span></div>
              <div className="flex items-center justify-between text-xs"><span className="text-muted-foreground">{dict.billing.remaining}</span><span className="font-bold text-rose-600">{money(balance, locale)}</span></div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{dict.billing.paymentMethod}</span>
                <Badge variant="outline">{invoice.payments[0]?.method ?? "—"}</Badge>
              </div>
              {invoice.payments.length > 0 ? (
                <div className="space-y-1.5 pt-1">
                  {invoice.payments.map((payment) => (
                    <div key={payment.id} className="rounded-lg bg-muted/40 px-2 py-1.5 text-[10px]">
                      <div className="flex justify-between"><span className="font-semibold">{money(payment.amount, locale)}</span><span className="text-muted-foreground">{payment.method}</span></div>
                      <p className="text-muted-foreground">{formatDate(payment.date, locale, true)} {payment.reference ? `· ${payment.reference}` : ""}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
          <Card className="bg-teal-900 text-white">
            <CardContent className="p-5">
              <ReceiptText className="size-5 text-teal-200" />
              <p className="mt-2 text-xs font-bold">{dict.billing.printInvoice}</p>
              <p className="mt-1 text-[10px] text-teal-100/80">{locale === "ar" ? "فاتورة A4 جاهزة للطباعة بالعربية أو الإنجليزية مع الرقم الضريبي." : "VAT-ready A4 invoice in Arabic or English."}</p>
              <Link href={`/print/invoice/${invoice.id}`} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-semibold hover:bg-white/20">
                <Printer className="size-3.5" /> {dict.billing.printInvoice}
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
