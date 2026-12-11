"use server";

import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, getSessionUser, requireUser } from "@/lib/auth";
import { repo } from "@/lib/repo";
import { processCampaignQueue } from "@/lib/whatsapp";
import { isLocale } from "@/lib/i18n";
import { toE164 } from "@/lib/utils";
import type {
  AppointmentStatus,
  LabStatus,
  OrthoAppliance,
  OrthoCaseStatus,
  OrthoPhotoPhase,
  OrthoPhotoView,
  OrthoVisitAction,
} from "@/lib/types";

function str(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function int(formData: FormData, key: string, fallback = 0) {
  const value = Number(formData.get(key));
  return Number.isFinite(value) ? Math.trunc(value) : fallback;
}

export async function loginAction(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const user = await repo.authenticate(email, password);
  if (!user) {
    redirect(`/login?error=1&email=${encodeURIComponent(email)}`);
  }
  await createSession(user);
  const locale = user.preferredLocale === "en" ? "en" : "ar";
  (await cookies()).set("locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  await repo.updateUserLocale(user.id, locale);
  redirect("/dashboard");
}

export async function logoutAction() {
  await destroySession();
  redirect("/login");
}

export async function setPreferredLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set("locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const user = await getSessionUser();
  if (user) await repo.updateUserLocale(user.id, locale);
  revalidatePath("/", "layout");
}

export async function addPatientAction(formData: FormData) {
  await requireUser();
  const name = str(formData, "name");
  if (name.length < 2) redirect("/patients?error=name");
  const phone = toE164(str(formData, "phone"));
  if (!phone) redirect("/patients?error=phone");
  const result = await repo.addPatient({ name, phone, preferredLocale: "ar" });
  if (!result.ok) redirect("/patients?error=duplicate");
  revalidatePath("/patients");
  revalidatePath("/dashboard");
  redirect(`/patients/${result.id}`);
}

export async function importPatientsAction(formData: FormData) {
  await requireUser();
  const file = formData.get("file");
  let text = str(formData, "text");
  if (file instanceof File && file.size > 0) text = await file.text();
  if (!text) redirect("/patients?error=empty");

  const rows: { name: string; phone: string }[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells = line.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"').trim()) ?? [];
    if (cells.length < 2) continue;
    const [name, rawPhone] = cells;
    if (!name || name.toLowerCase() === "name") continue;
    const phone = toE164(rawPhone);
    if (!phone) continue;
    rows.push({ name, phone });
  }
  const count = await repo.importPatients(rows);
  revalidatePath("/patients");
  redirect(`/patients?ok=imported&count=${count}`);
}

export async function createAppointmentAction(formData: FormData) {
  const user = await requireUser();
  if (!["ADMIN", "RECEPTIONIST", "DENTIST"].includes(user.role)) redirect("/appointments?error=denied");
  const parsed = z
    .object({
      patientId: z.string().min(1),
      serviceId: z.string().optional(),
      date: z.string().min(8),
      time: z.string().min(4),
      duration: z.coerce.number().min(15).max(240),
      dentistId: z.string().optional(),
      chair: z.coerce.number().min(1).max(10),
      notes: z.string().optional(),
    })
    .safeParse({
      patientId: str(formData, "patientId"),
      serviceId: str(formData, "serviceId"),
      date: str(formData, "date"),
      time: str(formData, "time"),
      duration: str(formData, "duration") || "45",
      dentistId: str(formData, "dentistId"),
      chair: str(formData, "chair") || "1",
      notes: str(formData, "notes"),
    });
  if (!parsed.success) redirect("/appointments?error=invalid");
  const services = await repo.getServices();
  const service = services.find((s) => s.id === parsed.data.serviceId);
  const start = new Date(`${parsed.data.date}T${parsed.data.time}:00`);
  if (Number.isNaN(start.getTime())) redirect("/appointments?error=invalid");
  const end = new Date(start.getTime() + parsed.data.duration * 60000);
  const result = await repo.createAppointment({
    patientId: parsed.data.patientId,
    dentistId: parsed.data.dentistId || undefined,
    chair: parsed.data.chair,
    start: start.toISOString(),
    end: end.toISOString(),
    reasonAr: service?.nameAr || "استشارة",
    reasonEn: service?.nameEn || "Consultation",
    notes: parsed.data.notes,
  });
  revalidatePath("/appointments");
  revalidatePath("/dashboard");
  if (!result.ok) redirect(`/appointments?date=${parsed.data.date}&error=${result.error}`);
  redirect(`/appointments?date=${parsed.data.date}&ok=created`);
}

export async function updateAppointmentStatusAction(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const status = str(formData, "status") as AppointmentStatus;
  const allowed: AppointmentStatus[] = ["SCHEDULED", "CONFIRMED", "ARRIVED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"];
  if (!allowed.includes(status)) return;
  await repo.setAppointmentStatus(id, status);
  revalidatePath("/appointments");
  revalidatePath("/dashboard");
}

export async function sendAppointmentReminderAction(formData: FormData) {
  await requireUser();
  const patientId = str(formData, "patientId");
  const patientName = str(formData, "patientName");
  const phone = str(formData, "phone");
  const date = str(formData, "date");
  const time = str(formData, "time");
  const templates = await repo.getTemplates();
  const template = templates.find((t) => t.key === "appointment_reminder");
  if (!template) return;
  const bodyAr = template.bodyAr.replace(/\{appointment_date\}/g, date).replace(/\{appointment_time\}/g, time);
  const bodyEn = template.bodyEn.replace(/\{appointment_date\}/g, date).replace(/\{appointment_time\}/g, time);
  const id = await repo.createCampaign({
    name: `Appointment reminder — ${patientName}`,
    channel: "WAME",
    audience: "MANUAL",
    templateKey: template.key,
    bodyAr,
    bodyEn,
    recipients: [{ patientId, patientName, phone, locale: "ar" }],
  });
  revalidatePath("/whatsapp");
  redirect(`/whatsapp/${id}?ok=sent&date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}`);
}

export async function saveToothAction(formData: FormData) {
  await requireUser();
  const patientId = str(formData, "patientId");
  const toothNo = int(formData, "toothNo");
  const condition = str(formData, "condition");
  if (!patientId || !toothNo || !condition) return;
  await repo.saveTooth(patientId, toothNo, condition, str(formData, "toothNotes"));
  revalidatePath(`/patients/${patientId}`);
}

export async function addNoteAction(formData: FormData) {
  const user = await requireUser();
  const patientId = str(formData, "patientId");
  const note = str(formData, "note");
  if (!patientId || !note) return;
  const tooth = int(formData, "toothNo");
  await repo.addNote(patientId, user.name, note, tooth || undefined, user.id);
  revalidatePath(`/patients/${patientId}`);
}

export async function uploadAttachmentAction(formData: FormData) {
  await requireUser();
  const patientId = str(formData, "patientId");
  const file = formData.get("file");
  if (!patientId || !(file instanceof File) || file.size === 0) return;
  if (file.size > 5 * 1024 * 1024) redirect(`/patients/${patientId}?tab=attachments&error=size`);
  if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
    redirect(`/patients/${patientId}?tab=attachments&error=type`);
  }
  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
  const name = `${crypto.randomUUID()}-${safeName}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  } catch {
    // Serverless hosts have a read-only filesystem. Do not fail the request.
    redirect(`/patients/${patientId}?tab=attachments&error=storage`);
  }
  await repo.addAttachment(patientId, { name: file.name, type: file.type, url: `/uploads/${name}` });
  revalidatePath(`/patients/${patientId}`);
  redirect(`/patients/${patientId}?tab=attachments&ok=upload`);
}

const orthoStatuses: OrthoCaseStatus[] = ["CONSULTATION", "ACTIVE", "RETENTION", "COMPLETED"];
const orthoAppliances: OrthoAppliance[] = ["METAL", "CERAMIC", "ALIGNERS", "EXPANDER", "RETAINER", "NONE"];
const orthoVisitActions: OrthoVisitAction[] = ["WIRE_CHANGE", "BRACKET_REBOND", "ALIGNER_TRAY", "RETAINER_CHECK", "OTHER"];
const orthoPhotoPhases: OrthoPhotoPhase[] = ["BEFORE", "IN_PROGRESS", "AFTER"];
const orthoPhotoKinds: OrthoPhotoView["kind"][] = ["PANORAMIC", "CEPHALOMETRIC", "INTRAORAL", "PHOTO"];

export async function saveOrthoCaseAction(formData: FormData) {
  const user = await requireUser();
  if (!["ADMIN", "RECEPTIONIST", "DENTIST"].includes(user.role)) return;
  const patientId = str(formData, "patientId");
  if (!patientId) return;
  const status = str(formData, "status") as OrthoCaseStatus;
  const appliance = str(formData, "appliance") as OrthoAppliance;
  const nextAdjustment = str(formData, "nextAdjustment");
  const startedAt = str(formData, "startedAt");
  await repo.saveOrthoCase({
    patientId,
    status: orthoStatuses.includes(status) ? status : "CONSULTATION",
    appliance: orthoAppliances.includes(appliance) ? appliance : "METAL",
    totalFee: Math.max(0, int(formData, "totalFee")),
    downPayment: Math.max(0, int(formData, "downPayment")),
    installmentCount: Math.max(0, int(formData, "installmentCount")),
    installmentAmount: Math.max(0, int(formData, "installmentAmount")),
    alignerTray: int(formData, "alignerTray") || null,
    alignerTotal: int(formData, "alignerTotal") || null,
    nextAdjustment: nextAdjustment ? `${nextAdjustment}T09:00:00` : null,
    startedAt: startedAt ? `${startedAt}T09:00:00` : null,
    notes: str(formData, "notes"),
  });
  revalidatePath(`/patients/${patientId}`);
  revalidatePath("/billing");
  revalidatePath("/dashboard");
}

export async function addOrthoVisitAction(formData: FormData) {
  const user = await requireUser();
  if (!["ADMIN", "RECEPTIONIST", "DENTIST"].includes(user.role)) return;
  const caseId = str(formData, "caseId");
  const patientId = str(formData, "patientId");
  const action = str(formData, "action") as OrthoVisitAction;
  if (!caseId || !patientId) return;
  const visitDate = str(formData, "visitDate");
  await repo.addOrthoVisit(caseId, {
    action: orthoVisitActions.includes(action) ? action : "OTHER",
    detail: str(formData, "detail"),
    trayNumber: int(formData, "trayNumber") || null,
    totalTrays: int(formData, "totalTrays") || null,
    intervalWeeks: int(formData, "intervalWeeks") || null,
    notes: str(formData, "visitNotes"),
    authorName: user.name,
    visitDate: visitDate ? `${visitDate}T09:00:00` : new Date().toISOString(),
  });
  revalidatePath(`/patients/${patientId}`);
  revalidatePath("/billing");
  revalidatePath("/dashboard");
}

export async function uploadOrthoPhotoAction(formData: FormData) {
  await requireUser();
  const caseId = str(formData, "caseId");
  const patientId = str(formData, "patientId");
  const file = formData.get("file");
  if (!caseId || !patientId || !(file instanceof File) || file.size === 0) return;
  if (file.size > 5 * 1024 * 1024) redirect(`/patients/${patientId}?tab=ortho&error=size`);
  if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) {
    redirect(`/patients/${patientId}?tab=ortho&error=type`);
  }
  const phase = str(formData, "phase") as OrthoPhotoPhase;
  const kind = str(formData, "kind") as OrthoPhotoView["kind"];
  const safeName = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
  const name = `${crypto.randomUUID()}-${safeName}`;
  const dir = path.join(process.cwd(), "public", "uploads");
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  } catch {
    // Serverless hosts have a read-only filesystem. Do not fail the request.
    redirect(`/patients/${patientId}?tab=ortho&error=storage`);
  }
  await repo.addOrthoPhoto(caseId, {
    phase: orthoPhotoPhases.includes(phase) ? phase : "BEFORE",
    kind: orthoPhotoKinds.includes(kind) ? kind : "PHOTO",
    name: file.name,
    url: `/uploads/${name}`,
  });
  revalidatePath(`/patients/${patientId}`);
  redirect(`/patients/${patientId}?tab=ortho&ok=upload`);
}

export async function payOrthoInstallmentAction(formData: FormData) {
  await requireUser();
  const caseId = str(formData, "caseId");
  const patientId = str(formData, "patientId");
  if (!caseId) return;
  const invoiceId = await repo.payOrthoInstallment(caseId);
  revalidatePath("/billing");
  revalidatePath(`/patients/${patientId}`);
  revalidatePath("/dashboard");
  if (invoiceId) redirect(`/billing/${invoiceId}?ok=created`);
}

export async function updatePatientFlagsAction(formData: FormData) {
  await requireUser();
  const patientId = str(formData, "patientId");
  if (!patientId) return;
  const allergies = str(formData, "allergies")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const medicalFlags = str(formData, "medicalFlags")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const localeValue = str(formData, "preferredLocale");
  const data: Parameters<typeof repo.updatePatientFlags>[1] = {};
  if (formData.has("allergies")) data.allergies = allergies;
  if (formData.has("medicalFlags")) data.medicalFlags = medicalFlags;
  if (formData.has("unsubscribed")) data.unsubscribed = formData.get("unsubscribed") === "on";
  if (formData.has("preferredLocale") && isLocale(localeValue)) data.preferredLocale = localeValue;
  if (formData.has("address")) data.address = str(formData, "address");
  if (formData.has("notes")) data.notes = str(formData, "notes");
  await repo.updatePatientFlags(patientId, data);
  revalidatePath(`/patients/${patientId}`);
}

export async function addPaymentAction(formData: FormData) {
  const user = await requireUser();
  if (!["ADMIN", "RECEPTIONIST", "ACCOUNTANT"].includes(user.role)) redirect("/billing?error=denied");
  const invoiceId = str(formData, "invoiceId");
  const amount = int(formData, "amount");
  if (!invoiceId || amount <= 0) redirect(`/billing?error=payment`);
  const ok = await repo.addPayment(invoiceId, amount, str(formData, "method") || "CASH", str(formData, "reference"));
  revalidatePath("/billing");
  revalidatePath(`/billing/${invoiceId}`);
  revalidatePath("/dashboard");
  if (!ok) redirect(`/billing/${invoiceId}?error=payment`);
  redirect(`/billing/${invoiceId}?ok=paid`);
}

export async function createInvoiceAction(formData: FormData) {
  await requireUser();
  const patientId = str(formData, "patientId");
  let items: unknown = [];
  try {
    items = JSON.parse(str(formData, "itemsJson") || "[]");
  } catch {
    items = [];
  }
  const itemSchema = z.array(
    z.object({ descAr: z.string().min(1), descEn: z.string().min(1), qty: z.coerce.number().min(1), price: z.coerce.number().min(0) }),
  );
  const parsed = itemSchema.safeParse(items);
  if (!patientId || !parsed.success || parsed.data.length === 0) redirect("/billing?error=invoice");
  const id = await repo.addInvoice({
    patientId,
    items: parsed.data,
    discount: Math.max(0, int(formData, "discount")),
    insuranceCovered: Math.max(0, int(formData, "insuranceCovered")),
    notes: str(formData, "notes"),
  });
  revalidatePath("/billing");
  revalidatePath("/dashboard");
  if (!id) redirect("/billing?error=invoice");
  redirect(`/billing/${id}?ok=created`);
}

export async function addServiceAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return;
  const nameAr = str(formData, "nameAr");
  const nameEn = str(formData, "nameEn");
  const price = int(formData, "price");
  if (!nameAr || !nameEn || price <= 0) return;
  await repo.addService({ nameAr, nameEn, category: str(formData, "category") || "General", price, code: str(formData, "code") || undefined });
  revalidatePath("/billing");
}

export async function setPlanStatusAction(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const status = str(formData, "status") as "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";
  if (!id || !["DRAFT", "ACTIVE", "COMPLETED", "CANCELLED"].includes(status)) return;
  await repo.setPlanStatus(id, status);
  revalidatePath("/billing");
  revalidatePath("/dashboard");
}

export async function createCampaignAction(formData: FormData) {
  await requireUser();
  const name = str(formData, "name");
  const bodyAr = str(formData, "bodyAr");
  const bodyEn = str(formData, "bodyEn");
  const channel = str(formData, "channel") === "CLOUD" ? "CLOUD" : "WAME";
  const audience = str(formData, "audience") || "ALL";
  const filterValue = str(formData, "filterValue");
  const templateKey = str(formData, "templateKey");
  if (!name || !bodyAr || !bodyEn) redirect("/whatsapp?error=invalid");

  let selectedIds: string[] = [];
  try {
    selectedIds = JSON.parse(str(formData, "recipientIds") || "[]");
  } catch {
    selectedIds = [];
  }

  const all = await repo.listPatients({ perPage: 2000 });
  let recipients = all.items.filter((p) => !p.unsubscribed);
  if (audience === "MANUAL") {
    recipients = recipients.filter((p) => selectedIds.includes(p.id));
  } else if (audience === "INACTIVE") {
    const months = Math.max(1, Number(filterValue) || 6);
    const cutoff = Date.now() - months * 30 * 86400000;
    recipients = recipients.filter((p) => !p.lastVisit || new Date(p.lastVisit).getTime() < cutoff);
  } else if (audience === "CATEGORY") {
    recipients = recipients.filter((p) => p.treatmentCategory === filterValue);
  }
  if (recipients.length === 0) redirect("/whatsapp?error=recipients");

  const id = await repo.createCampaign({
    name,
    channel,
    audience,
    filterValue: filterValue || undefined,
    templateKey: templateKey || undefined,
    bodyAr,
    bodyEn,
    recipients: recipients.map((p) => ({
      patientId: p.id,
      patientName: p.name,
      phone: p.phone,
      locale: p.preferredLocale,
    })),
  });
  revalidatePath("/whatsapp");
  redirect(`/whatsapp/${id}?ok=created`);
}

export async function markMessageAction(formData: FormData) {
  await requireUser();
  const id = str(formData, "messageId");
  const campaignId = str(formData, "campaignId");
  const status = str(formData, "status");
  if (!id) return;
  await repo.markMessage(id, status === "FAILED" ? "FAILED" : "SENT", status === "FAILED" ? "Marked by staff" : undefined);
  revalidatePath(`/whatsapp/${campaignId}`);
  revalidatePath("/whatsapp");
}

export async function processCloudQueueAction(formData: FormData) {
  const user = await requireUser();
  if (!["ADMIN", "RECEPTIONIST"].includes(user.role)) return;
  const campaignId = str(formData, "campaignId");
  if (!campaignId) return;
  const result = await processCampaignQueue(campaignId);
  revalidatePath(`/whatsapp/${campaignId}`);
  revalidatePath("/whatsapp");
  redirect(`/whatsapp/${campaignId}?processed=${result.processed}`);
}

export async function restockAction(formData: FormData) {
  const user = await requireUser();
  if (!["ADMIN", "RECEPTIONIST"].includes(user.role)) return;
  const id = str(formData, "id");
  const qty = int(formData, "qty");
  if (!id || qty <= 0) return;
  await repo.restock(id, qty);
  revalidatePath("/inventory");
}

export async function updateLabStatusAction(formData: FormData) {
  await requireUser();
  const id = str(formData, "id");
  const status = str(formData, "status") as LabStatus;
  if (!id || !["SENT", "IN_PROGRESS", "RECEIVED", "DELAYED"].includes(status)) return;
  await repo.updateLabStatus(id, status);
  revalidatePath("/inventory");
}

export async function createLabOrderAction(formData: FormData) {
  await requireUser();
  const patientId = str(formData, "patientId");
  const dueDate = str(formData, "dueDate");
  if (!patientId || !dueDate) return;
  await repo.createLabOrder({
    patientId,
    labName: str(formData, "labName") || "Riyadh Dental Lab",
    typeAr: str(formData, "typeAr") || "تاج زيركون",
    typeEn: str(formData, "typeEn") || "Zirconia crown",
    toothNo: int(formData, "toothNo") || undefined,
    dueDate: new Date(`${dueDate}T12:00:00`).toISOString(),
    cost: int(formData, "cost"),
    notes: str(formData, "notes"),
  });
  revalidatePath("/inventory");
}

export async function saveSettingsAction(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "ADMIN") return;
  const current = await repo.getSettings();
  const updates: Record<string, string | number> = {
    clinicNameAr: str(formData, "clinicNameAr"),
    clinicNameEn: str(formData, "clinicNameEn"),
    specialtyAr: str(formData, "specialtyAr"),
    specialtyEn: str(formData, "specialtyEn"),
    phone: str(formData, "phone"),
    addressAr: str(formData, "addressAr"),
    addressEn: str(formData, "addressEn"),
    vatNumber: str(formData, "vatNumber"),
    vatRate: Math.max(0, Math.min(100, int(formData, "vatRate", 15))),
    currency: str(formData, "currency") || "SAR",
    provider: str(formData, "provider") || "demo",
    rateLimitSeconds: Math.max(1, int(formData, "rateLimitSeconds", 8)),
    reminderHours: Math.max(1, int(formData, "reminderHours", 24)),
  };
  for (const key of ["waToken", "waPhoneId", "twilioSid", "twilioToken", "ultramsgInstance", "ultramsgToken"] as const) {
    const value = str(formData, key);
    if (value) updates[key] = value;
    else if (!current[key]) updates[key] = "";
  }
  await repo.saveSettings(updates as Parameters<typeof repo.saveSettings>[0]);
  revalidatePath("/settings", "layout");
  revalidatePath("/", "layout");
  redirect("/settings?ok=saved");
}

