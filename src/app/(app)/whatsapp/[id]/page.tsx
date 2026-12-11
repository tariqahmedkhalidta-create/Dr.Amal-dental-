import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, MessageCircle, Send, Users, XCircle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { repo } from "@/lib/repo";
import { markMessageAction, processCloudQueueAction } from "@/app/actions";
import { MessageBadge } from "@/components/badges";
import { WhatsAppQueue } from "@/components/wa-queue";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Progress, StatCard, Table, Td, Th, Tr } from "@/components/ui";
import { formatDate, num, waLink } from "@/lib/utils";

export default async function CampaignPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; processed?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  if (!["ADMIN", "RECEPTIONIST"].includes(user.role)) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">{dict.common.notAuthorized}</Card>;
  }

  const data = await repo.getCampaign(id);
  if (!data) notFound();
  const { campaign, messages } = data;
  const queued = messages.filter((m) => m.status === "QUEUED");
  const sent = messages.filter((m) => m.status === "SENT" || m.status === "DELIVERED").length;
  const failed = messages.filter((m) => m.status === "FAILED").length;
  const delivered = messages.filter((m) => m.status === "DELIVERED").length;
  const progress = campaign.totalRecipients ? Math.round(((sent + failed) / campaign.totalRecipients) * 100) : 0;

  return (
    <div>
      <div className="mb-5">
        <Link href="/whatsapp" className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-slate-800">
          <ArrowLeft className="size-3.5 rtl:rotate-180" /> {dict.whatsapp.allCampaigns}
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900">{campaign.name}</h1>
              <Badge variant={campaign.channel === "CLOUD" ? "info" : "success"}>
                {campaign.channel === "CLOUD" ? dict.whatsapp.modeCloud : dict.whatsapp.modeWame}
              </Badge>
              <Badge variant={campaign.status === "COMPLETED" ? "success" : campaign.status === "SENDING" ? "info" : "outline"}>
                {dict.whatsapp.campaignStatus[campaign.status]}
              </Badge>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {formatDate(campaign.createdAt, locale, true)} · {dict.whatsapp.audience}: {campaign.audience}
              {campaign.filterValue ? ` (${campaign.filterValue})` : ""}
            </p>
          </div>
          {campaign.channel === "CLOUD" && queued.length > 0 ? (
            <form action={processCloudQueueAction}>
              <input type="hidden" name="campaignId" value={campaign.id} />
              <Button type="submit"><Send className="size-4" /> {dict.whatsapp.processCloud}</Button>
            </form>
          ) : null}
        </div>
      </div>

      {query.ok === "created" ? <Alert tone="success" className="mb-4">{dict.whatsapp.campaignCreated}</Alert> : null}
      {query.processed ? <Alert tone="info" className="mb-4">{query.processed} {dict.whatsapp.processed}</Alert> : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={dict.whatsapp.recipients} value={num(campaign.totalRecipients, locale)} icon={<Users className="size-5" />} />
        <StatCard label={dict.whatsapp.sentCount} value={num(sent, locale)} icon={<CheckCircle2 className="size-5" />} tone="teal" hint={`${delivered} ${dict.whatsapp.messageStatus.DELIVERED}`} />
        <StatCard label={dict.whatsapp.failedCount} value={num(failed, locale)} icon={<XCircle className="size-5" />} tone="rose" />
        <StatCard label={dict.whatsapp.messageStatus.QUEUED} value={num(queued.length, locale)} icon={<MessageCircle className="size-5" />} tone="amber" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {queued.length > 0 ? (
            <WhatsAppQueue campaignId={campaign.id} messages={queued} total={campaign.totalRecipients} sent={sent} />
          ) : (
            <Card><CardContent className="p-6"><EmptyState title={dict.whatsapp.queue} hint={dict.whatsapp.campaignCreated} icon={<CheckCircle2 className="size-7" />} /></CardContent></Card>
          )}

          <Card>
            <CardHeader><CardTitle>{dict.whatsapp.statusTitle}</CardTitle></CardHeader>
            <CardContent className="px-0">
              <Table>
                <thead>
                  <tr>
                    <Th>{dict.common.patient}</Th>
                    <Th className="hidden sm:table-cell">{dict.common.phone}</Th>
                    <Th>{dict.common.status}</Th>
                    <Th className="hidden md:table-cell">{dict.common.date}</Th>
                    <Th />
                  </tr>
                </thead>
                <tbody>
                  {messages.map((message) => (
                    <Tr key={message.id}>
                      <Td>
                        <p className="max-w-48 truncate text-xs font-semibold text-slate-800">{message.patientName}</p>
                        <p className="max-w-64 truncate text-[10px] text-muted-foreground">{message.body.replace(/\n/g, " ")}</p>
                      </Td>
                      <Td className="hidden text-[11px] text-muted-foreground sm:table-cell" dir="ltr">{message.phone}</Td>
                      <Td><MessageBadge status={message.status} label={dict.whatsapp.messageStatus[message.status]} /></Td>
                      <Td className="hidden text-[10px] text-muted-foreground md:table-cell">
                        {formatDate(message.sentAt || message.createdAt, locale, true)}
                        {message.error ? <span className="block text-rose-500">{message.error}</span> : null}
                      </Td>
                      <Td>
                        <div className="flex items-center justify-end gap-2">
                          <a href={waLink(message.phone, message.body)} target="_blank" rel="noreferrer" className="text-[10px] font-semibold text-emerald-700 hover:underline">
                            {dict.whatsapp.openWhatsApp}
                          </a>
                          {message.status === "QUEUED" ? (
                            <form action={markMessageAction}>
                              <input type="hidden" name="messageId" value={message.id} />
                              <input type="hidden" name="campaignId" value={campaign.id} />
                              <input type="hidden" name="status" value="SENT" />
                              <button type="submit" className="text-[10px] font-semibold text-slate-500 hover:text-teal-700">{dict.whatsapp.markSent}</button>
                            </form>
                          ) : null}
                        </div>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>{dict.whatsapp.stats}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Progress value={progress} />
              <div className="flex justify-between text-[11px]"><span className="text-muted-foreground">{dict.whatsapp.sentCount}</span><span className="font-bold">{sent} / {campaign.totalRecipients}</span></div>
              <div className="flex justify-between text-[11px]"><span className="text-muted-foreground">{dict.whatsapp.failedCount}</span><span className="font-bold text-rose-600">{failed}</span></div>
              <div className="flex justify-between text-[11px]"><span className="text-muted-foreground">{dict.whatsapp.optOutCount}</span><span className="font-bold">{num(0, locale)}</span></div>
              <p className="rounded-lg bg-muted/40 p-2 text-[10px] text-muted-foreground">{dict.whatsapp.unsubscribedNote}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{dict.whatsapp.messageAr} / {dict.whatsapp.messageEn}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <div className="rounded-lg border border-border p-2.5">
                <p className="mb-1 text-[9px] font-bold uppercase text-muted-foreground">العربية</p>
                <p className="whitespace-pre-line text-[10px] leading-relaxed text-slate-600" dir="rtl">{campaign.bodyAr}</p>
              </div>
              <div className="rounded-lg border border-border p-2.5">
                <p className="mb-1 text-[9px] font-bold uppercase text-muted-foreground">English</p>
                <p className="whitespace-pre-line text-[10px] leading-relaxed text-slate-600" dir="ltr">{campaign.bodyEn}</p>
              </div>
            </CardContent>
          </Card>

          {campaign.channel === "CLOUD" ? (
            <Alert tone="info">{dict.whatsapp.cloudHint}</Alert>
          ) : (
            <Alert tone="success">{dict.whatsapp.wameHint}</Alert>
          )}
        </div>
      </div>
    </div>
  );
}
