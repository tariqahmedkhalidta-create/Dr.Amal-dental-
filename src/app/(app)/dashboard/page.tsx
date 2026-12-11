import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  CircleDollarSign,
  ClipboardList,
  MessageCircle,
  Plus,
  ReceiptText,
  Stethoscope,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { Avatar, Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, Progress, StatCard, buttonClass } from "@/components/ui";
import { AppointmentBadge } from "@/components/badges";
import { formatDate, formatTime, money, num } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const dict = dictionaries[locale];
  const stats = await repo.getStats();
  const settings = await repo.getSettings();
  const maxRevenue = Math.max(...stats.weekly.map((w) => w.amount), 1);
  const dateLabel = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA-u-nu-latn-ca-gregory" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const statusEntries = [
    { key: "SCHEDULED", color: "#94a3b8" },
    { key: "CONFIRMED", color: "#0ea5e9" },
    { key: "ARRIVED", color: "#f59e0b" },
    { key: "IN_PROGRESS", color: "#14b8a6" },
    { key: "COMPLETED", color: "#10b981" },
    { key: "NO_SHOW", color: "#ef4444" },
  ].map((s) => ({ ...s, count: stats.statusCounts[s.key] || 0 }));
  const donutTotal = statusEntries.reduce((sum, s) => sum + s.count, 0);
  let cursor = 0;
  const segments = statusEntries.map((s) => {
    const start = cursor;
    cursor += donutTotal ? (s.count / donutTotal) * 360 : 0;
    return `${s.color} ${start}deg ${cursor}deg`;
  });
  const donut = donutTotal ? `conic-gradient(${segments.join(",")})` : "conic-gradient(#e2e8f0 0deg 360deg)";

  const quickActions = [
    { href: "/patients?new=1", label: dict.dashboard.addPatient, icon: UserPlus, tone: "bg-teal-50 text-teal-700" },
    { href: "/appointments?new=1", label: dict.dashboard.newAppointment, icon: CalendarPlus, tone: "bg-sky-50 text-sky-700" },
    { href: "/billing?new=1", label: dict.dashboard.newInvoice, icon: ReceiptText, tone: "bg-violet-50 text-violet-700" },
    { href: "/whatsapp?new=1", label: dict.dashboard.whatsappCampaign, icon: MessageCircle, tone: "bg-emerald-50 text-emerald-700" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-teal-700">{dateLabel}</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            {dict.dashboard.greeting}, {user.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{dict.dashboard.subtitle}</p>
          <Badge variant="primary" className="mt-2">
            <Stethoscope className="size-3" /> {locale === "ar" ? settings.specialtyAr : settings.specialtyEn}
          </Badge>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/appointments?new=1" className={buttonClass("default", "default")}>
            <Plus className="size-4" /> {dict.dashboard.newAppointment}
          </Link>
          <Link href="/patients?new=1" className={buttonClass("outline", "default")}>
            <UserPlus className="size-4" /> {dict.dashboard.addPatient}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={dict.dashboard.todayAppointments}
          value={num(stats.todayAppointments, locale)}
          icon={<CalendarDays className="size-5" />}
          hint={
            <span className="flex flex-wrap gap-1">
              <span className="text-sky-600">{stats.confirmed} {dict.dashboard.confirmed}</span> ·
              <span className="text-amber-600">{stats.waiting} {dict.dashboard.waiting}</span> ·
              <span className="text-teal-600">{stats.inChair} {dict.dashboard.inChair}</span>
            </span>
          }
        />
        <StatCard
          label={dict.dashboard.revenueToday}
          value={money(stats.revenueToday, locale)}
          icon={<Wallet className="size-5" />}
          hint={`${dict.dashboard.completed}: ${stats.completed} · ${dict.dashboard.noShow}: ${stats.noShow}`}
          tone="violet"
        />
        <StatCard
          label={dict.dashboard.revenueMonth}
          value={money(stats.revenueMonth, locale)}
          icon={<TrendingUp className="size-5" />}
          hint={dict.dashboard.collected}
          tone="blue"
        />
        <StatCard
          label={dict.dashboard.pendingBalance}
          value={money(stats.pendingBalance, locale)}
          icon={<CircleDollarSign className="size-5" />}
          hint={`${stats.unpaidInvoices} ${dict.notifications.unpaid}`}
          tone="amber"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>{dict.dashboard.todaySchedule}</CardTitle>
              <p className="text-xs text-muted-foreground">{stats.todayAppointments} {dict.appointments.todayCount}</p>
            </div>
            <Link href="/appointments" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline">
              {dict.common.viewAll} <ArrowLeft className="size-3 rtl:rotate-180" />
            </Link>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {stats.today.length === 0 ? (
              <div className="px-5">
                <EmptyState title={dict.dashboard.noAppointments} icon={<CalendarDays className="size-7" />} />
              </div>
            ) : (
              <div className="divide-y divide-border/70">
                {stats.today.slice(0, 8).map((appt) => (
                  <div key={appt.id} className="flex items-center gap-3 px-5 py-2.5">
                    <div className="w-14 shrink-0 text-xs font-bold text-slate-700" dir="ltr">
                      {formatTime(appt.start, locale)}
                    </div>
                    <Avatar name={appt.patientName} className="size-8" />
                    <Link href={`/patients/${appt.patientId}`} className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">{appt.patientName}</p>
                      <p className="truncate text-[10px] text-muted-foreground">
                        {locale === "ar" ? appt.reasonAr : appt.reasonEn} · {appt.dentistName}
                      </p>
                    </Link>
                    <Badge variant="outline" className="hidden sm:inline-flex">
                      {dict.common.chair} {appt.chair}
                    </Badge>
                    <AppointmentBadge status={appt.status} label={dict.appointments.status[appt.status]} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{dict.dashboard.quickActions}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {quickActions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex flex-col gap-2 rounded-xl border border-border p-3 transition hover:border-teal-300 hover:shadow-sm"
                >
                  <span className={`grid size-9 place-items-center rounded-lg ${action.tone}`}>
                    <action.icon className="size-4" />
                  </span>
                  <span className="text-xs font-semibold text-slate-700">{action.label}</span>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{dict.dashboard.statusBreakdown}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-5">
                <div className="relative grid size-28 shrink-0 place-items-center rounded-full" style={{ background: donut }}>
                  <div className="grid size-20 place-items-center rounded-full bg-white text-center">
                    <div>
                      <p className="text-lg font-extrabold text-slate-900">{stats.todayAppointments}</p>
                      <p className="text-[9px] text-muted-foreground">{dict.common.today}</p>
                    </div>
                  </div>
                </div>
                <div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-1.5">
                  {statusEntries.map((s) => (
                    <div key={s.key} className="flex items-center gap-1.5 text-[10px]">
                      <span className="size-2 rounded-full" style={{ background: s.color }} />
                      <span className="truncate text-muted-foreground">{dict.appointments.status[s.key as keyof typeof dict.appointments.status]}</span>
                      <span className="ms-auto font-bold text-slate-700">{s.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>{dict.dashboard.weeklyRevenue}</CardTitle>
            <Badge variant="primary">{money(stats.weekly.reduce((s, w) => s + w.amount, 0), locale)}</Badge>
          </CardHeader>
          <CardContent>
            <div className="flex h-44 items-end gap-2 sm:gap-4">
              {stats.weekly.map((day) => {
                const height = Math.max(6, Math.round((day.amount / maxRevenue) * 100));
                return (
                  <div key={day.iso} className="group flex flex-1 flex-col items-center gap-2">
                    <span className="text-[9px] font-semibold text-muted-foreground opacity-0 transition group-hover:opacity-100">{money(day.amount, locale)}</span>
                    <div className="flex w-full max-w-12 flex-1 items-end">
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-teal-600 to-teal-400 transition-all group-hover:from-teal-700 group-hover:to-teal-500"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-muted-foreground">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{dict.dashboard.upcoming}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.upcoming.length === 0 ? (
              <EmptyState title={dict.dashboard.noAppointments} />
            ) : (
              stats.upcoming.map((appt) => (
                <Link key={appt.id} href={`/patients/${appt.patientId}`} className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-muted">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700">
                    <CalendarDays className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-800">{appt.patientName}</span>
                    <span className="block text-[10px] text-muted-foreground">
                      {formatDate(appt.start, locale)} · {formatTime(appt.start, locale)}
                    </span>
                  </span>
                  <AppointmentBadge status={appt.status} label={dict.appointments.status[appt.status]} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Stethoscope className="size-4" /> {dict.dashboard.orthoActiveCases}</div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{num(stats.orthoActive, locale)}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{stats.orthoDue} {dict.dashboard.orthoAdjustments}</p>
          <Link href="/billing?tab=ortho" className="mt-1 inline-flex text-[10px] font-semibold text-teal-700 hover:underline">{dict.dashboard.orthoHint}</Link>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><ClipboardList className="size-4" /> {dict.dashboard.activePlans}</div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{num(stats.activePlans, locale)}</p>
          <Link href="/billing?tab=plans" className="mt-1 inline-flex text-[10px] font-semibold text-teal-700 hover:underline">{dict.common.viewAll}</Link>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Users className="size-4" /> {dict.dashboard.newPatients}</div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{num(stats.newPatients, locale)}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{dict.patients.records}: {num(stats.totalPatients, locale)}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Activity className="size-4" /> {dict.dashboard.inactivePatients}</div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{num(stats.inactivePatients, locale)}</p>
          <Link href="/whatsapp?new=1" className="mt-1 inline-flex text-[10px] font-semibold text-teal-700 hover:underline">{dict.dashboard.sendOffer}</Link>
        </Card>
        <Card className="flex flex-col justify-between p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Stethoscope className="size-4" /> {dict.dashboard.chairUtilization}</div>
          <div className="mt-2 flex items-end justify-between">
            <p className="text-2xl font-extrabold text-slate-900">{num(Math.min(100, Math.round((stats.todayAppointments / 16) * 100)), locale)}%</p>
            <Progress value={(stats.todayAppointments / 16) * 100} className="w-20" />
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">4 {dict.common.chair} · 09:00 — 20:00</p>
        </Card>
      </div>
    </div>
  );
}
