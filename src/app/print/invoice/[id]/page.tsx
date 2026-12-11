import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale, isLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { Logo } from "@/components/brand";
import { PrintButton } from "@/components/print-button";
import { formatDate, money } from "@/lib/utils";

export default async function PrintInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const cookieLocale = await getLocale();
  const locale = isLocale(query.lang) ? query.lang : cookieLocale;
  const dict = dictionaries[locale];
  const [invoice, settings] = await Promise.all([repo.getInvoice(id), repo.getSettings()]);
  if (!invoice) notFound();
  const balance = Math.max(0, invoice.total - invoice.paid);

  return (
    <div className="min-h-screen bg-slate-100 py-8">
      <div className="no-print mx-auto mb-4 flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4">
        <Link href={`/billing/${invoice.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-slate-600">
          <ArrowLeft className="size-3.5 rtl:rotate-180" /> {dict.common.back}
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={`/print/invoice/${invoice.id}?lang=ar`}
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold ${locale === "ar" ? "border-teal-600 bg-teal-600 text-white" : "border-border bg-white text-slate-600"}`}
          >
            العربية
          </Link>
          <Link
            href={`/print/invoice/${invoice.id}?lang=en`}
            className={`rounded-lg border px-3 py-1.5 text-[11px] font-bold ${locale === "en" ? "border-teal-600 bg-teal-600 text-white" : "border-border bg-white text-slate-600"}`}
          >
            English
          </Link>
          <PrintButton label={dict.billing.printInvoice} />
        </div>
      </div>

      <div className="print-sheet mx-auto max-w-3xl bg-white p-10 shadow-lg" dir={locale === "ar" ? "rtl" : "ltr"}>
        <div className="flex items-start justify-between gap-4 border-b-2 border-teal-600 pb-5">
          <div className="flex items-start gap-3">
            <Logo size="lg" />
            <div>
              <h1 className="text-lg font-extrabold text-slate-900">{locale === "ar" ? settings.clinicNameAr : settings.clinicNameEn}</h1>
              <p className="text-[11px] text-muted-foreground">{locale === "ar" ? settings.addressAr : settings.addressEn}</p>
              <p className="text-[11px] text-muted-foreground" dir="ltr">{settings.phone}</p>
              <p className="text-[11px] text-muted-foreground">{dict.billing.vatNumber}: <span dir="ltr">{settings.vatNumber}</span></p>
            </div>
          </div>
          <div className="text-end">
            <p className="rounded-lg bg-teal-600 px-4 py-1.5 text-sm font-extrabold uppercase tracking-wide text-white">{dict.billing.invoice}</p>
            <p className="mt-2 text-xs font-bold text-slate-700" dir="ltr">{invoice.number}</p>
            <p className="text-[11px] text-muted-foreground">{formatDate(invoice.date, locale)}</p>
            <p className="mt-1 text-[11px] font-semibold text-slate-600">{dict.billing.status[invoice.status]}</p>
          </div>
        </div>

        <div className="grid gap-6 py-5 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{dict.billing.billTo}</p>
            <p className="text-sm font-bold text-slate-900">{invoice.patientName}</p>
            <p className="text-[11px] text-muted-foreground" dir="ltr">{invoice.patientId.replace("p-", "#")}</p>
          </div>
          <div className="sm:text-end">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">{dict.common.date}</p>
            <p className="text-sm font-bold text-slate-900">{formatDate(invoice.date, locale)}</p>
            <p className="text-[11px] text-muted-foreground">{settings.currency}</p>
          </div>
        </div>

        <table className="w-full text-xs">
          <thead>
            <tr className="bg-teal-50 text-teal-900">
              <th className="px-3 py-2 text-start font-bold">{dict.billing.item}</th>
              <th className="px-3 py-2 text-center font-bold">{dict.common.qty}</th>
              <th className="px-3 py-2 text-end font-bold">{dict.common.price}</th>
              <th className="px-3 py-2 text-end font-bold">{dict.common.total}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, index) => (
              <tr key={index} className="border-b border-border">
                <td className="px-3 py-2 text-slate-700">{locale === "ar" ? item.descAr : item.descEn}</td>
                <td className="px-3 py-2 text-center">{item.qty}</td>
                <td className="px-3 py-2 text-end">{money(item.price, locale)}</td>
                <td className="px-3 py-2 text-end font-semibold">{money(item.price * item.qty, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ms-auto mt-5 w-64 space-y-1.5 text-xs">
          <div className="flex justify-between"><span className="text-muted-foreground">{dict.common.subtotal}</span><span>{money(invoice.subtotal, locale)}</span></div>
          {invoice.discount > 0 ? <div className="flex justify-between"><span className="text-muted-foreground">{dict.common.discount}</span><span>-{money(invoice.discount, locale)}</span></div> : null}
          {invoice.insuranceCovered > 0 ? <div className="flex justify-between"><span className="text-muted-foreground">{dict.billing.insuranceCovered}</span><span>-{money(invoice.insuranceCovered, locale)}</span></div> : null}
          <div className="flex justify-between"><span className="text-muted-foreground">{dict.common.vat} ({settings.vatRate}%)</span><span>{money(invoice.vat, locale)}</span></div>
          <div className="flex justify-between border-t-2 border-teal-600 pt-1.5 text-base font-extrabold"><span>{dict.common.total}</span><span>{money(invoice.total, locale)}</span></div>
          <div className="flex justify-between text-emerald-700"><span>{dict.common.paid}</span><span>{money(invoice.paid, locale)}</span></div>
          <div className="flex justify-between font-bold text-rose-600"><span>{dict.billing.balanceDue}</span><span>{money(balance, locale)}</span></div>
        </div>

        {invoice.notes ? <p className="mt-5 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">{invoice.notes}</p> : null}

        <div className="mt-8 flex items-end justify-between border-t border-border pt-4">
          <p className="text-[10px] text-muted-foreground">{dict.billing.thanks}</p>
          <div className="text-center">
            <p className="text-[10px] text-muted-foreground">{locale === "ar" ? settings.clinicNameAr : settings.clinicNameEn}</p>
            <div className="mt-6 w-36 border-t border-slate-300 pt-1 text-[9px] text-muted-foreground">{dict.common.name}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
