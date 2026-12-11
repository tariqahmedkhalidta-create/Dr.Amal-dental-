import { requireUser } from "@/lib/auth";
import { getLocale, dictionaries } from "@/lib/i18n";
import { repo, isDatabaseMode } from "@/lib/repo";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const locale = await getLocale(user.preferredLocale);
  const dict = dictionaries[locale];
  const [settings, stats, db] = await Promise.all([repo.getSettings(), repo.getStats(), isDatabaseMode()]);
  const clinicName = locale === "ar" ? dict.common.appName : settings.clinicNameEn;

  return (
    <div className="min-h-screen clinic-gradient">
      <Sidebar role={user.role} clinicName={clinicName} />
      <div className="md:ms-64">
        <Header
          user={user}
          clinicName={clinicName}
          demo={!db}
          notifications={{ lowStock: stats.lowStock, labDue: stats.dueLabs, unpaid: stats.unpaidInvoices }}
        />
        <main className="mx-auto max-w-[1500px] p-4 md:p-6 lg:p-7">{children}</main>
        <footer className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-1 px-6 pb-6 pt-2 text-[10px] text-muted-foreground sm:flex-row">
          <span>{dict.common.appName} — {dict.common.tagline}</span>
          <span>© {new Date().getFullYear()} · {dict.settings.version} 1.0</span>
        </footer>
      </div>
    </div>
  );
}
