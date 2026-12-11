import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarCheck2, CheckCircle2, FileHeart, Sparkles, Users } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { demoUsers } from "@/lib/repo";
import { loginAction } from "@/app/actions";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Logo } from "@/components/brand";
import { Alert, Button, Input, Label } from "@/components/ui";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; error?: string }>;
}) {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");
  const params = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  const isRtl = locale === "ar";
  const prefilledEmail = params.email || "";

  return (
    <div className="flex min-h-screen bg-white">
      <section className="auth-gradient relative hidden w-1/2 flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <div className="absolute -end-24 -top-24 size-96 rounded-full border border-white/10" />
        <div className="absolute -end-10 top-20 size-64 rounded-full border border-white/10" />
        <div className="absolute -bottom-24 -start-16 size-96 rounded-full border border-white/10" />
        <div className="relative z-10 flex items-center gap-3">
          <Logo size="lg" className="bg-white/15 ring-white/20" />
          <div>
            <p className="text-lg font-extrabold leading-tight">{dict.common.appName}</p>
            <p className="text-xs text-teal-100">{dict.common.tagline}</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold backdrop-blur">
            <Sparkles className="size-3.5" /> {dict.auth.brandLine}
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight">
            {isRtl ? "ابتسامة صحية تبدأ بإدارة ذكية." : "Healthy smiles start with smart practice management."}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-teal-50/85">
            {isRtl
              ? "ملفات المرضى، المخطط التفاعلي، المواعيد، الفواتير وحملات واتساب — كل شيء في منصة واحدة بالعربية والإنجليزية."
              : "Patient records, dental chart, appointments, invoices and WhatsApp campaigns — one bilingual platform for the whole clinic."}
          </p>
          <ul className="mt-7 space-y-3 text-sm">
            {[
              { icon: FileHeart, text: dict.auth.feature1 },
              { icon: CalendarCheck2, text: dict.auth.feature2 },
              { icon: CheckCircle2, text: dict.auth.feature3 },
            ].map((item) => (
              <li key={item.text} className="flex items-center gap-3 text-teal-50">
                <span className="grid size-8 place-items-center rounded-lg bg-white/10">
                  <item.icon className="size-4" />
                </span>
                {item.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 grid max-w-md grid-cols-3 gap-3">
          {[
            { value: "1,420+", label: isRtl ? "ملف مريض" : "Patient records" },
            { value: "4", label: isRtl ? "أدوار وصلاحيات" : "Team roles" },
            { value: "AR / EN", label: isRtl ? "عربي وإنجليزي" : "Bilingual" },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-white/15 bg-white/10 px-3 py-3 backdrop-blur">
              <p className="text-lg font-extrabold">{item.value}</p>
              <p className="text-[10px] text-teal-100">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative flex w-full items-center justify-center px-5 py-10 lg:w-1/2">
        <div className="absolute end-5 top-5">
          <LocaleSwitcher />
        </div>
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo size="lg" />
            <div>
              <p className="text-base font-extrabold text-slate-900">{dict.common.appName}</p>
              <p className="text-[11px] text-muted-foreground">{dict.common.tagline}</p>
            </div>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">{dict.auth.welcome}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{dict.auth.subtitle}</p>

          {params.error ? (
            <Alert tone="danger" className="mt-5">
              {dict.auth.invalid}
            </Alert>
          ) : null}

          <form action={loginAction} className="mt-6 space-y-4">
            <div>
              <Label htmlFor="email">{dict.auth.email}</Label>
              <Input id="email" name="email" type="email" required defaultValue={prefilledEmail} placeholder="amal@clinic.sa" autoComplete="email" dir="ltr" />
            </div>
            <div>
              <Label htmlFor="password">{dict.auth.password}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                defaultValue={prefilledEmail ? "clinic123" : ""}
                placeholder="••••••••"
                autoComplete="current-password"
                dir="ltr"
              />
            </div>
            <Button type="submit" size="lg" className="w-full">
              {dict.auth.signIn}
              <ArrowLeft className="size-4 rtl:rotate-180" />
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{dict.auth.demoTitle}</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <div className="space-y-2">
            {demoUsers.map((account) => (
              <Link
                key={account.id}
                href={`/login?email=${encodeURIComponent(account.email)}`}
                className="flex items-center gap-3 rounded-xl border border-border bg-white px-3 py-2.5 transition hover:border-teal-300 hover:bg-teal-50/40"
              >
                <span className="grid size-9 place-items-center rounded-full bg-teal-50 text-xs font-bold text-teal-700">
                  <Users className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-800">{account.name}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">{dict.roles[account.role]} · {account.email}</span>
                </span>
                <span className="rounded-full bg-muted px-2 py-1 text-[9px] font-semibold text-muted-foreground">clinic123</span>
              </Link>
            ))}
          </div>
          <p className="mt-3 text-center text-[10px] text-muted-foreground">{dict.auth.demoHint}</p>
          <p className="mt-8 text-center text-[10px] text-muted-foreground">{dict.auth.footer}</p>
        </div>
      </section>
    </div>
  );
}
