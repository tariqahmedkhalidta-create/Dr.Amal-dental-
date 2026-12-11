import Link from "next/link";
import { CircleDollarSign, Plus, ReceiptText, Search, TrendingUp, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { addServiceAction, payOrthoInstallmentAction, setPlanStatusAction } from "@/app/actions";
import { InvoiceBadge, PlanBadge } from "@/components/badges";
import { NewInvoiceButton } from "@/components/invoice-form";
import { Modal } from "@/components/modal";
import {
  Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, Label, PageHeader, Progress, Select, StatCard, Table, Td, Th, Tr,
} from "@/components/ui";
import { cn, formatDate, money, num } from "@/lib/utils";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; new?: string; ok?: string; error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  const tab = ["invoices", "plans", "ortho", "services"].includes(params.tab || "") ? params.tab! : "invoices";
  const q = params.q || "";

  if (!["ADMIN", "RECEPTIONIST", "ACCOUNTANT"].includes(user.role)) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">{dict.common.notAuthorized}</Card>;
  }

  const [invoices, plans, orthoCases, services, patients, settings] = await Promise.all([
    repo.getInvoices(tab === "invoices" ? q : ""),
    repo.getPlans(),
    repo.getOrthoCases(),
    repo.getServices(),
    repo.listPatients({ perPage: 2000 }),
    repo.getSettings(),
  ]);

  const outstanding = invoices.reduce((sum, invoice) => sum + Math.max(0, invoice.total - invoice.paid), 0);
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const collected = invoices.filter((invoice) => new Date(invoice.date) >= monthStart).reduce((sum, invoice) => sum + invoice.paid, 0);

  const tabs = [
    { key: "invoices", label: dict.billing.invoices, count: invoices.length },
    { key: "plans", label: dict.billing.plans, count: plans.filter((p) => p.status === "ACTIVE").length },
    { key: "ortho", label: dict.billing.orthoPackages, count: orthoCases.filter((c) => c.status === "ACTIVE").length },
    { key: "services", label: dict.billing.services, count: services.length },
  ];

  return (
    <div>
      <PageHeader
        title={dict.billing.title}
        subtitle={dict.billing.subtitle}
        actions={
          <NewInvoiceButton
            patients={patients.items.map((p) => ({ id: p.id, name: p.name, phone: p.phone }))}
            services={services.map((s) => ({ id: s.id, nameAr: s.nameAr, nameEn: s.nameEn, price: s.price }))}
            vatRate={settings.vatRate}
            defaultOpen={params.new === "1"}
          />
        }
      />

      {params.ok === "paid" ? <Alert tone="success" className="mb-4">{dict.billing.paymentRecorded}</Alert> : null}
      {params.error === "payment" ? <Alert tone="danger" className="mb-4">{dict.billing.paymentError}</Alert> : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={dict.dashboard.pendingBalance} value={money(outstanding, locale)} icon={<CircleDollarSign className="size-5" />} tone="amber" hint={`${invoices.filter((i) => i.status !== "PAID").length} ${dict.notifications.unpaid}`} />
        <StatCard label={dict.dashboard.revenueMonth} value={money(collected, locale)} icon={<TrendingUp className="size-5" />} tone="teal" hint={dict.dashboard.collected} />
        <StatCard label={dict.billing.invoices} value={num(invoices.length, locale)} icon={<ReceiptText className="size-5" />} tone="blue" />
        <StatCard label={dict.dashboard.activePlans} value={num(plans.filter((p) => p.status === "ACTIVE").length, locale)} icon={<Wallet className="size-5" />} tone="violet" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg border border-border bg-white p-0.5">
          {tabs.map((item) => (
            <Link
              key={item.key}
              href={`/billing?tab=${item.key}`}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold",
                tab === item.key ? "bg-teal-600 text-white" : "text-muted-foreground hover:text-slate-800",
              )}
            >
              {item.label}
              <span className={cn("rounded-full px-1.5 text-[9px]", tab === item.key ? "bg-white/20" : "bg-muted")}>{item.count}</span>
            </Link>
          ))}
        </div>
        {tab === "invoices" ? (
          <form action="/billing" className="relative w-full sm:max-w-xs">
            <input type="hidden" name="tab" value="invoices" />
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q}
              placeholder={dict.billing.searchInvoices}
              className="h-9 w-full rounded-lg border border-input bg-white ps-9 pe-3 text-xs outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            />
          </form>
        ) : null}
      </div>

      {tab === "invoices" ? (
        <Card>
          {invoices.length === 0 ? (
            <div className="p-6"><EmptyState title={dict.billing.noInvoices} icon={<ReceiptText className="size-7" />} /></div>
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>{dict.billing.invoiceNo}</Th>
                  <Th>{dict.common.patient}</Th>
                  <Th className="hidden sm:table-cell">{dict.common.date}</Th>
                  <Th>{dict.common.total}</Th>
                  <Th className="hidden md:table-cell">{dict.common.paid}</Th>
                  <Th className="hidden lg:table-cell">{dict.common.balance}</Th>
                  <Th>{dict.common.status}</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <Tr key={invoice.id}>
                    <Td><Link href={`/billing/${invoice.id}`} dir="ltr" className="text-xs font-bold text-teal-700 hover:underline">{invoice.number}</Link></Td>
                    <Td>
                      <Link href={`/patients/${invoice.patientId}`} className="text-xs font-semibold text-slate-700 hover:text-teal-700">{invoice.patientName}</Link>
                    </Td>
                    <Td className="hidden text-xs text-muted-foreground sm:table-cell">{formatDate(invoice.date, locale)}</Td>
                    <Td className="text-xs font-bold text-slate-800">{money(invoice.total, locale)}</Td>
                    <Td className="hidden text-xs text-emerald-700 md:table-cell">{money(invoice.paid, locale)}</Td>
                    <Td className="hidden text-xs font-semibold text-rose-600 lg:table-cell">{money(invoice.total - invoice.paid, locale)}</Td>
                    <Td><InvoiceBadge status={invoice.status} label={dict.billing.status[invoice.status]} /></Td>
                    <Td><Link href={`/billing/${invoice.id}`} className="text-[10px] font-semibold text-slate-500 hover:text-teal-700">{dict.common.view}</Link></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      ) : null}

      {tab === "plans" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {plans.length === 0 ? <Card className="lg:col-span-2"><CardContent className="p-6"><EmptyState title={dict.billing.noPlans} /></CardContent></Card> : null}
          {plans.map((plan) => {
            const paid = plan.phases.filter((phase) => phase.status === "PAID").reduce((sum, phase) => sum + phase.amount, 0);
            const progress = plan.total ? Math.round((paid / plan.total) * 100) : 0;
            return (
              <Card key={plan.id}>
                <CardHeader className="flex-row items-start justify-between gap-2">
                  <div>
                    <CardTitle>{locale === "ar" ? plan.titleAr : plan.titleEn}</CardTitle>
                    <p className="text-[11px] text-muted-foreground">
                      <Link href={`/patients/${plan.patientId}`} className="hover:text-teal-700">{plan.patientName}</Link> · {formatDate(plan.createdAt, locale)}
                    </p>
                  </div>
                  <PlanBadge status={plan.status} label={dict.billing.planStatus[plan.status]} />
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-end justify-between">
                    <span className="text-lg font-extrabold text-slate-900">{money(plan.total - plan.discount, locale)}</span>
                    <span className="text-[10px] text-muted-foreground">{paid} / {plan.total}</span>
                  </div>
                  <Progress value={progress} />
                  <div className="grid gap-1.5">
                    {plan.phases.map((phase) => (
                      <div key={phase.nameEn} className="flex items-center justify-between rounded-lg bg-muted/40 px-2 py-1.5 text-[11px]">
                        <span className="text-slate-700">{locale === "ar" ? phase.nameAr : phase.nameEn}</span>
                        <span className="flex items-center gap-2">
                          <span className="font-bold">{money(phase.amount, locale)}</span>
                          <Badge variant={phase.status === "PAID" ? "success" : phase.status === "ACTIVE" ? "info" : "outline"}>{dict.billing.phaseStatus[phase.status]}</Badge>
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    {plan.status !== "ACTIVE" ? (
                      <form action={setPlanStatusAction}>
                        <input type="hidden" name="id" value={plan.id} />
                        <input type="hidden" name="status" value="ACTIVE" />
                        <Button type="submit" variant="outline" size="sm">{dict.billing.activate}</Button>
                      </form>
                    ) : (
                      <form action={setPlanStatusAction}>
                        <input type="hidden" name="id" value={plan.id} />
                        <input type="hidden" name="status" value="COMPLETED" />
                        <Button type="submit" variant="outline" size="sm">{dict.billing.markComplete}</Button>
                      </form>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}

      {tab === "ortho" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {orthoCases.length === 0 ? (
            <Card className="lg:col-span-2"><CardContent className="p-6"><EmptyState title={dict.billing.noOrthoCases} /><p className="mt-2 text-center text-[11px] text-muted-foreground">{dict.billing.openOrthoCase}</p></CardContent></Card>
          ) : null}
          {orthoCases.map((orthoCase) => {
            const paid = Math.min(orthoCase.totalFee, orthoCase.downPayment + orthoCase.installmentsPaid * orthoCase.installmentAmount);
            const remaining = Math.max(0, orthoCase.totalFee - paid);
            const progress = orthoCase.totalFee ? Math.round((paid / orthoCase.totalFee) * 100) : 0;
            const canPay = orthoCase.installmentCount > orthoCase.installmentsPaid && orthoCase.installmentAmount > 0;
            return (
              <Card key={orthoCase.id}>
                <CardHeader className="flex-row items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle>{orthoCase.patientName}</CardTitle>
                    <p className="text-[11px] text-muted-foreground">
                      <Link href={`/patients/${orthoCase.patientId}?tab=ortho`} className="hover:text-teal-700">{dict.ortho.caseFile}</Link> · {dict.ortho.appliances[orthoCase.appliance]}
                    </p>
                  </div>
                  <Badge variant={orthoCase.status === "ACTIVE" ? "primary" : orthoCase.status === "RETENTION" ? "warning" : orthoCase.status === "COMPLETED" ? "success" : "info"}>
                    {dict.ortho.status[orthoCase.status]}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-end justify-between">
                    <span className="text-lg font-extrabold text-slate-900">{money(orthoCase.totalFee, locale)}</span>
                    <span className="text-[10px] text-muted-foreground">{dict.ortho.remaining}: <span className="font-bold text-rose-600">{money(remaining, locale)}</span></span>
                  </div>
                  <Progress value={progress} />
                  <div className="grid gap-1.5 text-[11px] sm:grid-cols-2">
                    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-2 py-1.5">
                      <span className="text-muted-foreground">{dict.ortho.downPayment}</span>
                      <span className="font-bold">{money(orthoCase.downPayment, locale)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-2 py-1.5">
                      <span className="text-muted-foreground">{dict.ortho.installmentAmount}</span>
                      <span className="font-bold">{money(orthoCase.installmentAmount, locale)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-2 py-1.5">
                      <span className="text-muted-foreground">{dict.ortho.installmentsPaid}</span>
                      <span className="font-bold" dir="ltr">{orthoCase.installmentsPaid} / {orthoCase.installmentCount}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-2 py-1.5">
                      <span className="text-muted-foreground">{dict.ortho.nextAdjustment}</span>
                      <span className="font-bold">{orthoCase.nextAdjustment ? formatDate(orthoCase.nextAdjustment, locale) : "—"}</span>
                    </div>
                  </div>
                  {orthoCase.alignerTray && orthoCase.alignerTotal ? (
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>{dict.ortho.trayProgress}</span>
                        <span dir="ltr">{orthoCase.alignerTray} / {orthoCase.alignerTotal}</span>
                      </div>
                      <Progress value={Math.min(100, Math.round((orthoCase.alignerTray / orthoCase.alignerTotal) * 100))} />
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    {canPay ? (
                      <form action={payOrthoInstallmentAction}>
                        <input type="hidden" name="caseId" value={orthoCase.id} />
                        <input type="hidden" name="patientId" value={orthoCase.patientId} />
                        <Button type="submit" size="sm">{dict.billing.recordPayment}</Button>
                      </form>
                    ) : null}
                    <Link href={`/patients/${orthoCase.patientId}?tab=ortho`} className={cn("inline-flex h-8 items-center rounded-lg border border-border px-3 text-[11px] font-semibold text-slate-600 hover:bg-muted")}>
                      {dict.ortho.caseFile}
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}

      {tab === "services" ? (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>{dict.billing.serviceCatalog}</CardTitle>
            {user.role === "ADMIN" ? (
              <Modal label={dict.billing.addService} title={dict.billing.addService} icon={<Plus className="size-4" />} variant="outline" size="sm">
                <form action={addServiceAction} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field><Label htmlFor="nameAr">{dict.settings.clinicNameAr}</Label><Input id="nameAr" name="nameAr" required placeholder="تنظيف الأسنان" /></Field>
                    <Field><Label htmlFor="nameEn">English name</Label><Input id="nameEn" name="nameEn" required placeholder="Dental Cleaning" /></Field>
                    <Field>
                      <Label htmlFor="category">{dict.common.category}</Label>
                      <Select id="category" name="category" defaultValue="General">
                        {["General", "Preventive", "Cosmetic", "Orthodontics", "Surgery", "Endodontics", "Restorative", "Prosthodontics", "Pediatric", "Periodontics", "Diagnostics"].map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </Select>
                    </Field>
                    <Field><Label htmlFor="price">{dict.common.price} ({dict.common.currency})</Label><Input id="price" name="price" type="number" min={1} required /></Field>
                  </div>
                  <Button type="submit" className="w-full">{dict.billing.addService}</Button>
                </form>
              </Modal>
            ) : null}
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <thead><tr><Th>{dict.common.name}</Th><Th>{dict.common.category}</Th><Th>{dict.common.price}</Th><Th>{dict.common.status}</Th></tr></thead>
              <tbody>
                {services.map((service) => (
                  <Tr key={service.id}>
                    <Td>
                      <p className="text-xs font-semibold text-slate-800">{locale === "ar" ? service.nameAr : service.nameEn}</p>
                      <p className="text-[10px] text-muted-foreground">{locale === "ar" ? service.nameEn : service.nameAr} · {service.code}</p>
                    </Td>
                    <Td><Badge variant="outline">{service.category}</Badge></Td>
                    <Td className="text-xs font-bold">{money(service.price, locale)}</Td>
                    <Td><Badge variant="success">{dict.common.active}</Badge></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
