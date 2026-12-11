import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight, Download, FileUp, MessageCircle, Plus, Search, UserPlus, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { addPatientAction, importPatientsAction } from "@/app/actions";
import { Alert, Avatar, Badge, Button, Card, EmptyState, Field, Input, Label, PageHeader, Table, Td, Textarea, Th, Tr } from "@/components/ui";
import { Modal } from "@/components/modal";
import { formatDate, num } from "@/lib/utils";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; filter?: string; new?: string; ok?: string; error?: string; count?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  const q = params.q || "";
  const filter = ["alerts", "unsubscribed"].includes(params.filter || "") ? params.filter! : "all";
  const page = Math.max(1, Number(params.page) || 1);
  const result = await repo.listPatients({ q, page, perPage: 20, filter });
  const totalPages = Math.max(1, Math.ceil(result.total / result.perPage));

  const query = (overrides: Record<string, string | undefined>) => {
    const search = new URLSearchParams();
    const merged = { q, filter, page: String(page), ...overrides };
    for (const [key, value] of Object.entries(merged)) {
      if (value && !(key === "filter" && value === "all")) search.set(key, value);
    }
    return `/patients?${search.toString()}`;
  };

  return (
    <div>
      <PageHeader
        title={dict.patients.title}
        subtitle={dict.patients.subtitle}
        actions={
          <>
            <Modal label={dict.patients.importExport} title={dict.patients.importExport} variant="outline" icon={<FileUp className="size-4" />}>
              <div className="space-y-5">
                <form action={importPatientsAction} className="space-y-3">
                  <div>
                    <Label htmlFor="file">{dict.common.import}</Label>
                    <Input id="file" name="file" type="file" accept=".csv,text/csv" className="h-auto py-2 text-xs" />
                    <p className="mt-1 text-[10px] text-muted-foreground">{dict.patients.csvHint}</p>
                  </div>
                  <div>
                    <Label htmlFor="text">{locale === "ar" ? "أو الصق البيانات" : "Or paste rows"}</Label>
                    <Textarea id="text" name="text" rows={4} placeholder={"Name,Phone\nAisha Mohammed,0555123456"} dir="ltr" />
                  </div>
                  <Button type="submit" className="w-full">{dict.common.import}</Button>
                </form>
                <div className="rounded-lg border border-border bg-muted/40 p-3">
                  <p className="text-[11px] font-semibold text-slate-700">{dict.common.export}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{dict.common.exportHint}</p>
                  <a
                    href={`/api/patients/export?q=${encodeURIComponent(q)}&filter=${filter}`}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-muted"
                  >
                    <Download className="size-3.5" /> {dict.common.export}
                  </a>
                </div>
              </div>
            </Modal>
            <Modal label={dict.patients.addPatient} title={dict.patients.newPatient} icon={<UserPlus className="size-4" />} defaultOpen={params.new === "1"}>
              <form action={addPatientAction} className="space-y-4">
                <Field>
                  <Label htmlFor="name">{dict.patients.fullName}</Label>
                  <Input id="name" name="name" required placeholder={locale === "ar" ? "الاسم الكامل" : "Full name"} />
                </Field>
                <Field>
                  <Label htmlFor="phone">{dict.common.phone}</Label>
                  <Input id="phone" name="phone" required placeholder="0555123456" dir="ltr" inputMode="tel" />
                  <p className="mt-1 text-[10px] text-muted-foreground">{dict.patients.phoneHint}</p>
                </Field>
                <Button type="submit" className="w-full">
                  <Plus className="size-4" /> {dict.patients.createPatient}
                </Button>
              </form>
            </Modal>
          </>
        }
      />

      {params.ok === "imported" ? (
        <Alert tone="success" className="mb-4">
          {dict.patients.importDone}: {num(Number(params.count) || 0, locale)}
        </Alert>
      ) : null}
      {params.error === "duplicate" ? <Alert tone="danger" className="mb-4">{dict.patients.duplicate}</Alert> : null}
      {params.error === "phone" ? <Alert tone="danger" className="mb-4">{dict.patients.invalidPhone}</Alert> : null}

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form action="/patients" className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q}
              placeholder={dict.patients.searchPlaceholder}
              className="h-10 w-full rounded-lg border border-input bg-white ps-9 pe-3 text-sm outline-none focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            />
            {filter !== "all" ? <input type="hidden" name="filter" value={filter} /> : null}
          </form>
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
            {[
              { key: "all", label: dict.patients.allPatients, icon: Users },
              { key: "alerts", label: dict.patients.withAlerts, icon: AlertTriangle },
              { key: "unsubscribed", label: dict.patients.unsubscribed, icon: MessageCircle },
            ].map((item) => (
              <Link
                key={item.key}
                href={query({ filter: item.key, page: "1" })}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold ${
                  filter === item.key ? "bg-white text-teal-800 shadow-sm" : "text-muted-foreground hover:text-slate-800"
                }`}
              >
                <item.icon className="size-3.5" /> {item.label}
              </Link>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        {result.items.length === 0 ? (
          <div className="p-6">
            <EmptyState title={dict.patients.noPatients} hint={dict.common.searchPatients} icon={<Users className="size-8" />} />
          </div>
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>{dict.common.patient}</Th>
                  <Th className="hidden sm:table-cell">{dict.common.phone}</Th>
                  <Th className="hidden md:table-cell">{dict.patients.lastVisit}</Th>
                  <Th className="hidden lg:table-cell">{dict.common.category}</Th>
                  <Th>{dict.common.status}</Th>
                  <Th className="text-end">{dict.common.actions}</Th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((patient) => {
                  const alertCount = patient.allergies.length + patient.medicalFlags.length;
                  return (
                    <Tr key={patient.id}>
                      <Td>
                        <Link href={`/patients/${patient.id}`} className="flex items-center gap-2.5">
                          <Avatar name={patient.name} />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-bold text-slate-800 hover:text-teal-700">{patient.name}</span>
                            <span className="block text-[10px] text-muted-foreground" dir="ltr">#{patient.fileNo}</span>
                          </span>
                          {alertCount > 0 ? (
                            <span className="grid size-4 place-items-center rounded-full bg-red-100 text-[9px] font-bold text-red-600" title={dict.patients.medicalAlert}>
                              !
                            </span>
                          ) : null}
                        </Link>
                      </Td>
                      <Td className="hidden sm:table-cell">
                        <span className="text-xs text-slate-600" dir="ltr">{patient.phone}</span>
                      </Td>
                      <Td className="hidden md:table-cell">
                        <span className="text-xs text-muted-foreground">{patient.lastVisit ? formatDate(patient.lastVisit, locale) : dict.patients.neverVisited}</span>
                      </Td>
                      <Td className="hidden lg:table-cell">
                        <Badge variant="outline">{patient.treatmentCategory || "—"}</Badge>
                      </Td>
                      <Td>
                        {patient.unsubscribed ? <Badge variant="slate">{dict.patients.unsubscribed}</Badge> : <Badge variant="success">{dict.common.active}</Badge>}
                      </Td>
                      <Td>
                        <div className="flex items-center justify-end gap-1">
                          <a
                            href={`https://wa.me/${patient.phone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="grid size-8 place-items-center rounded-lg text-emerald-600 hover:bg-emerald-50"
                            aria-label="WhatsApp"
                          >
                            <MessageCircle className="size-4" />
                          </a>
                          <Link href={`/patients/${patient.id}`} className="rounded-lg border border-border px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-muted">
                            {dict.common.view}
                          </Link>
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
              <p className="text-[11px] text-muted-foreground">
                {dict.patients.showing} {(page - 1) * result.perPage + 1}–{Math.min(page * result.perPage, result.total)} {dict.common.of} {num(result.total, locale)} {dict.patients.records}
              </p>
              <div className="flex items-center gap-2">
                <Link
                  href={query({ page: String(Math.max(1, page - 1)) })}
                  className={`inline-flex size-8 items-center justify-center rounded-lg border border-border bg-white text-slate-600 ${page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-muted"}`}
                  aria-label={dict.common.prev}
                >
                  <ChevronLeft className="size-4 rtl:rotate-180" />
                </Link>
                <span className="text-[11px] font-semibold text-slate-600">{dict.common.page} {page} / {totalPages}</span>
                <Link
                  href={query({ page: String(Math.min(totalPages, page + 1)) })}
                  className={`inline-flex size-8 items-center justify-center rounded-lg border border-border bg-white text-slate-600 ${page >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-muted"}`}
                  aria-label={dict.common.nextPage}
                >
                  <ChevronRight className="size-4 rtl:rotate-180" />
                </Link>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
