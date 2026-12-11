import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle, ArrowLeft, CalendarPlus, FileText, HeartPulse, ImageIcon, MessageCircle, Phone, Plus, ReceiptText, Upload, User,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { addNoteAction, updatePatientFlagsAction, uploadAttachmentAction } from "@/app/actions";
import { DentalChart } from "@/components/dental-chart";
import { OrthoPanel } from "@/components/ortho-panel";
import { InvoiceBadge, MessageBadge, PlanBadge } from "@/components/badges";
import {
  Alert, Avatar, Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, Label, Progress, Select, Table, Td, Textarea, Th, Tr,
} from "@/components/ui";
import { cn, formatDate, formatTime, money, num } from "@/lib/utils";

export default async function PatientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; ok?: string; error?: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  const patient = await repo.getPatient(id);
  if (!patient) notFound();

  const tabs = [
    { key: "personal", label: dict.patients.personalInfo, count: null },
    { key: "medical", label: dict.patients.medicalHistory, count: patient.allergies.length + patient.medicalFlags.length || null },
    { key: "chart", label: dict.patients.dentalChart, count: patient.teeth.length || null },
    { key: "ortho", label: dict.ortho.title, count: patient.ortho?.visits.length || null },
    { key: "plans", label: dict.patients.treatmentPlans, count: patient.plans.length || null },
    { key: "notes", label: dict.patients.clinicalNotes, count: patient.clinicalNotes.length || null },
    { key: "attachments", label: dict.patients.attachments, count: patient.attachments.length || null },
    { key: "invoices", label: dict.patients.invoices, count: patient.invoices.length || null },
    { key: "whatsapp", label: dict.patients.whatsappLog, count: patient.messages.length || null },
  ];
  const active = tabs.some((tab) => tab.key === query.tab) ? query.tab! : "personal";
  const alertCount = patient.allergies.length + patient.medicalFlags.length;

  return (
    <div>
      <div className="mb-5">
        <Link href="/patients" className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-slate-800">
          <ArrowLeft className="size-3.5 rtl:rotate-180" /> {dict.patients.title}
        </Link>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <Avatar name={patient.name} className="size-14 text-lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">{patient.name}</h1>
                <Badge variant="primary" dir="ltr">#{patient.fileNo}</Badge>
                {patient.unsubscribed ? <Badge variant="slate">{dict.patients.unsubscribed}</Badge> : null}
                {alertCount > 0 ? (
                  <Badge variant="danger">
                    <AlertTriangle className="size-3" /> {dict.patients.medicalAlert}
                  </Badge>
                ) : null}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <a href={`tel:${patient.phone}`} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap hover:text-teal-700"><Phone className="size-3" /><span dir="ltr">{patient.phone}</span></a>
                <span>{patient.treatmentCategory || "—"}</span>
                <span>{dict.patients.patientSince}: {formatDate(patient.createdAt, locale)}</span>
                <span>{locale === "ar" ? "العربية" : "English"} / {patient.preferredLocale === "ar" ? "العربية" : "English"}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/${patient.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`${patient.name}, ${dict.common.appName}`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <MessageCircle className="size-4" /> WhatsApp
            </a>
            <Link href="/appointments?new=1" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-muted">
              <CalendarPlus className="size-4" /> {dict.dashboard.newAppointment}
            </Link>
            <Link href="/billing?new=1" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-semibold text-white hover:bg-teal-700">
              <ReceiptText className="size-4" /> {dict.dashboard.newInvoice}
            </Link>
          </div>
        </div>
      </div>

      {alertCount > 0 ? (
        <Alert tone="danger" className="mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <strong>{dict.patients.medicalAlert}:</strong>
            {patient.allergies.map((a) => <span key={a} className="rounded-full bg-white/70 px-2 py-0.5">{dict.patients.allergies}: {a}</span>)}
            {patient.medicalFlags.map((f) => <span key={f} className="rounded-full bg-white/70 px-2 py-0.5">{f}</span>)}
          </div>
        </Alert>
      ) : null}

      {query.ok === "upload" ? <Alert tone="success" className="mb-4">{dict.common.success}</Alert> : null}
      {query.error === "size" ? <Alert tone="danger" className="mb-4">{dict.patients.uploadHint}</Alert> : null}
      {query.error === "type" ? <Alert tone="danger" className="mb-4">{dict.patients.uploadHint}</Alert> : null}
      {query.error === "storage" ? <Alert tone="danger" className="mb-4">{dict.patients.uploadStorage}</Alert> : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: dict.patients.totalSpent, value: money(patient.totals.spent, locale), icon: ReceiptText },
          { label: dict.patients.balanceDue, value: money(patient.totals.balance, locale), icon: ReceiptText },
          { label: dict.patients.visits, value: num(patient.totals.visits, locale), icon: CalendarPlus },
          { label: dict.patients.lastVisit, value: patient.lastVisit ? formatDate(patient.lastVisit, locale) : dict.patients.neverVisited, icon: User },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-4">
            <span className="grid size-9 place-items-center rounded-lg bg-teal-50 text-teal-700"><item.icon className="size-4" /></span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-slate-900">{item.value}</p>
              <p className="text-[10px] text-muted-foreground">{item.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <div className="mb-4 overflow-x-auto">
        <div className="flex min-w-max gap-1 rounded-xl border border-border bg-white p-1">
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              href={`/patients/${patient.id}?tab=${tab.key}`}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold transition",
                active === tab.key ? "bg-teal-600 text-white shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-slate-800",
              )}
            >
              {tab.label}
              {tab.count ? (
                <span className={cn("rounded-full px-1.5 py-0.5 text-[9px]", active === tab.key ? "bg-white/20" : "bg-muted")}>{tab.count}</span>
              ) : null}
            </Link>
          ))}
        </div>
      </div>

      {active === "personal" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>{dict.patients.personalInfo}</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid gap-x-6 gap-y-4 text-xs sm:grid-cols-2">
                {[
                  [dict.common.name, patient.name],
                  [dict.common.phone, patient.phone],
                  [dict.patients.fileNo, `#${patient.fileNo}`],
                  [dict.patients.source, patient.source || "—"],
                  [dict.patients.dob, patient.dob ? formatDate(patient.dob, locale) : "—"],
                  [dict.patients.gender, patient.gender === "male" ? dict.patients.male : patient.gender === "female" ? dict.patients.female : "—"],
                  [dict.patients.nationality, patient.nationality || "—"],
                  [dict.patients.address, patient.address || "—"],
                  [dict.patients.preferredLanguage, patient.preferredLocale === "ar" ? "العربية" : "English"],
                  [dict.patients.lastVisit, patient.lastVisit ? formatDate(patient.lastVisit, locale) : dict.patients.neverVisited],
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
                    <dd className="mt-1 font-semibold text-slate-800" dir={label === dict.common.phone ? "ltr" : undefined}>{value}</dd>
                  </div>
                ))}
              </dl>
              {patient.notes ? (
                <div className="mt-4 rounded-lg bg-muted/50 p-3 text-xs text-slate-600">{patient.notes}</div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{dict.common.edit}</CardTitle></CardHeader>
            <CardContent>
              <form action={updatePatientFlagsAction} className="space-y-3">
                <input type="hidden" name="patientId" value={patient.id} />
                <Field>
                  <Label htmlFor="address">{dict.patients.address}</Label>
                  <Input id="address" name="address" defaultValue={patient.address || ""} />
                </Field>
                <Field>
                  <Label htmlFor="preferredLocale">{dict.patients.preferredLanguage}</Label>
                  <Select id="preferredLocale" name="preferredLocale" defaultValue={patient.preferredLocale}>
                    <option value="ar">العربية</option>
                    <option value="en">English</option>
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor="notes">{dict.common.notes}</Label>
                  <Textarea id="notes" name="notes" rows={3} defaultValue={patient.notes || ""} />
                </Field>
                <Button type="submit" className="w-full">{dict.common.saveChanges}</Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>{dict.nav.appointments}</CardTitle>
              <Link href="/appointments" className="text-[11px] font-semibold text-teal-700 hover:underline">{dict.common.viewAll}</Link>
            </CardHeader>
            <CardContent>
              {patient.appointments.length === 0 ? (
                <EmptyState title={dict.dashboard.noAppointments} />
              ) : (
                <div className="divide-y divide-border/70">
                  {patient.appointments.slice(0, 6).map((appt) => (
                    <div key={appt.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-700">{formatDate(appt.start, locale)}</span>
                        <span className="text-[10px] text-muted-foreground">{formatTime(appt.start, locale)}</span>
                        <span className="text-[11px] text-slate-600">{locale === "ar" ? appt.reasonAr : appt.reasonEn}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{appt.dentistName}</Badge>
                        <Badge variant="slate">{dict.appointments.status[appt.status]}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {active === "medical" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>{dict.patients.medicalHistory}</CardTitle></CardHeader>
            <CardContent>
              <form action={updatePatientFlagsAction} className="space-y-4">
                <input type="hidden" name="patientId" value={patient.id} />
                <Field>
                  <Label htmlFor="allergies">{dict.patients.allergies}</Label>
                  <Input id="allergies" name="allergies" defaultValue={patient.allergies.join(", ")} placeholder="Penicillin, Latex" />
                  <p className="mt-1 text-[10px] text-muted-foreground">{locale === "ar" ? "افصل بينها بفاصلة" : "Separate with commas"}</p>
                </Field>
                <Field>
                  <Label htmlFor="medicalFlags">{dict.patients.medicalFlags}</Label>
                  <Input id="medicalFlags" name="medicalFlags" defaultValue={patient.medicalFlags.join(", ")} placeholder="Diabetes, Hypertension" />
                </Field>
                <label className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 p-3">
                  <input type="checkbox" name="unsubscribed" defaultChecked={patient.unsubscribed} className="mt-0.5 size-4 accent-teal-600" />
                  <span>
                    <span className="block text-xs font-semibold text-slate-700">{dict.patients.optOut}</span>
                    <span className="block text-[10px] text-muted-foreground">{dict.patients.optOutHint}</span>
                  </span>
                </label>
                <Button type="submit">{dict.common.saveChanges}</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{dict.patients.medicalAlert}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {alertCount === 0 ? (
                <EmptyState title={dict.patients.noAllergies} icon={<HeartPulse className="size-7" />} />
              ) : (
                <>
                  {patient.allergies.length > 0 ? (
                    <div>
                      <p className="mb-1.5 text-[10px] font-bold uppercase text-muted-foreground">{dict.patients.allergies}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {patient.allergies.map((a) => <Badge key={a} variant="danger">{a}</Badge>)}
                      </div>
                    </div>
                  ) : null}
                  {patient.medicalFlags.length > 0 ? (
                    <div>
                      <p className="mb-1.5 text-[10px] font-bold uppercase text-muted-foreground">{dict.patients.medicalFlags}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {patient.medicalFlags.map((f) => <Badge key={f} variant="warning">{f}</Badge>)}
                      </div>
                    </div>
                  ) : null}
                  <Alert tone="warning">{dict.patients.medicalAlert}: {[...patient.allergies, ...patient.medicalFlags].join(" · ")}</Alert>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {active === "chart" ? (
        <Card>
          <CardHeader><CardTitle>{dict.patients.dentalChart}</CardTitle></CardHeader>
          <CardContent>
            <DentalChart patientId={patient.id} teeth={patient.teeth} />
          </CardContent>
        </Card>
      ) : null}

      {active === "ortho" ? (
        <OrthoPanel patientId={patient.id} ortho={patient.ortho} locale={locale} dict={dict} />
      ) : null}

      {active === "plans" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {patient.plans.length === 0 ? (
            <Card className="lg:col-span-2"><CardContent className="p-6"><EmptyState title={dict.patients.noPlans} /></CardContent></Card>
          ) : (
            patient.plans.map((plan) => {
              const paid = plan.phases.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amount, 0);
              const progress = plan.total ? Math.round((paid / plan.total) * 100) : 0;
              return (
                <Card key={plan.id}>
                  <CardHeader className="flex-row items-start justify-between">
                    <div>
                      <CardTitle>{locale === "ar" ? plan.titleAr : plan.titleEn}</CardTitle>
                      <p className="text-[10px] text-muted-foreground">{formatDate(plan.createdAt, locale)}</p>
                    </div>
                    <PlanBadge status={plan.status} label={dict.billing.planStatus[plan.status]} />
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-end justify-between">
                      <span className="text-lg font-extrabold text-slate-900">{money(plan.total - plan.discount, locale)}</span>
                      <span className="text-[10px] text-muted-foreground">{dict.billing.amountPaid}: {money(paid, locale)}</span>
                    </div>
                    <Progress value={progress} />
                    <div className="space-y-1.5">
                      {plan.phases.map((phase) => (
                        <div key={phase.nameEn} className="flex items-center justify-between rounded-lg bg-muted/40 px-2 py-1.5 text-[11px]">
                          <span className="font-medium text-slate-700">{locale === "ar" ? phase.nameAr : phase.nameEn}</span>
                          <span className="flex items-center gap-2">
                            <span className="font-bold text-slate-800">{money(phase.amount, locale)}</span>
                            <Badge variant={phase.status === "PAID" ? "success" : phase.status === "ACTIVE" ? "info" : "outline"}>
                              {dict.billing.phaseStatus[phase.status]}
                            </Badge>
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      ) : null}

      {active === "notes" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>{dict.patients.clinicalNotes}</CardTitle></CardHeader>
            <CardContent>
              {patient.clinicalNotes.length === 0 ? (
                <EmptyState title={dict.patients.noNotes} />
              ) : (
                <div className="space-y-3">
                  {patient.clinicalNotes.map((note) => (
                    <div key={note.id} className="rounded-lg border border-border p-3">
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                        <span className="font-semibold text-slate-700">{note.authorName}</span>
                        <span>{formatDate(note.createdAt, locale, true)}</span>
                        {note.toothNo ? <Badge variant="outline">{dict.patients.tooth} {note.toothNo}</Badge> : null}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-700">{note.note}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{dict.patients.addNote}</CardTitle></CardHeader>
            <CardContent>
              <form action={addNoteAction} className="space-y-3">
                <input type="hidden" name="patientId" value={patient.id} />
                <Field>
                  <Label htmlFor="toothNo">{dict.patients.tooth}</Label>
                  <Input id="toothNo" name="toothNo" type="number" min={11} max={48} placeholder={dict.common.optional} />
                </Field>
                <Field>
                  <Label htmlFor="note">{dict.common.notes}</Label>
                  <Textarea id="note" name="note" rows={5} required placeholder={dict.patients.notePlaceholder} />
                </Field>
                <Button type="submit" className="w-full"><Plus className="size-4" /> {dict.common.add}</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {active === "attachments" ? (
        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>{dict.patients.attachments}</CardTitle>
            <form action={uploadAttachmentAction} className="flex items-center gap-2">
              <input type="hidden" name="patientId" value={patient.id} />
              <input type="file" name="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="text-[10px]" />
              <Button type="submit" size="sm" variant="outline"><Upload className="size-3.5" /> {dict.patients.upload}</Button>
            </form>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-[10px] text-muted-foreground">{dict.patients.uploadHint}</p>
            {patient.attachments.length === 0 ? (
              <EmptyState title={dict.patients.noAttachments} icon={<ImageIcon className="size-7" />} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {patient.attachments.map((file) => (
                  <a key={file.id} href={file.url} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-xl border border-border hover:border-teal-300">
                    <div className="grid h-28 place-items-center bg-muted">
                      {file.type.startsWith("image/") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={file.url} alt={file.name} className="h-full w-full object-cover" />
                      ) : (
                        <FileText className="size-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="p-2">
                      <p className="truncate text-[11px] font-semibold text-slate-700">{file.name}</p>
                      <p className="text-[9px] text-muted-foreground">{formatDate(file.createdAt, locale)}</p>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {active === "invoices" ? (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>{dict.patients.invoices}</CardTitle>
            <Link href="/billing?new=1" className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline"><Plus className="size-3" /> {dict.dashboard.newInvoice}</Link>
          </CardHeader>
          <CardContent className="px-0">
            {patient.invoices.length === 0 ? (
              <div className="px-5"><EmptyState title={dict.patients.noInvoices} /></div>
            ) : (
              <Table>
                <thead><tr><Th>{dict.billing.invoiceNo}</Th><Th>{dict.common.date}</Th><Th>{dict.common.total}</Th><Th>{dict.common.paid}</Th><Th>{dict.common.balance}</Th><Th>{dict.common.status}</Th><Th /></tr></thead>
                <tbody>
                  {patient.invoices.map((invoice) => (
                    <Tr key={invoice.id}>
                      <Td><Link href={`/billing/${invoice.id}`} className="text-xs font-bold text-teal-700 hover:underline" dir="ltr">{invoice.number}</Link></Td>
                      <Td className="text-xs text-muted-foreground">{formatDate(invoice.date, locale)}</Td>
                      <Td className="text-xs font-semibold">{money(invoice.total, locale)}</Td>
                      <Td className="text-xs text-emerald-700">{money(invoice.paid, locale)}</Td>
                      <Td className="text-xs text-rose-600">{money(invoice.total - invoice.paid, locale)}</Td>
                      <Td><InvoiceBadge status={invoice.status} label={dict.billing.status[invoice.status]} /></Td>
                      <Td><Link href={`/billing/${invoice.id}`} className="text-[10px] font-semibold text-slate-500 hover:text-teal-700">{dict.common.view}</Link></Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : null}

      {active === "whatsapp" ? (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>{dict.patients.whatsappLog}</CardTitle>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span className="text-[10px] text-muted-foreground">{patient.messages.length} {dict.whatsapp.messageBody}</span>
          </CardHeader>
          <CardContent>
            {patient.messages.length === 0 ? (
              <EmptyState title={dict.patients.noMessages} icon={<MessageCircle className="size-7" />} />
            ) : (
              <div className="space-y-2">
                {patient.messages.map((message) => (
                  <div key={message.id} className="rounded-lg border border-border p-3">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <MessageBadge status={message.status} label={dict.whatsapp.messageStatus[message.status]} />
                      <span className="text-[10px] text-muted-foreground">{formatDate(message.sentAt || message.createdAt, locale, true)}</span>
                    </div>
                    <p dir="auto" className="whitespace-pre-line text-start text-[11px] leading-relaxed text-slate-700">{message.body}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
