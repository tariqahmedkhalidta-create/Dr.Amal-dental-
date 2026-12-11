import { Camera, FileText, Plus, Upload } from "lucide-react";
import { addOrthoVisitAction, payOrthoInstallmentAction, saveOrthoCaseAction, uploadOrthoPhotoAction } from "@/app/actions";
import {
  Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, Label, Progress, Select, Textarea,
} from "@/components/ui";
import { formatDate, money } from "@/lib/utils";
import type { Dict } from "@/lib/i18n-shared";
import type { Locale, OrthoCaseView, OrthoPhotoPhase } from "@/lib/types";

const phases: OrthoPhotoPhase[] = ["BEFORE", "IN_PROGRESS", "AFTER"];

export function OrthoPanel({
  patientId,
  ortho,
  locale,
  dict,
}: {
  patientId: string;
  ortho: OrthoCaseView | null;
  locale: Locale;
  dict: Dict;
}) {
  const t = dict.ortho;
  const paid = ortho ? Math.min(ortho.totalFee, ortho.downPayment + ortho.installmentsPaid * ortho.installmentAmount) : 0;
  const remaining = ortho ? Math.max(0, ortho.totalFee - paid) : 0;
  const packageProgress = ortho && ortho.totalFee ? Math.round((paid / ortho.totalFee) * 100) : 0;
  const canPay = Boolean(ortho && ortho.installmentCount > ortho.installmentsPaid && ortho.installmentAmount > 0);

  return (
    <div className="space-y-4">
      {!ortho ? (
        <Alert tone="warning">
          {t.noCase} {t.noCaseHint}
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>{t.caseFile}</CardTitle></CardHeader>
          <CardContent>
            <form action={saveOrthoCaseAction} className="space-y-4">
              <input type="hidden" name="patientId" value={patientId} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <Label htmlFor="ortho-status">{t.statusLabel}</Label>
                  <Select id="ortho-status" name="status" defaultValue={ortho?.status ?? "CONSULTATION"}>
                    {(["CONSULTATION", "ACTIVE", "RETENTION", "COMPLETED"] as const).map((value) => (
                      <option key={value} value={value}>{t.status[value]}</option>
                    ))}
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor="ortho-appliance">{t.appliance}</Label>
                  <Select id="ortho-appliance" name="appliance" defaultValue={ortho?.appliance ?? "METAL"}>
                    {(["METAL", "CERAMIC", "ALIGNERS", "EXPANDER", "RETAINER", "NONE"] as const).map((value) => (
                      <option key={value} value={value}>{t.appliances[value]}</option>
                    ))}
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor="ortho-started">{t.startedAt}</Label>
                  <Input id="ortho-started" name="startedAt" type="date" defaultValue={ortho?.startedAt?.slice(0, 10) ?? ""} dir="ltr" />
                </Field>
                <Field>
                  <Label htmlFor="ortho-next">{t.nextAdjustment}</Label>
                  <Input id="ortho-next" name="nextAdjustment" type="date" defaultValue={ortho?.nextAdjustment?.slice(0, 10) ?? ""} dir="ltr" />
                </Field>
                <Field>
                  <Label htmlFor="ortho-tray">{t.tray}</Label>
                  <Input id="ortho-tray" name="alignerTray" type="number" min={1} max={99} defaultValue={ortho?.alignerTray ?? ""} dir="ltr" />
                </Field>
                <Field>
                  <Label htmlFor="ortho-trays">{t.ofTrays}</Label>
                  <Input id="ortho-trays" name="alignerTotal" type="number" min={1} max={99} defaultValue={ortho?.alignerTotal ?? ""} dir="ltr" />
                </Field>
              </div>

              <div className="border-t border-border pt-3">
                <p className="mb-3 text-xs font-bold text-slate-800">{t.package}</p>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Field><Label htmlFor="ortho-total">{t.totalFee}</Label><Input id="ortho-total" name="totalFee" type="number" min={0} defaultValue={ortho?.totalFee ?? 8500} dir="ltr" /></Field>
                  <Field><Label htmlFor="ortho-down">{t.downPayment}</Label><Input id="ortho-down" name="downPayment" type="number" min={0} defaultValue={ortho?.downPayment ?? 2500} dir="ltr" /></Field>
                  <Field><Label htmlFor="ortho-count">{t.installmentCount}</Label><Input id="ortho-count" name="installmentCount" type="number" min={0} defaultValue={ortho?.installmentCount ?? 12} dir="ltr" /></Field>
                  <Field><Label htmlFor="ortho-amount">{t.installmentAmount}</Label><Input id="ortho-amount" name="installmentAmount" type="number" min={0} defaultValue={ortho?.installmentAmount ?? 500} dir="ltr" /></Field>
                </div>
              </div>

              <Field>
                <Label htmlFor="ortho-notes">{dict.common.notes}</Label>
                <Textarea id="ortho-notes" name="notes" rows={3} defaultValue={ortho?.notes ?? ""} />
              </Field>
              <Button type="submit">{t.saveCase}</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t.package}</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-xs">
            {ortho ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t.statusLabel}</span>
                  <Badge variant={ortho.status === "ACTIVE" ? "primary" : ortho.status === "RETENTION" ? "warning" : ortho.status === "COMPLETED" ? "success" : "info"}>
                    {t.status[ortho.status]}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t.appliance}</span>
                  <span className="font-semibold text-slate-800">{t.appliances[ortho.appliance]}</span>
                </div>
                {ortho.nextAdjustment ? (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{t.nextAdjustment}</span>
                    <span className="font-semibold text-slate-800">{formatDate(ortho.nextAdjustment, locale)}</span>
                  </div>
                ) : null}
                <div className="mt-2 space-y-1.5 rounded-lg bg-muted/40 p-3">
                  <div className="flex items-center justify-between"><span className="text-muted-foreground">{t.totalFee}</span><span className="font-bold text-slate-900">{money(ortho.totalFee, locale)}</span></div>
                  <div className="flex items-center justify-between"><span className="text-muted-foreground">{t.downPayment}</span><span className="font-semibold text-slate-800">{money(ortho.downPayment, locale)}</span></div>
                  <div className="flex items-center justify-between"><span className="text-muted-foreground">{t.installmentsPaid}</span><span className="font-semibold text-slate-800">{ortho.installmentsPaid} / {ortho.installmentCount}</span></div>
                  <div className="flex items-center justify-between"><span className="text-muted-foreground">{t.remaining}</span><span className="font-bold text-rose-600">{money(remaining, locale)}</span></div>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>{t.paidToDate}</span>
                    <span>{money(paid, locale)}</span>
                  </div>
                  <Progress value={packageProgress} />
                </div>
                {ortho.alignerTray && ortho.alignerTotal ? (
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>{t.trayProgress}</span>
                      <span dir="ltr">{ortho.alignerTray} / {ortho.alignerTotal}</span>
                    </div>
                    <Progress value={Math.min(100, Math.round((ortho.alignerTray / ortho.alignerTotal) * 100))} />
                  </div>
                ) : null}
                {canPay ? (
                  <form action={payOrthoInstallmentAction}>
                    <input type="hidden" name="caseId" value={ortho.id} />
                    <input type="hidden" name="patientId" value={patientId} />
                    <Button type="submit" variant="outline" className="w-full">{dict.billing.recordPayment} · {money(ortho.installmentAmount, locale)}</Button>
                  </form>
                ) : null}
              </>
            ) : (
              <EmptyState title={t.noCase} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>{t.visits}</CardTitle></CardHeader>
          <CardContent>
            <p className="mb-3 text-[10px] text-muted-foreground">{t.visitsHint}</p>
            {!ortho || ortho.visits.length === 0 ? (
              <EmptyState title={t.noVisits} />
            ) : (
              <div className="space-y-2">
                {ortho.visits.map((visit) => (
                  <div key={visit.id} className="rounded-lg border border-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="primary">{t.actions[visit.action]}</Badge>
                        {visit.trayNumber ? (
                          <Badge variant="outline" dir="ltr">{t.tray} {visit.trayNumber}{visit.totalTrays ? ` / ${visit.totalTrays}` : ""}</Badge>
                        ) : null}
                        {visit.intervalWeeks ? (
                          <Badge variant="outline">{visit.intervalWeeks} {t.weeks}</Badge>
                        ) : null}
                      </div>
                      <span className="text-[10px] text-muted-foreground">{formatDate(visit.visitDate, locale)}</span>
                    </div>
                    {visit.detail ? <p className="mt-1.5 text-[11px] font-medium text-slate-700">{visit.detail}</p> : null}
                    {visit.notes ? <p className="mt-1 text-[11px] text-muted-foreground">{visit.notes}</p> : null}
                    {visit.authorName ? <p className="mt-1 text-[10px] text-muted-foreground">{visit.authorName}</p> : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t.addVisit}</CardTitle></CardHeader>
          <CardContent>
            {ortho ? (
              <form action={addOrthoVisitAction} className="space-y-3">
                <input type="hidden" name="caseId" value={ortho.id} />
                <input type="hidden" name="patientId" value={patientId} />
                <Field>
                  <Label htmlFor="visit-action">{t.action}</Label>
                  <Select id="visit-action" name="action" defaultValue="WIRE_CHANGE">
                    {(["WIRE_CHANGE", "BRACKET_REBOND", "ALIGNER_TRAY", "RETAINER_CHECK", "OTHER"] as const).map((value) => (
                      <option key={value} value={value}>{t.actions[value]}</option>
                    ))}
                  </Select>
                </Field>
                <Field>
                  <Label htmlFor="visit-date">{t.visitDate}</Label>
                  <Input id="visit-date" name="visitDate" type="date" defaultValue={new Date().toISOString().slice(0, 10)} dir="ltr" />
                </Field>
                <Field>
                  <Label htmlFor="visit-detail">{t.detail}</Label>
                  <Input id="visit-detail" name="detail" placeholder={t.detailPlaceholder} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field>
                    <Label htmlFor="visit-tray">{t.tray}</Label>
                    <Input id="visit-tray" name="trayNumber" type="number" min={1} max={99} dir="ltr" />
                  </Field>
                  <Field>
                    <Label htmlFor="visit-weeks">{t.intervalWeeks}</Label>
                    <Input id="visit-weeks" name="intervalWeeks" type="number" min={1} max={52} dir="ltr" />
                  </Field>
                </div>
                <Field>
                  <Label htmlFor="visit-notes">{t.visitNotes}</Label>
                  <Textarea id="visit-notes" name="visitNotes" rows={2} />
                </Field>
                <Button type="submit" className="w-full"><Plus className="size-4" /> {t.addVisit}</Button>
              </form>
            ) : (
              <EmptyState title={t.noCaseHint} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>{t.photos}</CardTitle>
            <p className="text-[10px] text-muted-foreground">{t.photosHint}</p>
          </div>
        </CardHeader>
        <CardContent>
          {ortho ? (
            <div className="grid gap-4 md:grid-cols-3">
              {phases.map((phase) => {
                const items = ortho.photos.filter((photo) => photo.phase === phase);
                return (
                  <div key={phase} className="rounded-xl border border-border p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-800">{t.phases[phase]}</p>
                      <Badge variant="outline">{items.length}</Badge>
                    </div>
                    {items.length === 0 ? (
                      <p className="mb-2 text-[10px] text-muted-foreground">{t.noPhotos}</p>
                    ) : (
                      <div className="mb-2 grid grid-cols-2 gap-2">
                        {items.map((photo) => (
                          <a key={photo.id} href={photo.url} target="_blank" rel="noreferrer" className="group overflow-hidden rounded-lg border border-border hover:border-teal-300">
                            <div className="grid h-20 place-items-center bg-muted">
                              {photo.kind === "PHOTO" || photo.kind === "INTRAORAL" ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={photo.url} alt={photo.name} className="h-full w-full object-cover" />
                              ) : photo.url.startsWith("/uploads/") && /\.(jpe?g|png|webp)$/i.test(photo.url) ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={photo.url} alt={photo.name} className="h-full w-full object-cover" />
                              ) : (
                                <FileText className="size-6 text-muted-foreground" />
                              )}
                            </div>
                            <div className="p-1.5">
                              <p className="truncate text-[10px] font-semibold text-slate-700">{t.kinds[photo.kind]}</p>
                              <p className="truncate text-[9px] text-muted-foreground">{photo.name}</p>
                            </div>
                          </a>
                        ))}
                      </div>
                    )}
                    <form action={uploadOrthoPhotoAction} className="space-y-2">
                      <input type="hidden" name="caseId" value={ortho.id} />
                      <input type="hidden" name="patientId" value={patientId} />
                      <input type="hidden" name="phase" value={phase} />
                      <Select name="kind" defaultValue={phase === "BEFORE" ? "PANORAMIC" : "INTRAORAL"} aria-label={t.kind}>
                        {(["PANORAMIC", "CEPHALOMETRIC", "INTRAORAL", "PHOTO"] as const).map((value) => (
                          <option key={value} value={value}>{t.kinds[value]}</option>
                        ))}
                      </Select>
                      <input type="file" name="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="w-full text-[10px]" />
                      <Button type="submit" size="sm" variant="outline" className="w-full"><Upload className="size-3.5" /> {t.uploadPhoto}</Button>
                    </form>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState title={t.noCase} icon={<Camera className="size-7" />} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
