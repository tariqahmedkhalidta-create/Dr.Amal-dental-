import Link from "next/link";
import { AlertTriangle, Download, MessageCircle, Send, Users, Megaphone } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { CampaignBuilder } from "@/components/campaign-builder";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle, PageHeader, Progress, StatCard, Table, Td, Th, Tr } from "@/components/ui";
import { formatDate, num } from "@/lib/utils";
import { cn } from "@/lib/utils";

export default async function WhatsAppPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; error?: string; ok?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  if (!["ADMIN", "RECEPTIONIST"].includes(user.role)) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">{dict.common.notAuthorized}</Card>;
  }

  const [campaigns, patients, templates, settings] = await Promise.all([
    repo.getCampaigns(),
    repo.listPatients({ perPage: 2000 }),
    repo.getTemplates(),
    repo.getSettings(),
  ]);
  const sent = campaigns.reduce((sum, c) => sum + c.sentCount, 0);
  const failed = campaigns.reduce((sum, c) => sum + c.failedCount, 0);
  const optedOut = patients.items.filter((p) => p.unsubscribed).length;
  const latest = campaigns[0];

  return (
    <div>
      <PageHeader
        title={dict.whatsapp.title}
        subtitle={dict.whatsapp.subtitle}
        actions={
          <>
            <a
              href="/api/patients/export"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-muted"
            >
              <Download className="size-4" /> {dict.whatsapp.exportPatients}
            </a>
            <CampaignBuilder
              patients={patients.items}
              templates={templates}
              defaultOpen={params.new === "1"}
            />
          </>
        }
      />

      {params.ok === "sent" ? <Alert tone="success" className="mb-4">{dict.appointments.reminderSent}</Alert> : null}
      {params.error === "recipients" ? <Alert tone="danger" className="mb-4">{dict.whatsapp.noRecipients}</Alert> : null}
      {params.error === "invalid" ? <Alert tone="danger" className="mb-4">{dict.common.error}</Alert> : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={dict.whatsapp.sentCount} value={num(sent, locale)} icon={<Send className="size-5" />} hint={`${campaigns.length} ${dict.whatsapp.campaigns}`} />
        <StatCard label={dict.whatsapp.failedCount} value={num(failed, locale)} icon={<AlertTriangle className="size-5" />} tone="rose" hint={dict.whatsapp.analytics} />
        <StatCard label={dict.whatsapp.optOutCount} value={num(optedOut, locale)} icon={<Users className="size-5" />} tone="slate" hint={dict.whatsapp.unsubscribedNote} />
        <StatCard label={dict.whatsapp.channel} value={settings.provider === "demo" ? dict.settings.providerDemo : settings.provider} icon={<MessageCircle className="size-5" />} tone="blue" hint={`${settings.rateLimitSeconds}s`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>{dict.whatsapp.campaigns}</CardTitle>
              <p className="text-[11px] text-muted-foreground">{dict.whatsapp.stats}</p>
            </div>
            <Badge variant="primary">{campaigns.length}</Badge>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <thead>
                <tr>
                  <Th>{dict.whatsapp.campaignName}</Th>
                  <Th>{dict.whatsapp.channel}</Th>
                  <Th className="hidden md:table-cell">{dict.whatsapp.recipients}</Th>
                  <Th className="hidden sm:table-cell">{dict.whatsapp.sentCount}</Th>
                  <Th className="hidden sm:table-cell">{dict.whatsapp.failedCount}</Th>
                  <Th>{dict.common.status}</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {campaigns.map((campaign) => {
                  const progress = campaign.totalRecipients ? Math.round(((campaign.sentCount + campaign.failedCount) / campaign.totalRecipients) * 100) : 0;
                  return (
                    <Tr key={campaign.id}>
                      <Td>
                        <Link href={`/whatsapp/${campaign.id}`} className="text-xs font-bold text-slate-800 hover:text-teal-700">{campaign.name}</Link>
                        <p className="text-[10px] text-muted-foreground">{formatDate(campaign.createdAt, locale)}</p>
                      </Td>
                      <Td><Badge variant={campaign.channel === "CLOUD" ? "info" : "success"}>{campaign.channel === "CLOUD" ? dict.whatsapp.modeCloud : dict.whatsapp.modeWame}</Badge></Td>
                      <Td className="hidden md:table-cell">
                        <span className="text-xs">{campaign.totalRecipients}</span>
                        <Progress value={progress} className="mt-1 h-1 w-20" />
                      </Td>
                      <Td className="hidden text-xs text-emerald-700 sm:table-cell">{campaign.sentCount}</Td>
                      <Td className="hidden text-xs text-rose-600 sm:table-cell">{campaign.failedCount}</Td>
                      <Td>
                        <Badge variant={campaign.status === "COMPLETED" ? "success" : campaign.status === "SENDING" ? "info" : "outline"}>
                          {dict.whatsapp.campaignStatus[campaign.status]}
                        </Badge>
                      </Td>
                      <Td>
                        <Link href={`/whatsapp/${campaign.id}`} className="text-[10px] font-semibold text-teal-700 hover:underline">{dict.common.view}</Link>
                      </Td>
                    </Tr>
                  );
                })}
                {campaigns.length === 0 ? (
                  <Tr><Td colSpan={7} className="py-8 text-center text-xs text-muted-foreground">{dict.whatsapp.noCampaigns}</Td></Tr>
                ) : null}
              </tbody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>{dict.whatsapp.templates}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {templates.map((template) => (
                <div key={template.id} className="rounded-lg border border-border p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-slate-800">{locale === "ar" ? template.nameAr : template.nameEn}</p>
                    <Badge variant="outline">{template.category}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-muted-foreground">
                    {(locale === "ar" ? template.bodyAr : template.bodyEn).replace(/\n/g, " ")}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          {latest ? (
            <Card className="bg-gradient-to-br from-emerald-600 to-teal-800 text-white">
              <CardContent className="p-5">
                <Megaphone className="size-5 text-emerald-100" />
                <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-emerald-100/80">{dict.whatsapp.lastCampaign}</p>
                <p className="mt-1 text-sm font-extrabold">{latest.name}</p>
                <div className="mt-3 flex items-center justify-between text-[11px]">
                  <span>{latest.sentCount} {dict.whatsapp.sentCount}</span>
                  <span>{latest.failedCount} {dict.whatsapp.failedCount}</span>
                </div>
                <Progress value={latest.totalRecipients ? Math.round((latest.sentCount / latest.totalRecipients) * 100) : 0} className="mt-2 bg-white/20" barClassName="bg-white" />
                <Link href={`/whatsapp/${latest.id}`} className={cn("mt-3 inline-flex rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-semibold hover:bg-white/25")}>
                  {dict.whatsapp.viewCampaign}
                </Link>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
