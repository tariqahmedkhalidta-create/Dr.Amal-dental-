"use client";

import { useState } from "react";
import { Check, ExternalLink, MessageCircle, SkipForward } from "lucide-react";
import { useI18n } from "@/components/providers";
import { Badge, Button, Card, Progress } from "@/components/ui";
import { markMessageAction } from "@/app/actions";
import { waLink } from "@/lib/utils";
import type { MessageView } from "@/lib/types";

export function WhatsAppQueue({
  campaignId,
  messages,
  total,
  sent,
}: {
  campaignId: string;
  messages: MessageView[];
  total: number;
  sent: number;
}) {
  const { t } = useI18n();
  const [skipped, setSkipped] = useState(0);
  const index = Math.min(skipped, Math.max(0, messages.length - 1));
  const current = messages[index];
  const progress = total ? Math.round((sent / total) * 100) : 0;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-emerald-50/60 px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
          <MessageCircle className="size-4" /> {t("whatsapp.queue")}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">{sent} / {total}</Badge>
          <Badge variant="success">{t("whatsapp.clickToChat")}</Badge>
        </div>
      </div>
      <div className="p-4">
        <Progress value={progress} className="mb-4" barClassName="bg-emerald-500" />
        {!current ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check className="size-6" /></span>
            <p className="text-sm font-bold text-slate-800">{t("whatsapp.queue")} ✓</p>
            <p className="text-[11px] text-muted-foreground">{t("whatsapp.sentCount")}: {sent}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[10px] text-muted-foreground">{t("whatsapp.directNote")}</p>
            <div className="rounded-xl border border-border p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">{current.patientName}</p>
                  <p className="text-[11px] text-muted-foreground" dir="ltr">{current.phone}</p>
                </div>
                <Badge variant="outline">#{campaignId.slice(0, 6)}</Badge>
              </div>
              <p dir="auto" className="whitespace-pre-line rounded-lg bg-muted/40 p-3 text-start text-[11px] leading-relaxed text-slate-700">{current.body}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={waLink(current.phone, current.body)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <ExternalLink className="size-4" /> {t("whatsapp.openWhatsApp")}
              </a>
              <form action={markMessageAction}>
                <input type="hidden" name="messageId" value={current.id} />
                <input type="hidden" name="campaignId" value={campaignId} />
                <input type="hidden" name="status" value="SENT" />
                <Button type="submit" size="sm" variant="secondary"><Check className="size-3.5" /> {t("whatsapp.markSent")}</Button>
              </form>
              <form action={markMessageAction}>
                <input type="hidden" name="messageId" value={current.id} />
                <input type="hidden" name="campaignId" value={campaignId} />
                <input type="hidden" name="status" value="FAILED" />
                <Button type="submit" size="sm" variant="outline" className="text-rose-600">{t("whatsapp.markFailed")}</Button>
              </form>
              <Button type="button" size="sm" variant="ghost" onClick={() => setSkipped(index + 1)}>
                <SkipForward className="size-3.5" /> {t("whatsapp.nextMessage")}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground">{t("whatsapp.recipientsCount")}: {messages.length - index}</p>
          </div>
        )}
      </div>
    </Card>
  );
}
