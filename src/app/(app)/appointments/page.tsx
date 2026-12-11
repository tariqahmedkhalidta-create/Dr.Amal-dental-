import Link from "next/link";
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, MessageCircle, Plus, Users } from "lucide-react";
import type { AppointmentView, AppointmentStatus } from "@/lib/types";
import { canAccess, requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { addDays, cn, formatDate, formatTime, isoDay, num, startOfDay } from "@/lib/utils";
import { Alert, Avatar, Badge, Card, CardContent, EmptyState, PageHeader, buttonClass as btn } from "@/components/ui";
import { AppointmentBadge } from "@/components/badges";
import { NewAppointmentDialog } from "@/components/new-appointment-dialog";
import { sendAppointmentReminderAction, updateAppointmentStatusAction } from "@/app/actions";

const nextStatuses: Record<string, { status: AppointmentStatus; key: "confirm" | "markArrived" | "startVisit" | "complete" | "noShow" | "cancel" }[]> = {
  SCHEDULED: [
    { status: "CONFIRMED", key: "confirm" },
    { status: "CANCELLED", key: "cancel" },
  ],
  CONFIRMED: [
    { status: "ARRIVED", key: "markArrived" },
    { status: "NO_SHOW", key: "noShow" },
    { status: "CANCELLED", key: "cancel" },
  ],
  ARRIVED: [
    { status: "IN_PROGRESS", key: "startVisit" },
    { status: "CANCELLED", key: "cancel" },
  ],
  IN_PROGRESS: [{ status: "COMPLETED", key: "complete" }],
};

const statusColor: Record<string, string> = {
  SCHEDULED: "border-slate-300",
  CONFIRMED: "border-sky-400",
  ARRIVED: "border-amber-400",
  IN_PROGRESS: "border-teal-500",
  COMPLETED: "border-emerald-500",
  CANCELLED: "border-slate-200",
  NO_SHOW: "border-rose-400",
};

type Dict = (typeof dictionaries)["en"];

function Workflow({ appt, dict, locale }: { appt: AppointmentView; dict: Dict; locale: "ar" | "en" }) {
  const actions = nextStatuses[appt.status] || [];
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {actions.map((action) => (
        <form key={action.status} action={updateAppointmentStatusAction}>
          <input type="hidden" name="id" value={appt.id} />
          <input type="hidden" name="status" value={action.status} />
          <button type="submit" className={cn(btn("outline", "sm"), "h-7 px-2 text-[10px]")}>
            {dict.appointments[action.key]}
          </button>
        </form>
      ))}
      {!["COMPLETED", "CANCELLED", "NO_SHOW"].includes(appt.status) ? (
        <form action={sendAppointmentReminderAction}>
          <input type="hidden" name="patientId" value={appt.patientId} />
          <input type="hidden" name="patientName" value={appt.patientName} />
          <input type="hidden" name="phone" value={appt.patientPhone} />
          <input type="hidden" name="date" value={formatDate(appt.start, locale)} />
          <input type="hidden" name="time" value={formatTime(appt.start, locale)} />
          <button type="submit" className={cn(btn("ghost", "sm"), "h-7 px-2 text-[10px] text-teal-700")}>
            <MessageCircle className="size-3" /> {dict.appointments.reminder}
          </button>
        </form>
      ) : null}
    </div>
  );
}

function AppointmentRow({ appt, dict, locale }: { appt: AppointmentView; dict: Dict; locale: "ar" | "en" }) {
  return (
    <div className={cn("rounded-lg border border-border border-s-4 bg-white px-3 py-2.5", statusColor[appt.status])}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800" dir="ltr">{formatTime(appt.start, locale)}</span>
            <Link href={`/patients/${appt.patientId}`} className="truncate text-xs font-semibold text-slate-800 hover:text-teal-700">
              {appt.patientName}
            </Link>
            <AppointmentBadge status={appt.status} label={dict.appointments.status[appt.status]} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
            <span>{locale === "ar" ? appt.reasonAr : appt.reasonEn}</span>
            <span>· {appt.dentistName}</span>
            <span>· {dict.common.chair} {appt.chair}</span>
          </p>
        </div>
        <Workflow appt={appt} dict={dict} locale={locale} />
      </div>
    </div>
  );
}

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; view?: string; new?: string; ok?: string; error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];

  if (!canAccess(user.role, "appointments")) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">{dict.common.notAuthorized}</Card>;
  }

  const view = ["day", "week", "doctor", "chair"].includes(params.view || "") ? params.view! : "day";
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(params.date || "") ? params.date! : isoDay(new Date());
  const selected = startOfDay(new Date(`${dateStr}T00:00:00`));
  const weekStart = addDays(selected, -selected.getDay());
  const rangeStart = view === "week" ? weekStart : selected;
  const rangeEnd = view === "week" ? addDays(weekStart, 7) : addDays(selected, 1);

  const [appointments, patients, services, users] = await Promise.all([
    repo.getAppointments(rangeStart, rangeEnd),
    repo.listPatients({ perPage: 2000 }),
    repo.getServices(),
    repo.getUsers(),
  ]);
  const dentists = users.filter((u) => u.role === "ADMIN" || u.role === "DENTIST");
  const dayAppointments = appointments.filter((a) => isoDay(new Date(a.start)) === isoDay(selected));

  const stats = {
    total: appointments.length,
    confirmed: appointments.filter((a) => a.status === "CONFIRMED").length,
    waiting: appointments.filter((a) => a.status === "ARRIVED").length,
    completed: appointments.filter((a) => a.status === "COMPLETED").length,
  };

  const baseQuery = (overrides: Record<string, string>) => {
    const search = new URLSearchParams({ date: dateStr, view, ...overrides });
    return `/appointments?${search.toString()}`;
  };

  const tabs = [
    { key: "day", label: dict.appointments.day },
    { key: "week", label: dict.appointments.week },
    { key: "doctor", label: dict.appointments.byDoctor },
    { key: "chair", label: dict.appointments.byChair },
  ];

  return (
    <div>
      <PageHeader
        title={dict.appointments.title}
        subtitle={dict.appointments.subtitle}
        actions={
          <NewAppointmentDialog
            patients={patients.items.map((p) => ({ id: p.id, name: p.name, phone: p.phone, fileNo: p.fileNo }))}
            services={services.map((s) => ({ id: s.id, nameAr: s.nameAr, nameEn: s.nameEn, price: s.price }))}
            dentists={dentists.map((d) => ({ id: d.id, name: d.name }))}
            defaultDate={dateStr}
            defaultOpen={params.new === "1"}
          />
        }
      />

      {params.ok === "created" ? <Alert tone="success" className="mb-4">{dict.appointments.created}</Alert> : null}
      {params.error === "conflict" ? <Alert tone="danger" className="mb-4">{dict.appointments.conflict}</Alert> : null}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: dict.appointments.todayCount, value: stats.total, icon: CalendarDays, tone: "bg-teal-50 text-teal-700" },
          { label: dict.dashboard.confirmed, value: stats.confirmed, icon: CheckCircle2, tone: "bg-sky-50 text-sky-700" },
          { label: dict.dashboard.waiting, value: stats.waiting, icon: Users, tone: "bg-amber-50 text-amber-700" },
          { label: dict.dashboard.completed, value: stats.completed, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-700" },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-4">
            <span className={cn("grid size-10 place-items-center rounded-xl", item.tone)}>
              <item.icon className="size-5" />
            </span>
            <div>
              <p className="text-lg font-extrabold text-slate-900">{num(item.value, locale)}</p>
              <p className="text-[10px] font-medium text-muted-foreground">{item.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={baseQuery({ date: isoDay(addDays(selected, view === "week" ? -7 : -1)) })} className={btn("outline", "icon")} aria-label={dict.common.prev}>
            <ChevronLeft className="size-4 rtl:rotate-180" />
          </Link>
          <form action="/appointments" className="flex items-center gap-2">
            <input type="hidden" name="view" value={view} />
            <input
              type="date"
              name="date"
              defaultValue={dateStr}
              className="h-9 rounded-lg border border-input bg-white px-2 text-xs font-semibold"
            />
            <button type="submit" className={btn("secondary", "sm")}>{dict.common.apply}</button>
          </form>
          <Link href={baseQuery({ date: isoDay(addDays(selected, view === "week" ? 7 : 1)) })} className={btn("outline", "icon")} aria-label={dict.common.nextPage}>
            <ChevronRight className="size-4 rtl:rotate-180" />
          </Link>
          <Link href={`/appointments?view=${view}&date=${isoDay(new Date())}`} className={btn("ghost", "sm")}>
            {dict.common.today}
          </Link>
          <div className="ms-1 hidden flex-col sm:flex">
            <span className="text-xs font-bold text-slate-800">
              {view === "week"
                ? `${formatDate(weekStart.toISOString(), locale)} — ${formatDate(addDays(weekStart, 6).toISOString(), locale)}`
                : formatDate(selected.toISOString(), locale)}
            </span>
            <span className="text-[10px] text-muted-foreground">{formatDate(selected.toISOString(), locale, true)}</span>
          </div>
        </div>
        <div className="flex rounded-lg border border-border bg-muted/50 p-0.5">
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              href={baseQuery({ view: tab.key })}
              className={cn(
                "rounded-md px-3 py-1.5 text-[11px] font-bold transition",
                view === tab.key ? "bg-white text-teal-800 shadow-sm" : "text-muted-foreground hover:text-slate-800",
              )}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </Card>

      {view === "day" ? (
        <Card>
          <CardContent className="p-4">
            {dayAppointments.length === 0 ? (
              <EmptyState title={dict.appointments.noAppointments} icon={<CalendarDays className="size-7" />} />
            ) : (
              <div className="space-y-0">
                {Array.from({ length: 13 }, (_, i) => i + 8).map((hour) => {
                  const items = dayAppointments.filter((a) => new Date(a.start).getHours() === hour);
                  if (items.length === 0) return null;
                  return (
                    <div key={hour} className="flex gap-3 border-t border-border/60 py-3 first:border-t-0">
                      <div className="w-14 shrink-0 pt-0.5 text-[10px] font-bold text-muted-foreground" dir="ltr">
                        {String(hour).padStart(2, "0")}:00
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        {items.map((appt) => (
                          <AppointmentRow key={appt.id} appt={appt} dict={dict} locale={locale} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}

      {view === "week" ? (
        <div className="overflow-x-auto rounded-xl border border-border bg-white card-shadow">
          <div className="grid min-w-[880px] grid-cols-7">
            {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((day) => {
              const items = appointments.filter((a) => isoDay(new Date(a.start)) === isoDay(day));
              const isToday = isoDay(day) === isoDay(new Date());
              return (
                <div key={day.toISOString()} className="min-h-[420px] border-e border-border/70 last:border-e-0">
                  <div className={cn("border-b border-border px-2 py-2 text-center", isToday && "bg-teal-50")}>
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                      {new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", { weekday: "short" }).format(day)}
                    </p>
                    <p className={cn("text-sm font-extrabold", isToday ? "text-teal-700" : "text-slate-800")}>{day.getDate()}</p>
                  </div>
                  <div className="space-y-1.5 p-1.5">
                    {items.map((appt) => (
                      <Link
                        key={appt.id}
                        href={`/appointments?view=day&date=${isoDay(new Date(appt.start))}`}
                        className={cn("block rounded-md border border-border border-s-2 bg-white px-1.5 py-1 hover:bg-muted", statusColor[appt.status])}
                      >
                        <p className="text-[9px] font-bold text-slate-500" dir="ltr">{formatTime(appt.start, locale)}</p>
                        <p className="truncate text-[10px] font-semibold text-slate-800">{appt.patientName}</p>
                        <p className="truncate text-[9px] text-muted-foreground">{locale === "ar" ? appt.reasonAr : appt.reasonEn}</p>
                      </Link>
                    ))}
                    {items.length === 0 ? <p className="px-2 py-6 text-center text-[10px] text-muted-foreground/60">—</p> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {view === "doctor" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {dentists.map((dentist) => {
            const items = dayAppointments.filter((a) => a.dentistId === dentist.id);
            return (
              <Card key={dentist.id}>
                <CardContent className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar name={dentist.name} />
                      <div>
                        <p className="text-xs font-bold text-slate-800">{dentist.name}</p>
                        <p className="text-[10px] text-muted-foreground">{items.length} {dict.appointments.todayCount}</p>
                      </div>
                    </div>
                    <Badge variant="outline">{dict.roles[user.role]}</Badge>
                  </div>
                  <div className="space-y-2">
                    {items.length === 0 ? <p className="py-6 text-center text-[11px] text-muted-foreground">{dict.appointments.noAppointments}</p> : null}
                    {items.map((appt) => (
                      <AppointmentRow key={appt.id} appt={appt} dict={dict} locale={locale} />
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}

      {view === "chair" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((chair) => {
            const items = dayAppointments.filter((a) => a.chair === chair);
            return (
              <Card key={chair}>
                <CardContent className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-800">{dict.common.chair} {chair}</p>
                    <span className="grid size-7 place-items-center rounded-lg bg-teal-50 text-teal-700">
                      <Clock className="size-3.5" />
                    </span>
                  </div>
                  <div className="space-y-2">
                    {items.length === 0 ? <p className="py-8 text-center text-[11px] text-muted-foreground">—</p> : null}
                    {items.map((appt) => (
                      <div key={appt.id} className={cn("rounded-lg border border-border border-s-4 px-2 py-2", statusColor[appt.status])}>
                        <p className="text-[10px] font-bold text-muted-foreground" dir="ltr">{formatTime(appt.start, locale)}</p>
                        <p className="truncate text-xs font-semibold text-slate-800">{appt.patientName}</p>
                        <p className="truncate text-[10px] text-muted-foreground">{appt.dentistName}</p>
                        <div className="mt-1"><AppointmentBadge status={appt.status} label={dict.appointments.status[appt.status]} /></div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
