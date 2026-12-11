import "server-only";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { demo, demoAuthenticate, demoUsers } from "./demo-store";
import type {
  AppointmentView,
  CampaignView,
  InvoiceItem,
  InvoiceView,
  LabView,
  MessageView,
  OrthoAppliance,
  OrthoCaseStatus,
  OrthoCaseView,
  OrthoPhotoPhase,
  OrthoPhotoView,
  OrthoVisitAction,
  PatientDetailView,
  PatientView,
  PlanView,
  ServiceView,
  SettingsView,
  StockView,
  TemplateView,
  UserView,
} from "./types";
import type { Locale } from "./types";
import { addDays, isoDay, startOfDay } from "./utils";

const globalForPrisma = globalThis as unknown as { __amalPrisma?: PrismaClient };

function prisma(): PrismaClient {
  if (!globalForPrisma.__amalPrisma) {
    globalForPrisma.__amalPrisma = new PrismaClient({ log: ["error"] });
  }
  return globalForPrisma.__amalPrisma;
}

let dbState: boolean | undefined;
let warned = false;

async function dbReady() {
  if (dbState !== undefined) return dbState;
  if (!process.env.DATABASE_URL) {
    dbState = false;
    return false;
  }
  try {
    await prisma().$queryRaw`SELECT 1`;
    dbState = true;
  } catch {
    dbState = false;
    if (!warned) {
      console.warn("[repo] DATABASE_URL is set but PostgreSQL is unreachable. Using demo data.");
      warned = true;
    }
  }
  return dbState;
}

async function viaDb<T>(fn: (p: PrismaClient) => Promise<T>, fallback: () => Promise<T> | T): Promise<T> {
  if (await dbReady()) {
    try {
      return await fn(prisma());
    } catch (error) {
      if (!warned) {
        console.warn("[repo] Database query failed. Using demo data.", error);
        warned = true;
      }
    }
  }
  return await fallback();
}

export const isDatabaseMode = () => dbReady();

const iso = (d?: Date | null) => (d ? d.toISOString() : null);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapPatient = (p: any): PatientView => ({
  id: p.id,
  fileNo: p.fileNo,
  name: p.name,
  phone: p.phone,
  email: p.email,
  gender: p.gender,
  dob: p.dob,
  nationality: p.nationality,
  address: p.address,
  notes: p.notes,
  source: p.source,
  recordNo: p.recordNo,
  allergies: p.allergies ?? [],
  medicalFlags: p.medicalFlags ?? [],
  unsubscribed: p.unsubscribed,
  preferredLocale: p.preferredLocale === "en" ? "en" : "ar",
  treatmentCategory: p.treatmentCategory ?? null,
  lastVisit: iso(p.lastVisit),
  createdAt: iso(p.createdAt) ?? new Date().toISOString(),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapAppointment = (a: any): AppointmentView => ({
  id: a.id,
  patientId: a.patientId,
  patientName: a.patient?.name ?? a.patientName ?? "",
  patientPhone: a.patient?.phone ?? a.patientPhone ?? "",
  dentistId: a.dentistId,
  dentistName: a.dentist?.name ?? null,
  chair: a.chair,
  start: iso(a.start)!,
  end: iso(a.end)!,
  status: a.status,
  reasonAr: a.reasonAr,
  reasonEn: a.reasonEn,
  notes: a.notes,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapInvoice = (i: any): InvoiceView => ({
  id: i.id,
  number: i.number,
  patientId: i.patientId,
  patientName: i.patient?.name ?? "",
  date: iso(i.date)!,
  status: i.status,
  items: (i.items as InvoiceItem[]) ?? [],
  subtotal: i.subtotal,
  discount: i.discount,
  insuranceCovered: i.insuranceCovered,
  vat: i.vat,
  total: i.total,
  paid: i.paid,
  notes: i.notes,
  payments: (i.payments ?? []).map((p: { id: string; amount: number; method: string; reference?: string; date: Date }) => ({
    id: p.id,
    amount: p.amount,
    method: p.method,
    reference: p.reference,
    date: iso(p.date)!,
  })),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapPlan = (p: any): PlanView => ({
  id: p.id,
  patientId: p.patientId,
  patientName: p.patient?.name ?? "",
  titleAr: p.titleAr,
  titleEn: p.titleEn,
  status: p.status,
  total: p.total,
  discount: p.discount,
  items: (p.items as InvoiceItem[]) ?? [],
  phases: (p.phases as PlanView["phases"]) ?? [],
  notes: p.notes,
  createdAt: iso(p.createdAt)!,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapLab = (l: any): LabView => ({
  id: l.id,
  patientId: l.patientId,
  patientName: l.patient?.name ?? "",
  labName: l.labName,
  typeAr: l.typeAr,
  typeEn: l.typeEn,
  toothNo: l.toothNo,
  sentDate: iso(l.sentDate)!,
  dueDate: iso(l.dueDate)!,
  status: l.status,
  cost: l.cost,
  notes: l.notes,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapMessage = (m: any): MessageView => ({
  id: m.id,
  campaignId: m.campaignId,
  patientId: m.patientId,
  patientName: m.patientName,
  phone: m.phone,
  body: m.body,
  status: m.status,
  mode: m.mode,
  error: m.error,
  sentAt: iso(m.sentAt),
  createdAt: iso(m.createdAt)!,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapCampaign = (c: any): CampaignView => ({
  id: c.id,
  name: c.name,
  channel: c.channel,
  audience: c.audience,
  filterValue: c.filterValue,
  templateKey: c.templateKey,
  bodyAr: c.bodyAr,
  bodyEn: c.bodyEn,
  status: c.status,
  totalRecipients: c.totalRecipients,
  sentCount: c.sentCount,
  failedCount: c.failedCount,
  createdAt: iso(c.createdAt)!,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapStock = (s: any): StockView => ({
  id: s.id, nameAr: s.nameAr, nameEn: s.nameEn, sku: s.sku, category: s.category,
  quantity: s.quantity, minQuantity: s.minQuantity, unit: s.unit, cost: s.cost, supplier: s.supplier,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mapOrtho = (c: any): OrthoCaseView => ({
  id: c.id,
  patientId: c.patientId,
  patientName: c.patient?.name ?? c.patientName ?? "",
  status: c.status,
  appliance: c.appliance,
  totalFee: c.totalFee,
  downPayment: c.downPayment,
  installmentCount: c.installmentCount,
  installmentAmount: c.installmentAmount,
  installmentsPaid: c.installmentsPaid,
  alignerTray: c.alignerTray,
  alignerTotal: c.alignerTotal,
  nextAdjustment: iso(c.nextAdjustment),
  startedAt: iso(c.startedAt),
  notes: c.notes,
  visits: (c.visits ?? [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((v: any) => ({
      id: v.id,
      action: v.action,
      detail: v.detail,
      trayNumber: v.trayNumber,
      totalTrays: v.totalTrays,
      intervalWeeks: v.intervalWeeks,
      notes: v.notes,
      authorName: v.authorName,
      visitDate: iso(v.visitDate)!,
    }))
    .sort((a: OrthoCaseView["visits"][number], b: OrthoCaseView["visits"][number]) => b.visitDate.localeCompare(a.visitDate)),
  photos: (c.photos ?? [])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((ph: any) => ({ id: ph.id, phase: ph.phase, kind: ph.kind, name: ph.name, url: ph.url, createdAt: iso(ph.createdAt)! })),
  createdAt: iso(c.createdAt)!,
  updatedAt: iso(c.updatedAt)!,
});

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(hash, "hex");
  return target.length === candidate.length && crypto.timingSafeEqual(candidate, target);
}

export const repo = {
  async authenticate(email: string, password: string): Promise<UserView | null> {
    if (await dbReady()) {
      try {
        const user = await prisma().user.findUnique({ where: { email: email.toLowerCase() } });
        if (!user || !user.active || !verifyPassword(password, user.passwordHash)) return null;
        return {
          id: user.id, name: user.name, email: user.email, role: user.role,
          phone: user.phone, preferredLocale: user.preferredLocale === "en" ? "en" : "ar", active: user.active,
        };
      } catch {
        /* fall through to demo */
      }
    }
    return demoAuthenticate(email, password);
  },

  async getUser(id: string): Promise<UserView | null> {
    return viaDb(
      async (p) => {
        const user = await p.user.findUnique({ where: { id } });
        return user
          ? {
              id: user.id, name: user.name, email: user.email, role: user.role, phone: user.phone,
              preferredLocale: user.preferredLocale === "en" ? "en" : "ar", active: user.active,
            }
          : null;
      },
      async () => {
        const found = demoUsers.find((u) => u.id === id);
        if (!found) return null;
        const { password: _pw, ...view } = found;
        return view;
      },
    );
  },

  async getStats() {
    return viaDb(async (p) => {
      const todayStart = startOfDay(new Date());
      const tomorrow = addDays(todayStart, 1);
      const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
      const [todayAppts, invoicesToday, invoicesMonth, openInvoices, activePlans, newPatients, totalPatients, inactive, stock, labs, upcoming, weekPayments, orthoActive, orthoDue] = await Promise.all([
        p.appointment.findMany({ where: { start: { gte: todayStart, lt: tomorrow } }, include: { patient: true, dentist: true }, orderBy: { start: "asc" } }),
        p.payment.aggregate({ _sum: { amount: true }, where: { date: { gte: todayStart, lt: tomorrow } } }),
        p.payment.aggregate({ _sum: { amount: true }, where: { date: { gte: monthStart } } }),
        p.invoice.aggregate({ _sum: { total: true, paid: true }, where: { status: { in: ["UNPAID", "PARTIAL"] } } }),
        p.treatmentPlan.count({ where: { status: "ACTIVE" } }),
        p.patient.count({ where: { createdAt: { gte: monthStart } } }),
        p.patient.count(),
        p.patient.count({ where: { OR: [{ lastVisit: null }, { lastVisit: { lt: new Date(Date.now() - 182 * 86400000) } }] } }),
        p.inventoryItem.count(),
        p.labOrder.count({ where: { status: { not: "RECEIVED" }, dueDate: { lte: addDays(new Date(), 3) } } }),
        p.appointment.findMany({ where: { start: { gte: new Date() }, status: { in: ["SCHEDULED", "CONFIRMED"] } }, include: { patient: true, dentist: true }, orderBy: { start: "asc" }, take: 5 }),
        p.payment.findMany({ where: { date: { gte: addDays(todayStart, -6) } }, select: { date: true, amount: true } }),
        p.orthoCase.count({ where: { status: "ACTIVE" } }),
        p.orthoCase.count({ where: { status: { in: ["ACTIVE", "RETENTION"] }, nextAdjustment: { lte: addDays(new Date(), 7) } } }),
      ]);
      const lowStock = await p.$queryRaw<{ count: bigint }[]>`SELECT COUNT(*)::bigint as count FROM "InventoryItem" WHERE "quantity" <= "minQuantity"`;
      const unpaidInvoices = await p.invoice.count({ where: { status: { in: ["UNPAID", "PARTIAL"] } } });
      const statusCounts: Record<string, number> = {};
      for (const a of todayAppts) statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
      const weekly = Array.from({ length: 7 }, (_, i) => {
        const day = addDays(todayStart, i - 6);
        const next = addDays(day, 1);
        return {
          iso: isoDay(day),
          label: new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(day),
          amount: weekPayments.filter((w) => w.date >= day && w.date < next).reduce((s, w) => s + w.amount, 0),
        };
      });
      return {
        todayAppointments: todayAppts.length,
        confirmed: statusCounts.CONFIRMED || 0,
        waiting: statusCounts.ARRIVED || 0,
        inChair: statusCounts.IN_PROGRESS || 0,
        completed: statusCounts.COMPLETED || 0,
        noShow: statusCounts.NO_SHOW || 0,
        revenueToday: invoicesToday._sum.amount || 0,
        revenueMonth: invoicesMonth._sum.amount || 0,
        pendingBalance: Math.max(0, (openInvoices._sum.total || 0) - (openInvoices._sum.paid || 0)),
        activePlans,
        newPatients,
        inactivePatients: inactive,
        totalPatients,
        unpaidInvoices,
        lowStock: Number(lowStock[0]?.count ?? 0),
        dueLabs: labs,
        orthoActive,
        orthoDue,
        weekly,
        today: todayAppts.map(mapAppointment),
        upcoming: upcoming.map(mapAppointment),
        statusCounts,
      };
    }, () => demo.getStats());
  },

  async listPatients(opts: { q?: string; page?: number; perPage?: number; filter?: string } = {}) {
    return viaDb(async (p) => {
      const q = (opts.q || "").trim();
      const page = opts.page || 1;
      const perPage = opts.perPage || 20;
      const where: Record<string, unknown> = {};
      if (q) {
        where.OR = [
          { name: { contains: q, mode: "insensitive" } },
          { phone: { contains: q.replace(/[^\d+]/g, "") } },
          { fileNo: { contains: q.replace(/\D/g, "") } },
        ];
      }
      if (opts.filter === "unsubscribed") where.unsubscribed = true;
      const [items, total] = await Promise.all([
        p.patient.findMany({ where, orderBy: { fileNo: "asc" }, skip: (page - 1) * perPage, take: perPage }),
        p.patient.count({ where }),
      ]);
      let mapped = items.map(mapPatient);
      if (opts.filter === "alerts") {
        mapped = mapped.filter((x) => x.allergies.length || x.medicalFlags.length);
      }
      return { items: mapped, total: opts.filter === "alerts" ? mapped.length : total, page, perPage };
    }, () => demo.listPatients(opts));
  },

  async getPatient(id: string): Promise<PatientDetailView | null> {
    return viaDb(async (p) => {
      const patient = await p.patient.findUnique({
        where: { id },
        include: {
          teeth: true,
          orthoCase: { include: { visits: { orderBy: { visitDate: "desc" } }, photos: { orderBy: { createdAt: "desc" } } } },
          clinicalNotes: { include: { author: true }, orderBy: { createdAt: "desc" } },
          attachments: { orderBy: { createdAt: "desc" } },
          invoices: { include: { payments: true }, orderBy: { date: "desc" } },
          plans: { orderBy: { createdAt: "desc" } },
          appointments: { include: { patient: true, dentist: true }, orderBy: { start: "desc" } },
          messages: { orderBy: { createdAt: "desc" } },
        },
      });
      if (!patient) return null;
      const invoices = patient.invoices.map(mapInvoice);
      return {
        ...mapPatient(patient),
        ortho: patient.orthoCase ? mapOrtho({ ...patient.orthoCase, patient }) : null,
        teeth: patient.teeth.map((t) => ({ toothNo: t.toothNo, condition: t.condition, notes: t.notes })),
        clinicalNotes: patient.clinicalNotes.map((n) => ({
          id: n.id, note: n.note, toothNo: n.toothNo, authorName: n.author?.name ?? "—", createdAt: iso(n.createdAt)!,
        })),
        attachments: patient.attachments.map((a) => ({ id: a.id, name: a.name, type: a.type, url: a.url, createdAt: iso(a.createdAt)! })),
        invoices,
        plans: patient.plans.map((pl) => ({ ...mapPlan({ ...pl, patient }) })),
        appointments: patient.appointments.map(mapAppointment),
        messages: patient.messages.map(mapMessage),
        totals: {
          spent: invoices.reduce((s, i) => s + i.paid, 0),
          balance: invoices.reduce((s, i) => s + (i.total - i.paid), 0),
          visits: patient.appointments.filter((a) => a.status === "COMPLETED").length,
        },
      };
    }, () => demo.getPatient(id));
  },

  async getAppointments(from: Date, to: Date): Promise<AppointmentView[]> {
    return viaDb(
      async (p) => {
        const rows = await p.appointment.findMany({
          where: { start: { gte: from, lt: to } },
          include: { patient: true, dentist: true },
          orderBy: { start: "asc" },
        });
        return rows.map(mapAppointment);
      },
      () => demo.getAppointments(from, to),
    );
  },

  async getServices(): Promise<ServiceView[]> {
    return viaDb(async (p) => p.service.findMany({ where: { active: true }, orderBy: { category: "asc" } }), () => demo.getServices());
  },

  async getInvoices(q = ""): Promise<InvoiceView[]> {
    return viaDb(async (p) => {
      const rows = await p.invoice.findMany({
        where: q
          ? { OR: [{ number: { contains: q, mode: "insensitive" } }, { patient: { name: { contains: q, mode: "insensitive" } } }] }
          : {},
        include: { patient: true, payments: true },
        orderBy: { date: "desc" },
      });
      return rows.map(mapInvoice);
    }, () => demo.getInvoices(q));
  },

  async getInvoice(id: string): Promise<InvoiceView | null> {
    return viaDb(async (p) => {
      const row = await p.invoice.findUnique({ where: { id }, include: { patient: true, payments: true } });
      return row ? mapInvoice(row) : null;
    }, () => demo.getInvoice(id));
  },

  async getPlans(): Promise<PlanView[]> {
    return viaDb(async (p) => {
      const rows = await p.treatmentPlan.findMany({ include: { patient: true }, orderBy: { createdAt: "desc" } });
      return rows.map(mapPlan);
    }, () => demo.getPlans());
  },

  async getStock(): Promise<StockView[]> {
    return viaDb(async (p) => (await p.inventoryItem.findMany({ orderBy: { nameEn: "asc" } })).map(mapStock), () => demo.getStock());
  },

  async getLabs(): Promise<LabView[]> {
    return viaDb(async (p) => {
      const rows = await p.labOrder.findMany({ include: { patient: true }, orderBy: { dueDate: "asc" } });
      return rows.map(mapLab);
    }, () => demo.getLabs());
  },

  async getCampaigns(): Promise<CampaignView[]> {
    return viaDb(async (p) => (await p.whatsAppCampaign.findMany({ orderBy: { createdAt: "desc" } })).map(mapCampaign), () => demo.getCampaigns());
  },

  async getCampaign(id: string): Promise<{ campaign: CampaignView; messages: MessageView[] } | null> {
    return viaDb(async (p) => {
      const row = await p.whatsAppCampaign.findUnique({ where: { id }, include: { messages: true } });
      if (!row) return null;
      return { campaign: mapCampaign(row), messages: row.messages.map(mapMessage) };
    }, () => demo.getCampaign(id));
  },

  async getTemplates(): Promise<TemplateView[]> {
    return viaDb(async (p) => {
      const rows = await p.whatsAppTemplate.findMany({ where: { active: true }, orderBy: { category: "asc" } });
      return rows.map((t) => ({ id: t.id, key: t.key, category: t.category, nameAr: t.nameAr, nameEn: t.nameEn, bodyAr: t.bodyAr, bodyEn: t.bodyEn }));
    }, () => demo.getTemplates());
  },

  async getSettings(): Promise<SettingsView> {
    return viaDb(async (p) => {
      const settings = await p.clinicSettings.upsert({ where: { id: "default" }, update: {}, create: { id: "default" } });
      return settings;
    }, () => demo.getSettings());
  },

  async updateUserLocale(id: string, locale: Locale) {
    return viaDb(async (p) => {
      await p.user.update({ where: { id }, data: { preferredLocale: locale } });
    }, () => {
      const user = demoUsers.find((u) => u.id === id);
      if (user) user.preferredLocale = locale;
    });
  },

  async getUsers(): Promise<UserView[]> {
    return viaDb(async (p) => {
      const users = await p.user.findMany({ orderBy: { createdAt: "asc" } });
      return users.map((u) => ({
        id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone,
        preferredLocale: u.preferredLocale === "en" ? "en" : "ar", active: u.active,
      }));
    }, () => demo.getUsers());
  },

  async createAppointment(input: {
    patientId: string; dentistId?: string; chair: number; start: string; end: string;
    reasonAr?: string; reasonEn?: string; notes?: string;
  }) {
    return viaDb(async (p) => {
      const conflict = await p.appointment.count({
        where: {
          status: { notIn: ["CANCELLED", "NO_SHOW"] },
          start: { lt: new Date(input.end) },
          end: { gt: new Date(input.start) },
          OR: [{ chair: input.chair }, ...(input.dentistId ? [{ dentistId: input.dentistId }] : [])],
        },
      });
      if (conflict > 0) return { ok: false as const, error: "conflict" };
      await p.appointment.create({
        data: {
          id: crypto.randomUUID(),
          patientId: input.patientId,
          dentistId: input.dentistId || null,
          chair: input.chair,
          start: new Date(input.start),
          end: new Date(input.end),
          status: "SCHEDULED",
          reasonAr: input.reasonAr || null,
          reasonEn: input.reasonEn || null,
          notes: input.notes || null,
        },
      });
      return { ok: true as const };
    }, () => demo.createAppointment(input));
  },

  async setAppointmentStatus(id: string, status: AppointmentView["status"]) {
    return viaDb(async (p) => {
      await p.appointment.update({ where: { id }, data: { status } });
      if (status === "COMPLETED") {
        const appt = await p.appointment.findUnique({ where: { id } });
        if (appt) await p.patient.update({ where: { id: appt.patientId }, data: { lastVisit: new Date() } });
      }
    }, () => demo.setAppointmentStatus(id, status));
  },

  async saveTooth(patientId: string, toothNo: number, condition: string, notes?: string) {
    return viaDb(async (p) => {
      if (condition === "HEALTHY") {
        await p.toothRecord.deleteMany({ where: { patientId, toothNo } });
      } else {
        await p.toothRecord.upsert({
          where: { patientId_toothNo: { patientId, toothNo } },
          create: { id: crypto.randomUUID(), patientId, toothNo, condition: condition as never, notes: notes || null },
          update: { condition: condition as never, notes: notes || null },
        });
      }
    }, () => demo.saveTooth(patientId, toothNo, condition, notes));
  },

  async addNote(patientId: string, authorName: string, note: string, toothNo?: number, authorId?: string) {
    return viaDb(async (p) => {
      await p.clinicalNote.create({
        data: { id: crypto.randomUUID(), patientId, authorId: authorId || null, note, toothNo: toothNo || null },
      });
    }, () => demo.addNote(patientId, authorName, note, toothNo));
  },

  async addAttachment(patientId: string, attachment: { name: string; type: string; url: string }) {
    return viaDb(async (p) => {
      await p.attachment.create({ data: { id: crypto.randomUUID(), patientId, ...attachment } });
    }, () => demo.addAttachment(patientId, attachment));
  },

  async updatePatientFlags(id: string, data: { allergies?: string[]; medicalFlags?: string[]; unsubscribed?: boolean; preferredLocale?: Locale; address?: string; notes?: string }) {
    return viaDb(async (p) => {
      await p.patient.update({ where: { id }, data });
    }, () => demo.updatePatientFlags(id, data));
  },

  async addPayment(invoiceId: string, amount: number, method: string, reference?: string) {
    return viaDb(async (p) => {
      const invoice = await p.invoice.findUnique({ where: { id: invoiceId } });
      if (!invoice) return false;
      const paid = Math.min(invoice.total, invoice.paid + amount);
      const status = paid >= invoice.total ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID";
      await p.$transaction([
        p.payment.create({ data: { id: crypto.randomUUID(), invoiceId, amount, method, reference: reference || null } }),
        p.invoice.update({ where: { id: invoiceId }, data: { paid, status } }),
      ]);
      return true;
    }, () => demo.addPayment(invoiceId, amount, method, reference));
  },

  async addInvoice(input: { patientId: string; items: InvoiceItem[]; discount: number; insuranceCovered: number; notes?: string }) {
    return viaDb(async (p) => {
      const subtotal = input.items.reduce((s, i) => s + i.price * i.qty, 0);
      const settings = await p.clinicSettings.findUnique({ where: { id: "default" } });
      const vatRate = settings?.vatRate ?? 15;
      const vat = Math.max(0, Math.round((subtotal - input.discount - input.insuranceCovered) * (vatRate / 100)));
      const total = Math.max(0, subtotal - input.discount - input.insuranceCovered + vat);
      const id = crypto.randomUUID();
      await p.invoice.create({
        data: {
          id,
          number: `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
          patientId: input.patientId,
          status: "UNPAID",
          items: input.items as never,
          subtotal,
          discount: input.discount,
          insuranceCovered: input.insuranceCovered,
          vat,
          total,
          paid: 0,
          notes: input.notes || null,
        },
      });
      return id;
    }, () => demo.addInvoice(input));
  },

  async setPlanStatus(id: string, status: PlanView["status"]) {
    return viaDb(async (p) => {
      await p.treatmentPlan.update({ where: { id }, data: { status } });
    }, () => demo.setPlanStatus(id, status));
  },

  async createCampaign(input: {
    name: string; channel: "CLOUD" | "WAME"; audience: string; filterValue?: string;
    templateKey?: string; bodyAr: string; bodyEn: string;
    recipients: { patientId: string; patientName: string; phone: string; locale: Locale }[];
  }): Promise<string> {
    return viaDb(async (p) => {
      const settings = await p.clinicSettings.findUnique({ where: { id: "default" } });
      const clinicName = settings?.clinicNameAr ?? "عيادة الدكتورة أمل الأمير لطب الأسنان";
      const clinicPhone = settings?.phone ?? "+966500000000";
      const id = crypto.randomUUID();
      const build = (template: string, name: string) =>
        template
          .replace(/{patient_name}/g, name)
          .replace(/{clinic_name}/g, clinicName)
          .replace(/{clinic_phone}/g, clinicPhone);
      await p.whatsAppCampaign.create({
        data: {
          id,
          name: input.name,
          channel: input.channel,
          audience: input.audience,
          filterValue: input.filterValue || null,
          templateKey: input.templateKey || null,
          bodyAr: input.bodyAr,
          bodyEn: input.bodyEn,
          status: "DRAFT",
          totalRecipients: input.recipients.length,
          messages: {
            create: input.recipients.map((r) => ({
              id: crypto.randomUUID(),
              patientId: r.patientId,
              patientName: r.patientName,
              phone: r.phone,
              body: build(r.locale === "en" ? input.bodyEn : input.bodyAr, r.patientName),
              status: "QUEUED",
              mode: input.channel,
            })),
          },
        },
      });
      return id;
    }, () => demo.createCampaign(input));
  },

  async markMessage(id: string, status: "QUEUED" | "SENT" | "DELIVERED" | "FAILED", error?: string) {
    return viaDb(async (p) => {
      const message = await p.whatsAppMessage.update({
        where: { id },
        data: { status, error: error || null, sentAt: status === "SENT" || status === "DELIVERED" ? new Date() : null },
      });
      if (message.campaignId) {
        const [sent, failed, queued, total] = await Promise.all([
          p.whatsAppMessage.count({ where: { campaignId: message.campaignId, status: { in: ["SENT", "DELIVERED"] } } }),
          p.whatsAppMessage.count({ where: { campaignId: message.campaignId, status: "FAILED" } }),
          p.whatsAppMessage.count({ where: { campaignId: message.campaignId, status: "QUEUED" } }),
          p.whatsAppMessage.count({ where: { campaignId: message.campaignId } }),
        ]);
        await p.whatsAppCampaign.update({
          where: { id: message.campaignId },
          data: {
            sentCount: sent,
            failedCount: failed,
            status: queued === 0 && total > 0 ? "COMPLETED" : "SENDING",
          },
        });
      }
    }, () => demo.markMessage(id, status, error));
  },

  async setProviderMessageId(id: string, providerMessageId: string) {
    return viaDb(async (p) => {
      await p.whatsAppMessage.update({ where: { id }, data: { providerMessageId } });
    }, () => undefined);
  },

  async markByProviderId(providerMessageId: string, status: "SENT" | "DELIVERED" | "FAILED") {
    return viaDb(async (p) => {
      await p.whatsAppMessage.updateMany({
        where: { providerMessageId },
        data: { status, error: status === "FAILED" ? "Provider reported failure" : null },
      });
    }, () => undefined);
  },

  async getQueuedMessages(campaignId: string, limit = 25): Promise<MessageView[]> {
    return viaDb(async (p) => {
      const rows = await p.whatsAppMessage.findMany({ where: { campaignId, status: "QUEUED" }, take: limit, orderBy: { createdAt: "asc" } });
      return rows.map(mapMessage);
    }, () => demo.getQueuedMessages(campaignId, limit));
  },

  async getOrthoCases(): Promise<OrthoCaseView[]> {
    return viaDb(async (p) => {
      const rows = await p.orthoCase.findMany({
        include: {
          patient: true,
          visits: { orderBy: { visitDate: "desc" } },
          photos: { orderBy: { createdAt: "desc" } },
        },
        orderBy: { updatedAt: "desc" },
      });
      return rows.map(mapOrtho);
    }, () => demo.getOrthoCases());
  },

  async saveOrthoCase(input: {
    patientId: string; status: OrthoCaseStatus; appliance: OrthoAppliance;
    totalFee: number; downPayment: number; installmentCount: number; installmentAmount: number;
    alignerTray?: number | null; alignerTotal?: number | null; nextAdjustment?: string | null;
    startedAt?: string | null; notes?: string | null;
  }) {
    return viaDb(async (p) => {
      const data = {
        status: input.status,
        appliance: input.appliance,
        totalFee: input.totalFee,
        downPayment: input.downPayment,
        installmentCount: input.installmentCount,
        installmentAmount: input.installmentAmount,
        alignerTray: input.alignerTray ?? null,
        alignerTotal: input.alignerTotal ?? null,
        nextAdjustment: input.nextAdjustment ? new Date(input.nextAdjustment) : null,
        startedAt: input.startedAt ? new Date(input.startedAt) : null,
        notes: input.notes || null,
      };
      await p.orthoCase.upsert({
        where: { patientId: input.patientId },
        create: { id: crypto.randomUUID(), patientId: input.patientId, ...data },
        update: data,
      });
    }, () => demo.saveOrthoCase(input));
  },

  async addOrthoVisit(caseId: string, input: {
    action: OrthoVisitAction; detail?: string; trayNumber?: number | null; totalTrays?: number | null;
    intervalWeeks?: number | null; notes?: string | null; authorName?: string | null; visitDate: string;
  }) {
    return viaDb(async (p) => {
      await p.orthoVisit.create({
        data: {
          id: crypto.randomUUID(),
          caseId,
          action: input.action,
          detail: input.detail || null,
          trayNumber: input.trayNumber ?? null,
          totalTrays: input.totalTrays ?? null,
          intervalWeeks: input.intervalWeeks ?? null,
          notes: input.notes || null,
          authorName: input.authorName || null,
          visitDate: new Date(input.visitDate),
        },
      });
      const nextAdjustment = input.intervalWeeks
        ? new Date(new Date(input.visitDate).getTime() + input.intervalWeeks * 7 * 86400000)
        : undefined;
      await p.orthoCase.update({
        where: { id: caseId },
        data: {
          ...(input.action === "ALIGNER_TRAY" && input.trayNumber ? { alignerTray: input.trayNumber } : {}),
          ...(nextAdjustment ? { nextAdjustment } : {}),
        },
      });
    }, () => demo.addOrthoVisit(caseId, input));
  },

  async addOrthoPhoto(caseId: string, input: { phase: OrthoPhotoPhase; kind: OrthoPhotoView["kind"]; name: string; url: string }) {
    return viaDb(async (p) => {
      await p.orthoPhoto.create({ data: { id: crypto.randomUUID(), caseId, ...input } });
    }, () => demo.addOrthoPhoto(caseId, input));
  },

  async payOrthoInstallment(caseId: string): Promise<string | null> {
    return viaDb(async (p) => {
      const ortho = await p.orthoCase.findUnique({ where: { id: caseId } });
      if (!ortho || ortho.installmentsPaid >= ortho.installmentCount || ortho.installmentAmount <= 0) return null;
      const settings = await p.clinicSettings.findUnique({ where: { id: "default" } });
      const amount = ortho.installmentAmount;
      const vat = Math.round(amount * ((settings?.vatRate ?? 15) / 100));
      const id = crypto.randomUUID();
      await p.$transaction([
        p.invoice.create({
          data: {
            id,
            number: `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
            patientId: ortho.patientId,
            status: "UNPAID",
            items: [{ descAr: "قسط تقويم الأسنان", descEn: "Orthodontic installment", qty: 1, price: amount }] as never,
            subtotal: amount,
            vat,
            total: amount + vat,
            paid: 0,
            notes: `Ortho installment ${ortho.installmentsPaid + 1} of ${ortho.installmentCount}`,
          },
        }),
        p.orthoCase.update({ where: { id: caseId }, data: { installmentsPaid: { increment: 1 } } }),
      ]);
      return id;
    }, () => demo.payOrthoInstallment(caseId));
  },

  async saveSettings(updates: Partial<SettingsView>) {
    return viaDb(async (p) => {
      await p.clinicSettings.upsert({ where: { id: "default" }, update: updates, create: { id: "default", ...updates } });
    }, () => demo.saveSettings(updates));
  },

  async restock(id: string, qty: number) {
    return viaDb(async (p) => {
      await p.inventoryItem.update({ where: { id }, data: { quantity: { increment: qty } } });
    }, () => demo.restock(id, qty));
  },

  async updateLabStatus(id: string, status: LabView["status"]) {
    return viaDb(async (p) => {
      await p.labOrder.update({ where: { id }, data: { status } });
    }, () => demo.updateLabStatus(id, status));
  },

  async createLabOrder(input: { patientId: string; labName: string; typeAr: string; typeEn: string; toothNo?: number; dueDate: string; cost: number; notes?: string }) {
    return viaDb(async (p) => {
      await p.labOrder.create({
        data: {
          id: crypto.randomUUID(),
          patientId: input.patientId,
          labName: input.labName,
          typeAr: input.typeAr,
          typeEn: input.typeEn,
          toothNo: input.toothNo || null,
          dueDate: new Date(input.dueDate),
          cost: input.cost,
          notes: input.notes || null,
        },
      });
    }, () => demo.createLabOrder(input));
  },

  async addService(input: { nameAr: string; nameEn: string; category: string; price: number; code?: string }) {
    return viaDb(async (p) => {
      await p.service.create({
        data: {
          id: crypto.randomUUID(),
          code: input.code || `SVC-${Date.now().toString().slice(-5)}`,
          nameAr: input.nameAr,
          nameEn: input.nameEn,
          category: input.category,
          price: input.price,
        },
      });
    }, () => demo.addService(input));
  },

  async addPatient(input: { name: string; phone: string; preferredLocale: Locale }) {
    return viaDb(async (p) => {
      const existing = await p.patient.findFirst({
        where: { phone: input.phone, name: { equals: input.name, mode: "insensitive" } },
      });
      if (existing) return { ok: false as const, error: "duplicate" };
      const last = await p.patient.findFirst({ orderBy: { fileNo: "desc" } });
      const fileNo = String((last ? Number(last.fileNo) : 1000) + 1);
      const id = `p-${fileNo}`;
      await p.patient.create({
        data: {
          id, fileNo, name: input.name, phone: input.phone,
          preferredLocale: input.preferredLocale, source: "manual",
        },
      });
      return { ok: true as const, id };
    }, () => demo.addPatient(input));
  },

  async importPatients(rows: { name: string; phone: string }[], locale: Locale = "ar") {
    let count = 0;
    for (const row of rows) {
      const result = await repo.addPatient({ name: row.name, phone: row.phone, preferredLocale: locale });
      if (result.ok) count++;
    }
    return count;
  },
};

export { demoUsers } from "./demo-store";
