import { Database, KeyRound, ShieldCheck, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { dictionaries, getLocale } from "@/lib/i18n";
import { isDatabaseMode, repo } from "@/lib/repo";
import { saveSettingsAction } from "@/app/actions";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Label, PageHeader, Select, Table, Td, Th, Tr } from "@/components/ui";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const locale = await getLocale();
  const dict = dictionaries[locale];
  if (user.role !== "ADMIN") {
    return <Card className="p-8 text-center text-sm text-muted-foreground">{dict.common.notAuthorized}</Card>;
  }
  const [settings, users, db] = await Promise.all([repo.getSettings(), repo.getUsers(), isDatabaseMode()]);

  return (
    <div>
      <PageHeader title={dict.settings.title} subtitle={dict.settings.subtitle} />

      {params.ok === "saved" ? <Alert tone="success" className="mb-4">{dict.settings.saved}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle>{dict.settings.clinicInfo}</CardTitle></CardHeader>
            <CardContent>
              <form action={saveSettingsAction} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field><Label htmlFor="clinicNameAr">{dict.settings.clinicNameAr}</Label><Input id="clinicNameAr" name="clinicNameAr" defaultValue={settings.clinicNameAr} required /></Field>
                  <Field><Label htmlFor="clinicNameEn">{dict.settings.clinicNameEn}</Label><Input id="clinicNameEn" name="clinicNameEn" defaultValue={settings.clinicNameEn} dir="ltr" required /></Field>
                  <Field><Label htmlFor="specialtyAr">{dict.settings.specialtyAr}</Label><Input id="specialtyAr" name="specialtyAr" defaultValue={settings.specialtyAr} /></Field>
                  <Field><Label htmlFor="specialtyEn">{dict.settings.specialtyEn}</Label><Input id="specialtyEn" name="specialtyEn" defaultValue={settings.specialtyEn} dir="ltr" /></Field>
                  <Field><Label htmlFor="phone">{dict.settings.phone}</Label><Input id="phone" name="phone" defaultValue={settings.phone} dir="ltr" /></Field>
                  <Field><Label htmlFor="vatNumber">{dict.settings.vatNumber}</Label><Input id="vatNumber" name="vatNumber" defaultValue={settings.vatNumber} dir="ltr" /></Field>
                  <Field><Label htmlFor="addressAr">{dict.settings.addressAr}</Label><Input id="addressAr" name="addressAr" defaultValue={settings.addressAr} /></Field>
                  <Field><Label htmlFor="addressEn">{dict.settings.addressEn}</Label><Input id="addressEn" name="addressEn" defaultValue={settings.addressEn} dir="ltr" /></Field>
                  <Field><Label htmlFor="vatRate">{dict.settings.vatRate}</Label><Input id="vatRate" name="vatRate" type="number" min={0} max={100} defaultValue={settings.vatRate} /></Field>
                  <Field><Label htmlFor="currency">{dict.settings.currency}</Label><Input id="currency" name="currency" defaultValue={settings.currency} dir="ltr" /></Field>
                </div>

                <div className="mt-2 border-t border-border pt-4">
                  <p className="mb-3 flex items-center gap-1.5 text-xs font-bold text-slate-800"><KeyRound className="size-4" /> {dict.settings.whatsappConfig}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field>
                      <Label htmlFor="provider">{dict.settings.provider}</Label>
                      <Select id="provider" name="provider" defaultValue={settings.provider}>
                        <option value="demo">{dict.settings.providerDemo}</option>
                        <option value="cloud">{dict.settings.providerCloud}</option>
                        <option value="twilio">{dict.settings.providerTwilio}</option>
                        <option value="ultramsg">{dict.settings.providerUltramsg}</option>
                      </Select>
                    </Field>
                    <Field><Label htmlFor="rateLimitSeconds">{dict.settings.rateLimitSeconds}</Label><Input id="rateLimitSeconds" name="rateLimitSeconds" type="number" min={1} defaultValue={settings.rateLimitSeconds} /></Field>
                    <Field><Label htmlFor="waToken">{dict.settings.apiToken}</Label><Input id="waToken" name="waToken" placeholder={settings.waToken ? "••••••••" : ""} dir="ltr" autoComplete="off" /></Field>
                    <Field><Label htmlFor="waPhoneId">{dict.settings.phoneId}</Label><Input id="waPhoneId" name="waPhoneId" placeholder={settings.waPhoneId || "1234567890"} dir="ltr" /></Field>
                    <Field><Label htmlFor="twilioSid">{dict.settings.twilioSid}</Label><Input id="twilioSid" name="twilioSid" placeholder={settings.twilioSid || "AC..."} dir="ltr" /></Field>
                    <Field><Label htmlFor="twilioToken">{dict.settings.twilioToken}</Label><Input id="twilioToken" name="twilioToken" placeholder={settings.twilioToken ? "••••••••" : ""} dir="ltr" autoComplete="off" /></Field>
                    <Field><Label htmlFor="ultramsgInstance">{dict.settings.ultramsgInstance}</Label><Input id="ultramsgInstance" name="ultramsgInstance" placeholder={settings.ultramsgInstance || "instance123"} dir="ltr" /></Field>
                    <Field><Label htmlFor="ultramsgToken">{dict.settings.ultramsgToken}</Label><Input id="ultramsgToken" name="ultramsgToken" placeholder={settings.ultramsgToken ? "••••••••" : ""} dir="ltr" autoComplete="off" /></Field>
                    <Field><Label htmlFor="reminderHours">{dict.settings.reminderHours}</Label><Input id="reminderHours" name="reminderHours" type="number" min={1} defaultValue={settings.reminderHours} /></Field>
                  </div>
                  <p className="mt-2 text-[10px] text-muted-foreground">{dict.settings.credentialsHint}</p>
                  <p className="mt-1 text-[10px] text-muted-foreground" dir="ltr">Webhook: /api/whatsapp/webhook · WHATSAPP_VERIFY_TOKEN</p>
                </div>

                <Button type="submit">{dict.settings.saveSettings}</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{dict.settings.users}</CardTitle></CardHeader>
            <CardContent className="px-0">
              <Table>
                <thead><tr><Th>{dict.common.name}</Th><Th>{dict.common.email}</Th><Th>{dict.settings.role}</Th><Th>{dict.settings.preferredLocale}</Th></tr></thead>
                <tbody>
                  {users.map((member) => (
                    <Tr key={member.id}>
                      <Td className="text-xs font-semibold text-slate-800">{member.name}</Td>
                      <Td className="text-[11px] text-muted-foreground" dir="ltr">{member.email}</Td>
                      <Td><Badge variant="primary">{dict.roles[member.role]}</Badge></Td>
                      <Td className="text-[11px] text-muted-foreground">{member.preferredLocale === "ar" ? "العربية" : "English"}</Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>{dict.settings.integrations}</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground"><Database className="size-4" /> PostgreSQL</span>
                <Badge variant={db ? "success" : "warning"}>{db ? dict.settings.databaseConnected : dict.settings.demoMode}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">WhatsApp</span>
                <Badge variant="outline">{settings.provider}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{dict.settings.rateLimitSeconds}</span>
                <span className="font-bold">{settings.rateLimitSeconds}s</span>
              </div>
              {!db ? <Alert tone="warning">{dict.settings.demoModeNote}</Alert> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{dict.settings.security}</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-[11px] text-muted-foreground">
              <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-600" /> {dict.settings.securityHint}</p>
              <p className="flex items-start gap-2"><Users className="mt-0.5 size-4 shrink-0 text-teal-600" /> {dict.settings.users}: {users.length}</p>
              <p className="rounded-lg bg-muted/50 p-2">{dict.auth.secure}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{dict.settings.about}</CardTitle></CardHeader>
            <CardContent className="space-y-1 text-[11px] text-muted-foreground">
              <p className="font-semibold text-slate-700">{dict.common.appName}</p>
              <p className="font-semibold text-teal-700">{settings.specialtyAr} · {settings.specialtyEn}</p>
              <p>{dict.common.tagline}</p>
              <p>{dict.settings.version} 1.0 · Next.js · Prisma · PostgreSQL</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
