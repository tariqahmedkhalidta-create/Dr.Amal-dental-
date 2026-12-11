import "server-only";
import crypto from "node:crypto";
import rawPatients from "@/data/patients.json";
import type {
  AppointmentStatus,
  AppointmentView,
  CampaignView,
  ClinicalNoteView,
  InvoiceView,
  LabStatus,
  LabView,
  Locale,
  MessageMode,
  MessageStatus,
  MessageView,
  OrthoAppliance,
  OrthoCaseStatus,
  OrthoCaseView,
  OrthoPhotoPhase,
  OrthoPhotoView,
  OrthoVisitAction,
  OrthoVisitView,
  PatientDetailView,
  PatientListResult,
  PatientView,
  PlanView,
  ServiceView,
  SettingsView,
  StockView,
  TemplateView,
  UserView,
} from "./types";
import { addDays, isoDay, startOfDay } from "./utils";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
const iso = (value: number | Date) => new Date(value).toISOString();

type RawPatient = { name: string; phone: string; fileNo: string; source?: string; record?: string };

export const demoUsers: (UserView & { password: string })[] = [
  { id: "u-admin", name: "Dr. Amal Al-Amir", email: "amal@clinic.sa", role: "ADMIN", phone: "+966500000001", preferredLocale: "ar", active: true, password: "clinic123" },
  { id: "u-reception", name: "Sara Al-Qahtani", email: "reception@clinic.sa", role: "RECEPTIONIST", phone: "+966500000002", preferredLocale: "ar", active: true, password: "clinic123" },
  { id: "u-dentist", name: "Dr. Faisal Al-Harbi", email: "dentist@clinic.sa", role: "DENTIST", phone: "+966500000003", preferredLocale: "en", active: true, password: "clinic123" },
  { id: "u-accountant", name: "Noura Al-Otaibi", email: "accounting@clinic.sa", role: "ACCOUNTANT", phone: "+966500000004", preferredLocale: "ar", active: true, password: "clinic123" },
];

export const demoServices: ServiceView[] = ([
  ["s-ortho", "ORT", "تقويم الأسنان المعدني", "Fixed Metal Braces", "Orthodontics", 8500],
  ["s-ceramic", "ORC", "تقويم خزفي", "Ceramic Braces", "Orthodontics", 11000],
  ["s-aligner", "ALG", "تقويم شفاف", "Clear Aligners", "Orthodontics", 12000],
  ["s-retainer", "RTN", "مثبّت تقويم", "Orthodontic Retainer", "Orthodontics", 800],
  ["s-expander", "EXP", "موسّع فكي", "Palatal Expander", "Orthodontics", 2500],
  ["s-ortho-adjust", "ORA", "زيارة تعديل تقويم", "Ortho Adjustment Visit", "Orthodontics", 250],
  ["s-cleaning", "CLN", "تنظيف الأسنان", "Dental Cleaning", "Preventive", 250],
  ["s-whitening", "WHT", "تبييض الأسنان", "Teeth Whitening", "Cosmetic", 900],
  ["s-implant", "IMP", "زراعة الأسنان", "Dental Implant", "Surgery", 4500],
  ["s-veneer", "VNR", "فينير الأسنان", "Dental Veneers", "Cosmetic", 1600],
  ["s-rootcanal", "RCT", "علاج عصب", "Root Canal Treatment", "Endodontics", 1200],
  ["s-filling", "FIL", "حشوة تجميلية", "Composite Filling", "Restorative", 350],
  ["s-crown", "CRN", "تاج زيركون", "Zirconia Crown", "Prosthodontics", 1800],
  ["s-extraction", "EXT", "خلع سن", "Tooth Extraction", "Surgery", 300],
  ["s-checkup", "CHK", "فحص واستشارة", "Checkup & Consultation", "General", 150],
  ["s-xray", "XRY", "أشعة بانورامية", "Panoramic X-Ray", "Diagnostics", 200],
  ["s-pedo", "PED", "طب أسنان الأطفال", "Pediatric Dentistry", "Pediatric", 400],
  ["s-gum", "GUM", "علاج اللثة", "Gum Treatment", "Periodontics", 600],
] as [string, string, string, string, string, number][]).map(([id, code, nameAr, nameEn, category, price]) => ({
  id, code, nameAr, nameEn, category, price, vatRate: 15, active: true,
}));

export const demoTemplates: TemplateView[] = [
  {
    id: "t-whitening", key: "whitening_offer", category: "OFFER",
    nameAr: "عرض تبييض", nameEn: "Whitening Offer",
    bodyAr: "مرحباً {patient_name}،\nعرض خاص من {clinic_name}: جلسة تبييض أسنان احترافية بسعر 699 ر.س بدلاً من 900 ر.س. العرض ساري حتى نهاية الشهر.\nللحجز: {clinic_phone}",
    bodyEn: "Hello {patient_name},\nA special offer from {clinic_name}: professional teeth whitening for 699 SAR instead of 900 SAR. Valid until the end of the month.\nBook now: {clinic_phone}",
  },
  {
    id: "t-cleaning", key: "cleaning_offer", category: "OFFER",
    nameAr: "عرض تنظيف", nameEn: "Cleaning Offer",
    bodyAr: "أهلاً {patient_name}،\nحان وقت الفحص الدوري! جلسة تنظيف وتلميع بـ 199 ر.س في {clinic_name}.\nاحجز موعدك: {clinic_phone}",
    bodyEn: "Hi {patient_name},\nTime for your regular checkup! Cleaning and polishing for 199 SAR at {clinic_name}.\nBook your visit: {clinic_phone}",
  },
  {
    id: "t-ortho", key: "ortho_consult", category: "OFFER",
    nameAr: "استشارة تقويم", nameEn: "Ortho Consultation",
    bodyAr: "مرحباً {patient_name}،\nاستشارة تقويم الأسنان مجاناً هذا الأسبوع في {clinic_name}. نخطط ابتسامتك مع أفضل أطباء التقويم.\nاتصل بنا: {clinic_phone}",
    bodyEn: "Hello {patient_name},\nFree orthodontic consultation this week at {clinic_name}. Plan your smile with our specialists.\nCall us: {clinic_phone}",
  },
  {
    id: "t-aligner", key: "ortho_aligner_offer", category: "OFFER",
    nameAr: "عرض التقويم الشفاف", nameEn: "Clear Aligner Offer",
    bodyAr: "مرحباً {patient_name}،\nابتسامة أجمل بدون أقواس! باقة التقويم الشفاف في {clinic_name} تبدأ من 9,900 ر.س وتشمل الفحص والأشعة والخطط الرقمية.\nاحجز استشارتك: {clinic_phone}",
    bodyEn: "Hello {patient_name},\nA straighter smile without braces! Clear aligner packages at {clinic_name} start from 9,900 SAR and include scans, X-rays and a digital plan.\nBook your consultation: {clinic_phone}",
  },
  {
    id: "t-braces", key: "ortho_braces_offer", category: "OFFER",
    nameAr: "عرض التقويم المعدني", nameEn: "Braces Offer",
    bodyAr: "أهلاً {patient_name}،\nعرض خاص من {clinic_name}: تركيب تقويم الأسنان المعدني بـ 7,500 ر.س مع خطة دفع مريحة على 12 شهراً.\nللاستفسار: {clinic_phone}",
    bodyEn: "Hi {patient_name},\nSpecial offer from {clinic_name}: fixed metal braces for 7,500 SAR with a comfortable 12-month payment plan.\nCall us: {clinic_phone}",
  },
  {
    id: "t-ortho-adjust", key: "ortho_adjustment_reminder", category: "REMINDER",
    nameAr: "تذكير بتعديل التقويم", nameEn: "Adjustment Reminder",
    bodyAr: "مرحباً {patient_name}،\nموعد تعديل التقويم القادم في {clinic_name} يوم {appointment_date} الساعة {appointment_time}. ننتظرك لمتابعة خطتك.\nللإعادة جدولة: {clinic_phone}",
    bodyEn: "Hello {patient_name},\nYour next orthodontic adjustment at {clinic_name} is on {appointment_date} at {appointment_time}. We look forward to continuing your plan.\nTo reschedule: {clinic_phone}",
  },
  {
    id: "t-retainer", key: "ortho_retainer_reminder", category: "RECALL",
    nameAr: "تذكير المثبّت", nameEn: "Retainer Check Reminder",
    bodyAr: "مرحباً {patient_name}،\nحان موعد فحص المثبّت في {clinic_name} للحفاظ على نتيجة تقويمك. المتابعة المنتظمة تحمي ابتسامتك.\nللحجز: {clinic_phone}",
    bodyEn: "Hi {patient_name},\nIt is time for your retainer check at {clinic_name} to keep your orthodontic result. Regular follow-up protects your smile.\nBook: {clinic_phone}",
  },
  {
    id: "t-reminder", key: "appointment_reminder", category: "REMINDER",
    nameAr: "تذكير بموعد", nameEn: "Appointment Reminder",
    bodyAr: "تذكير: لديك موعد في {clinic_name} يوم {appointment_date} الساعة {appointment_time}.\nللتأكيد أو التعديل: {clinic_phone}",
    bodyEn: "Reminder: you have an appointment at {clinic_name} on {appointment_date} at {appointment_time}.\nTo confirm or reschedule: {clinic_phone}",
  },
  {
    id: "t-eid", key: "eid_greeting", category: "SEASONAL",
    nameAr: "تهنئة العيد", nameEn: "Eid Greeting",
    bodyAr: "كل عام وأنتم بخير {patient_name}! 🌙\nتهديكم {clinic_name} أطيب التهاني بمناسبة العيد.",
    bodyEn: "Eid Mubarak {patient_name}! 🌙\nWarm wishes from all of us at {clinic_name}.",
  },
  {
    id: "t-recall", key: "recall_six_months", category: "RECALL",
    nameAr: "فحص كل ٦ أشهر", nameEn: "Six-Month Recall",
    bodyAr: "مرحباً {patient_name}،\nمرت ٦ أشهر منذ زيارتك الأخيرة. ننصحك بفحص دوري في {clinic_name} للحفاظ على صحة ابتسامتك.\nللحجز: {clinic_phone}",
    bodyEn: "Hello {patient_name},\nIt has been 6 months since your last visit. We recommend a checkup at {clinic_name} to keep your smile healthy.\nBook: {clinic_phone}",
  },
];

const defaultSettings: SettingsView = {
  id: "default",
  clinicNameAr: "عيادة الدكتورة أمل الأمير لطب الأسنان",
  clinicNameEn: "Dr. Amal Al-Amir Dental Clinic",
  specialtyAr: "تقويم الأسنان",
  specialtyEn: "Orthodontics",
  phone: "+966500000000",
  addressAr: "الرياض، المملكة العربية السعودية",
  addressEn: "Riyadh, Saudi Arabia",
  vatNumber: "300000000000003",
  vatRate: 15,
  currency: "SAR",
  provider: "demo",
  waToken: "",
  waPhoneId: "",
  twilioSid: "",
  twilioToken: "",
  ultramsgInstance: "",
  ultramsgToken: "",
  rateLimitSeconds: 8,
  reminderHours: 24,
};

type DemoStore = {
  patients: PatientView[];
  services: ServiceView[];
  templates: TemplateView[];
  appointments: AppointmentView[];
  invoices: InvoiceView[];
  plans: PlanView[];
  teeth: Record<string, { toothNo: number; condition: string; notes?: string }[]>;
  orthoCases: OrthoCaseView[];
  notes: Record<string, ClinicalNoteView[]>;
  attachments: Record<string, { id: string; name: string; type: string; url: string; createdAt: string }[]>;
  messages: MessageView[];
  campaigns: CampaignView[];
  stock: StockView[];
  labs: LabView[];
  settings: SettingsView;
  invoiceSeq: number;
  patientSeq: number;
};

function build(): DemoStore {
  const raw = rawPatients as RawPatient[];
  const patients: PatientView[] = raw.map((p, i) => ({
    id: `p-${p.fileNo}`,
    fileNo: p.fileNo,
    name: p.name,
    phone: p.phone,
    email: null,
    gender: null,
    dob: null,
    nationality: "Saudi",
    address: null,
    notes: null,
    source: p.source || null,
    recordNo: p.record || null,
    allergies: i % 61 === 0 ? ["Penicillin"] : i % 97 === 0 ? ["Latex"] : [],
    medicalFlags: i % 43 === 0 ? ["Diabetes"] : i % 71 === 0 ? ["Hypertension"] : [],
    unsubscribed: i % 113 === 0,
    preferredLocale: i % 5 === 0 ? "en" : "ar",
    treatmentCategory: ["General", "Orthodontics", "Cosmetic", "Restorative", "Surgery"][i % 5],
    lastVisit: i % 9 === 0 ? null : iso(now - ((i % 360) + 2) * DAY),
    createdAt: iso(now - ((i % 520) + 20) * DAY),
  }));

  const users = demoUsers;
  const dentists = [users[0], users[2]];
  const reasons: [string, string][] = [
    ["فحص دوري", "Routine checkup"],
    ["تنظيف الأسنان", "Dental cleaning"],
    ["ألم في الضرس", "Tooth pain"],
    ["متابعة تقويم", "Ortho follow-up"],
    ["جلسة تبييض", "Whitening session"],
    ["تركيب تاج", "Crown fitting"],
  ];
  const statuses: AppointmentStatus[] = ["CONFIRMED", "ARRIVED", "IN_PROGRESS", "COMPLETED", "SCHEDULED", "NO_SHOW", "COMPLETED"];
  const appointments: AppointmentView[] = [];
  const base = startOfDay(new Date());
  for (let d = -6; d <= 8; d++) {
    const perDay = d === 0 ? 13 : d === 1 ? 10 : 8;
    for (let i = 0; i < perDay; i++) {
      const patient = patients[(Math.abs(d) * 17 + i * 3) % patients.length];
      const reason = reasons[i % reasons.length];
      const start = new Date(base);
      start.setDate(start.getDate() + d);
      start.setHours(9 + Math.floor(i * 0.8), i % 2 === 0 ? 0 : 30, 0, 0);
      const end = new Date(start.getTime() + 45 * 60000);
      let status: AppointmentStatus;
      if (d < 0) status = i === perDay - 1 ? "NO_SHOW" : "COMPLETED";
      else if (d === 0) status = statuses[i % statuses.length];
      else status = i % 4 === 0 ? "CONFIRMED" : "SCHEDULED";
      appointments.push({
        id: `a-${d + 7}-${i}`,
        patientId: patient.id,
        patientName: patient.name,
        patientPhone: patient.phone,
        dentistId: dentists[i % 2].id,
        dentistName: dentists[i % 2].name,
        chair: (i % 4) + 1,
        start: start.toISOString(),
        end: end.toISOString(),
        status,
        reasonAr: reason[0],
        reasonEn: reason[1],
        notes: null,
      });
    }
  }

  const invoices: InvoiceView[] = [];
  for (let i = 0; i < 34; i++) {
    const patient = patients[(i * 7) % patients.length];
    const s1 = demoServices[i % demoServices.length];
    const s2 = demoServices[(i + 4) % demoServices.length];
    const items = [
      { descAr: s1.nameAr, descEn: s1.nameEn, qty: 1, price: s1.price },
      { descAr: s2.nameAr, descEn: s2.nameEn, qty: 1, price: s2.price },
    ];
    const subtotal = s1.price + s2.price;
    const discount = i % 5 === 0 ? 100 : 0;
    const vat = Math.round((subtotal - discount) * 0.15);
    const total = subtotal - discount + vat;
    const paid = i % 4 === 0 ? total : i % 4 === 1 ? Math.round(total / 2) : 0;
    const date = iso(now - (i % 45) * DAY);
    invoices.push({
      id: `inv-${i + 1}`,
      number: `INV-2026-${1001 + i}`,
      patientId: patient.id,
      patientName: patient.name,
      date,
      status: paid >= total ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID",
      items,
      subtotal,
      discount,
      insuranceCovered: 0,
      vat,
      total,
      paid,
      notes: null,
      payments: paid > 0 ? [{ id: `pay-${i + 1}`, amount: paid, method: ["CASH", "CARD", "TRANSFER"][i % 3], date }] : [],
    });
  }

  const plans: PlanView[] = [];
  for (let i = 0; i < 18; i++) {
    const patient = patients[(i * 11 + 5) % patients.length];
    const total = [8500, 4500, 1200, 9600, 1800][i % 5];
    plans.push({
      id: `plan-${i + 1}`,
      patientId: patient.id,
      patientName: patient.name,
      titleAr: i % 2 === 0 ? "خطة تقويم الأسنان" : "خطة زراعة وتاج",
      titleEn: i % 2 === 0 ? "Orthodontic treatment plan" : "Implant & crown plan",
      status: i % 6 === 0 ? "COMPLETED" : i % 8 === 0 ? "DRAFT" : "ACTIVE",
      total,
      discount: i % 3 === 0 ? 500 : 0,
      items: [
        { descAr: "استشارة وفحص", descEn: "Consultation", qty: 1, price: 150 },
        { descAr: "جلسات العلاج", descEn: "Treatment sessions", qty: 4, price: Math.round((total - 150) / 4) },
      ],
      phases: [
        { nameAr: "المرحلة الأولى", nameEn: "Phase 1", amount: Math.round(total * 0.4), status: "PAID" },
        { nameAr: "المرحلة الثانية", nameEn: "Phase 2", amount: Math.round(total * 0.35), status: "ACTIVE" },
        { nameAr: "المرحلة الثالثة", nameEn: "Phase 3", amount: total - Math.round(total * 0.75), status: "PENDING" },
      ],
      notes: null,
      createdAt: iso(now - i * 3 * DAY),
    });
  }

  const orthoStatuses: OrthoCaseStatus[] = ["ACTIVE", "ACTIVE", "RETENTION", "CONSULTATION", "COMPLETED", "ACTIVE", "ACTIVE"];
  const orthoAppliances: OrthoAppliance[] = ["METAL", "ALIGNERS", "CERAMIC", "METAL", "ALIGNERS", "EXPANDER", "METAL"];
  const orthoCases: OrthoCaseView[] = [];
  for (let i = 0; i < 14; i++) {
    const patient = patients[(i * 37 + 11) % patients.length];
    const status = orthoStatuses[i % orthoStatuses.length];
    const appliance = orthoAppliances[i % orthoAppliances.length];
    const totalFee = [8500, 12000, 11000, 9900][i % 4];
    const downPayment = Math.round(totalFee * 0.3);
    const installmentCount = 12;
    const installmentAmount = Math.round((totalFee - downPayment) / installmentCount);
    const installmentsPaid = status === "COMPLETED" ? installmentCount : status === "CONSULTATION" ? 0 : 2 + (i % 5);
    const isAligner = appliance === "ALIGNERS";
    const visits: OrthoVisitView[] = [];
    if (status !== "CONSULTATION") {
      const visitCount = status === "COMPLETED" ? 6 : 2 + (i % 3);
      const actions: OrthoVisitAction[] = isAligner
        ? ["ALIGNER_TRAY", "ALIGNER_TRAY", "OTHER"]
        : ["WIRE_CHANGE", "BRACKET_REBOND", "OTHER"];
      for (let v = 0; v < visitCount; v++) {
        const tray = 4 + v * 2;
        visits.push({
          id: `ov-${i + 1}-${v + 1}`,
          action: actions[v % actions.length],
          detail: isAligner
            ? `Aligner tray ${tray} of 24 delivered`
            : ["Upper arch wire changed to 0.016 NiTi", "Lower bracket on 36 rebonded", "Elastics started, 3/16 medium"][v % 3],
          trayNumber: isAligner ? tray : null,
          totalTrays: isAligner ? 24 : null,
          intervalWeeks: 4 + (i % 3),
          notes: v === 0 ? "Good oral hygiene. No discomfort reported." : null,
          authorName: "Dr. Amal Al-Amir",
          visitDate: iso(now - (visitCount - v) * (28 + (i % 3) * 7) * DAY),
        });
      }
    }
    const photos: OrthoPhotoView[] = [];
    orthoCases.push({
      id: `ortho-${i + 1}`,
      patientId: patient.id,
      patientName: patient.name,
      status,
      appliance,
      totalFee,
      downPayment,
      installmentCount,
      installmentAmount,
      installmentsPaid,
      alignerTray: isAligner ? Math.min(24, 4 + visits.length * 2) : null,
      alignerTotal: isAligner ? 24 : null,
      nextAdjustment: status === "ACTIVE" ? iso(now + (3 + (i % 12)) * DAY) : status === "RETENTION" ? iso(now + 90 * DAY) : null,
      startedAt: status === "CONSULTATION" ? null : iso(now - (120 + i * 9) * DAY),
      notes: status === "CONSULTATION" ? "Consultation booked. Records and scans pending." : null,
      visits: visits.sort((a, b) => b.visitDate.localeCompare(a.visitDate)),
      photos,
      createdAt: iso(now - (150 + i * 9) * DAY),
      updatedAt: iso(now - (i + 1) * DAY),
    });
  }

  const teeth: DemoStore["teeth"] = {
    [patients[0].id]: [
      { toothNo: 16, condition: "CARIES" },
      { toothNo: 26, condition: "FILLING" },
      { toothNo: 36, condition: "ROOT_CANAL", notes: "RCT in progress" },
      { toothNo: 46, condition: "CROWN" },
      { toothNo: 11, condition: "FILLING" },
      { toothNo: 38, condition: "MISSING" },
      { toothNo: 48, condition: "IMPLANT" },
    ],
  };

  const notes: DemoStore["notes"] = {
    [patients[0].id]: [
      { id: "note-1", patientId: patients[0].id, authorName: "Dr. Amal Al-Amir", toothNo: 36, note: "Pulpitis diagnosed. Root canal started, temporary filling placed. Review in 10 days.", createdAt: iso(now - 2 * DAY) } as ClinicalNoteView,
      { id: "note-2", patientId: patients[0].id, authorName: "Dr. Faisal Al-Harbi", note: "Patient reports mild sensitivity to cold on the upper left side. Advised desensitizing toothpaste.", createdAt: iso(now - 9 * DAY) } as ClinicalNoteView,
    ],
  };

  const stock: StockView[] = [
    ["i-gloves", "قفازات فحص", "Examination Gloves", "GLV-100", "Consumables", 40, 80, "box", 28, "Riyadh Dental Supply"],
    ["i-masks", "كمامات طبية", "Surgical Masks", "MSK-50", "Consumables", 120, 60, "box", 19, "Riyadh Dental Supply"],
    ["i-composite", "كومبوزيت تجميلي A2", "Composite A2", "CMP-A2", "Restorative", 8, 12, "syringe", 145, "3M Gulf"],
    ["i-anesthetic", "إبر تخدير", "Local Anesthetic", "ANS-20", "Pharmacy", 25, 30, "box", 95, "Al-Nahdi Medical"],
    ["i-zirconia", "بلوكات زيركونيا", "Zirconia Blocks", "ZRC-98", "Lab", 6, 10, "pc", 320, "Dental Lab Co."],
    ["i-whitening", "جل تبييض", "Whitening Gel", "WHT-GEL", "Cosmetic", 3, 8, "kit", 260, "Ultradent"],
    ["i-ortho", "أقواس معدنية", "Metal Brackets", "ORT-BRK", "Orthodontics", 15, 10, "set", 180, "Ormco"],
    ["i-etch", "جل نقش", "Etching Gel", "ETC-37", "Restorative", 11, 6, "syringe", 55, "3M Gulf"],
    ["i-suture", "خيوط جراحية", "Suture Thread", "SUT-30", "Surgery", 20, 15, "box", 70, "Al-Nahdi Medical"],
    ["i-impression", "مادة طبعات", "Impression Material", "IMP-MAT", "Lab", 9, 12, "pack", 130, "Dental Lab Co."],
    ["i-bibs", "مرايل ورقية", "Paper Bibs", "BIB-500", "Consumables", 5, 10, "box", 45, "Riyadh Dental Supply"],
    ["i-suction", "أطراف شفط", "Suction Tips", "SUC-100", "Consumables", 60, 40, "bag", 35, "Riyadh Dental Supply"],
  ].map(([id, nameAr, nameEn, sku, category, quantity, minQuantity, unit, cost, supplier]) => ({
    id: String(id), nameAr: String(nameAr), nameEn: String(nameEn), sku: String(sku), category: String(category),
    quantity: Number(quantity), minQuantity: Number(minQuantity), unit: String(unit), cost: Number(cost), supplier: String(supplier),
  }));

  const labs: LabView[] = [];
  for (let i = 0; i < 9; i++) {
    const patient = patients[(i * 17 + 3) % patients.length];
    labs.push({
      id: `lab-${i + 1}`,
      patientId: patient.id,
      patientName: patient.name,
      labName: ["Riyadh Dental Lab", "Al-Faisal Prosthetics", "Smile Craft Lab"][i % 3],
      typeAr: ["تاج زيركون", "طقم أسنان", "تقويم شفاف"][i % 3],
      typeEn: ["Zirconia crown", "Denture", "Clear aligner"][i % 3],
      toothNo: 11 + (i % 8),
      sentDate: iso(now - (i + 2) * DAY),
      dueDate: iso(now + (i - 2) * DAY),
      status: (["SENT", "IN_PROGRESS", "RECEIVED", "DELAYED"] as LabStatus[])[i % 4],
      cost: [800, 1400, 2500][i % 3],
      notes: null,
    });
  }

  const messages: MessageView[] = [];
  const campaignMessages: MessageView[] = [];
  for (let i = 0; i < 40; i++) {
    const p = patients[i];
    const isEn = i % 5 === 0;
    const template = demoTemplates[0];
    const body = (isEn ? template.bodyEn : template.bodyAr)
      .replace(/{patient_name}/g, p.name)
      .replace(/{clinic_name}/g, defaultSettings.clinicNameAr)
      .replace(/{clinic_phone}/g, defaultSettings.phone);
    const msg: MessageView = {
      id: `msg-1-${i}`,
      campaignId: "camp-1",
      patientId: p.id,
      patientName: p.name,
      phone: p.phone,
      body,
      status: (i < 36 ? "SENT" : "FAILED") as MessageStatus,
      mode: "WAME",
      sentAt: i < 36 ? iso(now - DAY) : null,
      error: i >= 36 ? "Invalid WhatsApp number" : null,
      createdAt: iso(now - DAY),
    };
    campaignMessages.push(msg);
    messages.push(msg);
  }

  const campaigns: CampaignView[] = [
    {
      id: "camp-1",
      name: "عرض التبييض — يناير",
      channel: "WAME",
      audience: "ALL",
      filterValue: null,
      templateKey: "whitening_offer",
      bodyAr: demoTemplates[0].bodyAr,
      bodyEn: demoTemplates[0].bodyEn,
      status: "COMPLETED",
      totalRecipients: 40,
      sentCount: 36,
      failedCount: 4,
      createdAt: iso(now - DAY),
    },
    {
      id: "camp-2",
      name: "Recall — inactive 6 months",
      channel: "CLOUD",
      audience: "INACTIVE",
      filterValue: "6",
      templateKey: "recall_six_months",
      bodyAr: demoTemplates[9].bodyAr,
      bodyEn: demoTemplates[9].bodyEn,
      status: "DRAFT",
      totalRecipients: 0,
      sentCount: 0,
      failedCount: 0,
      createdAt: iso(now - 3 * DAY),
    },
  ];

  return {
    patients,
    services: demoServices,
    templates: demoTemplates,
    appointments,
    invoices,
    plans,
    teeth,
    orthoCases,
    notes,
    attachments: {},
    messages,
    campaigns,
    stock,
    labs,
    settings: defaultSettings,
    invoiceSeq: 1001 + invoices.length,
    patientSeq: Math.max(...patients.map((p) => Number(p.fileNo))) + 1,
  };
}

const globalStore = globalThis as unknown as { __amalDemoStore?: DemoStore };
function store(): DemoStore {
  if (!globalStore.__amalDemoStore) globalStore.__amalDemoStore = build();
  return globalStore.__amalDemoStore;
}
export const freshDemoStore = () => build();

export function demoAuthenticate(email: string, password: string): UserView | null {
  const user = demoUsers.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) return null;
  const { password: _pw, ...view } = user;
  return view;
}

export function demoPatients() {
  return store().patients;
}

function paginate<T>(items: T[], page: number, perPage: number) {
  const total = items.length;
  return { items: items.slice((page - 1) * perPage, page * perPage), total, page, perPage };
}

export const demo = {
  async listPatients(opts: { q?: string; page?: number; perPage?: number; filter?: string } = {}): Promise<PatientListResult> {
    const s = store();
    const q = (opts.q || "").trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    let items = [...s.patients];
    if (q) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.fileNo.includes(q) ||
          (digits.length > 0 && p.phone.replace(/\D/g, "").includes(digits)),
      );
    }
    if (opts.filter === "alerts") items = items.filter((p) => p.allergies.length > 0 || p.medicalFlags.length > 0);
    if (opts.filter === "unsubscribed") items = items.filter((p) => p.unsubscribed);
    items.sort((a, b) => Number(a.fileNo) - Number(b.fileNo));
    return paginate(items, opts.page || 1, opts.perPage || 20);
  },

  async getPatient(id: string): Promise<PatientDetailView | null> {
    const s = store();
    const p = s.patients.find((x) => x.id === id);
    if (!p) return null;
    const ortho = s.orthoCases.find((c) => c.patientId === id) || null;
    const invoices = s.invoices.filter((i) => i.patientId === id);
    const plans = s.plans.filter((i) => i.patientId === id);
    const appointments = s.appointments
      .filter((a) => a.patientId === id)
      .sort((a, b) => b.start.localeCompare(a.start));
    return {
      ...p,
      ortho,
      teeth: (s.teeth[id] || []) as PatientDetailView["teeth"],
      clinicalNotes: [...(s.notes[id] || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      attachments: s.attachments[id] || [],
      invoices,
      plans,
      appointments,
      messages: s.messages.filter((m) => m.patientId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      totals: {
        spent: invoices.reduce((sum, i) => sum + i.paid, 0),
        balance: invoices.reduce((sum, i) => sum + (i.total - i.paid), 0),
        visits: appointments.filter((a) => a.status === "COMPLETED").length,
      },
    };
  },

  async findPatientByPhoneOrName(name: string, phone: string) {
    return store().patients.find((p) => p.phone === phone && p.name.toLowerCase() === name.toLowerCase()) || null;
  },

  async getAppointments(from: Date, to: Date): Promise<AppointmentView[]> {
    return store()
      .appointments.filter((a) => {
        const start = new Date(a.start);
        return start >= from && start < to;
      })
      .sort((a, b) => a.start.localeCompare(b.start));
  },

  async getServices(): Promise<ServiceView[]> {
    return [...store().services];
  },

  async getInvoices(q = ""): Promise<InvoiceView[]> {
    const query = q.trim().toLowerCase();
    return [...store().invoices]
      .filter((i) => !query || i.number.toLowerCase().includes(query) || i.patientName.toLowerCase().includes(query))
      .sort((a, b) => b.date.localeCompare(a.date));
  },

  async getInvoice(id: string): Promise<InvoiceView | null> {
    return store().invoices.find((i) => i.id === id) || null;
  },

  async getPlans(): Promise<PlanView[]> {
    return [...store().plans].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getStock(): Promise<StockView[]> {
    return [...store().stock];
  },

  async getLabs(): Promise<LabView[]> {
    return [...store().labs].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  },

  async getCampaigns(): Promise<CampaignView[]> {
    return [...store().campaigns].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getCampaign(id: string): Promise<{ campaign: CampaignView; messages: MessageView[] } | null> {
    const s = store();
    const campaign = s.campaigns.find((c) => c.id === id);
    if (!campaign) return null;
    return { campaign, messages: s.messages.filter((m) => m.campaignId === id) };
  },

  async getTemplates(): Promise<TemplateView[]> {
    return [...store().templates];
  },

  async getSettings(): Promise<SettingsView> {
    return { ...store().settings };
  },

  async getUsers(): Promise<UserView[]> {
    return demoUsers.map(({ password: _pw, ...u }) => u);
  },

  async getStats() {
    const s = store();
    const todayStart = startOfDay(new Date());
    const tomorrow = addDays(todayStart, 1);
    const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
    const todayAppts = s.appointments.filter((a) => {
      const d = new Date(a.start);
      return d >= todayStart && d < tomorrow;
    });
    const statusCounts: Record<string, number> = {};
    for (const a of todayAppts) statusCounts[a.status] = (statusCounts[a.status] || 0) + 1;
    const revenueToday = s.invoices.filter((i) => new Date(i.date) >= todayStart).reduce((sum, i) => sum + i.paid, 0);
    const revenueMonth = s.invoices.filter((i) => new Date(i.date) >= monthStart).reduce((sum, i) => sum + i.paid, 0);
    const pendingBalance = s.invoices.reduce((sum, i) => sum + (i.total - i.paid), 0);
    const weekAgo = addDays(todayStart, -6);
    const inactive = s.patients.filter((p) => !p.lastVisit || new Date(p.lastVisit) < new Date(now - 182 * DAY)).length;
    const weekly = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(weekAgo, i);
      const next = addDays(day, 1);
      return {
        iso: isoDay(day),
        label: new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(day),
        amount: s.invoices
          .filter((inv) => new Date(inv.date) >= day && new Date(inv.date) < next)
          .reduce((sum, inv) => sum + inv.paid, 0),
      };
    });
    const upcoming = s.appointments
      .filter((a) => new Date(a.start) >= new Date() && ["SCHEDULED", "CONFIRMED"].includes(a.status))
      .sort((a, b) => a.start.localeCompare(b.start))
      .slice(0, 5);
    return {
      todayAppointments: todayAppts.length,
      confirmed: statusCounts.CONFIRMED || 0,
      waiting: statusCounts.ARRIVED || 0,
      inChair: statusCounts.IN_PROGRESS || 0,
      completed: statusCounts.COMPLETED || 0,
      noShow: statusCounts.NO_SHOW || 0,
      revenueToday,
      revenueMonth,
      pendingBalance,
      activePlans: s.plans.filter((p) => p.status === "ACTIVE").length,
      newPatients: s.patients.filter((p) => new Date(p.createdAt) >= monthStart).length,
      inactivePatients: inactive,
      totalPatients: s.patients.length,
      unpaidInvoices: s.invoices.filter((i) => i.status === "UNPAID" || i.status === "PARTIAL").length,
      lowStock: s.stock.filter((i) => i.quantity <= i.minQuantity).length,
      dueLabs: s.labs.filter((l) => new Date(l.dueDate) <= addDays(new Date(), 3) && l.status !== "RECEIVED").length,
      orthoActive: s.orthoCases.filter((c) => c.status === "ACTIVE").length,
      orthoDue: s.orthoCases.filter((c) => c.nextAdjustment && new Date(c.nextAdjustment) <= addDays(new Date(), 7) && (c.status === "ACTIVE" || c.status === "RETENTION")).length,
      weekly,
      today: todayAppts.sort((a, b) => a.start.localeCompare(b.start)),
      upcoming,
      statusCounts,
    };
  },

  async createAppointment(input: {
    patientId: string;
    dentistId?: string;
    chair: number;
    start: string;
    end: string;
    reasonAr?: string;
    reasonEn?: string;
    notes?: string;
  }): Promise<{ ok: boolean; error?: string }> {
    const s = store();
    const patient = s.patients.find((p) => p.id === input.patientId);
    if (!patient) return { ok: false, error: "patient" };
    const start = new Date(input.start);
    const end = new Date(input.end);
    const conflict = s.appointments.some(
      (a) =>
        a.status !== "CANCELLED" &&
        a.status !== "NO_SHOW" &&
        new Date(a.start) < end &&
        new Date(a.end) > start &&
        (a.chair === input.chair || (input.dentistId && a.dentistId === input.dentistId)),
    );
    if (conflict) return { ok: false, error: "conflict" };
    const dentist = demoUsers.find((u) => u.id === input.dentistId);
    s.appointments.push({
      id: crypto.randomUUID(),
      patientId: patient.id,
      patientName: patient.name,
      patientPhone: patient.phone,
      dentistId: input.dentistId || null,
      dentistName: dentist?.name || null,
      chair: input.chair,
      start: start.toISOString(),
      end: end.toISOString(),
      status: "SCHEDULED",
      reasonAr: input.reasonAr || null,
      reasonEn: input.reasonEn || null,
      notes: input.notes || null,
    });
    return { ok: true };
  },

  async setAppointmentStatus(id: string, status: AppointmentStatus) {
    const appt = store().appointments.find((a) => a.id === id);
    if (appt) appt.status = status;
  },

  async saveTooth(patientId: string, toothNo: number, condition: string, notes?: string) {
    const s = store();
    const list = s.teeth[patientId] || (s.teeth[patientId] = []);
    const existing = list.find((t) => t.toothNo === toothNo);
    if (condition === "HEALTHY") {
      s.teeth[patientId] = list.filter((t) => t.toothNo !== toothNo);
      return;
    }
    if (existing) {
      existing.condition = condition;
      existing.notes = notes;
    } else {
      list.push({ toothNo, condition, notes });
    }
  },

  async addNote(patientId: string, authorName: string, note: string, toothNo?: number) {
    const s = store();
    const list = s.notes[patientId] || (s.notes[patientId] = []);
    list.unshift({ id: crypto.randomUUID(), patientId, authorName, note, toothNo: toothNo || null, createdAt: new Date().toISOString() } as ClinicalNoteView);
  },

  async addAttachment(patientId: string, attachment: { name: string; type: string; url: string }) {
    const s = store();
    const list = s.attachments[patientId] || (s.attachments[patientId] = []);
    list.unshift({ id: crypto.randomUUID(), ...attachment, createdAt: new Date().toISOString() });
  },

  async updatePatientFlags(id: string, data: { allergies?: string[]; medicalFlags?: string[]; unsubscribed?: boolean; preferredLocale?: Locale; address?: string; notes?: string }) {
    const p = store().patients.find((x) => x.id === id);
    if (p) Object.assign(p, data);
  },

  async addPayment(invoiceId: string, amount: number, method: string, reference?: string) {
    const s = store();
    const invoice = s.invoices.find((i) => i.id === invoiceId);
    if (!invoice) return false;
    invoice.payments.push({ id: crypto.randomUUID(), amount, method, reference: reference || null, date: new Date().toISOString() });
    invoice.paid = Math.min(invoice.total, invoice.paid + amount);
    invoice.status = invoice.paid >= invoice.total ? "PAID" : invoice.paid > 0 ? "PARTIAL" : "UNPAID";
    return true;
  },

  async addInvoice(input: { patientId: string; items: InvoiceView["items"]; discount: number; insuranceCovered: number; notes?: string }) {
    const s = store();
    const patient = s.patients.find((p) => p.id === input.patientId);
    if (!patient) return null;
    const subtotal = input.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const vat = Math.max(0, Math.round((subtotal - input.discount - input.insuranceCovered) * (s.settings.vatRate / 100)));
    const total = Math.max(0, subtotal - input.discount - input.insuranceCovered + vat);
    s.invoiceSeq += 1;
    const invoice: InvoiceView = {
      id: crypto.randomUUID(),
      number: `INV-2026-${s.invoiceSeq}`,
      patientId: patient.id,
      patientName: patient.name,
      date: new Date().toISOString(),
      status: "UNPAID",
      items: input.items,
      subtotal,
      discount: input.discount,
      insuranceCovered: input.insuranceCovered,
      vat,
      total,
      paid: 0,
      notes: input.notes || null,
      payments: [],
    };
    s.invoices.unshift(invoice);
    return invoice.id;
  },

  async setPlanStatus(id: string, status: PlanView["status"]) {
    const plan = store().plans.find((p) => p.id === id);
    if (plan) plan.status = status;
  },

  async createCampaign(input: {
    name: string;
    channel: MessageMode;
    audience: string;
    filterValue?: string;
    templateKey?: string;
    bodyAr: string;
    bodyEn: string;
    recipients: { patientId: string; patientName: string; phone: string; locale: Locale }[];
  }): Promise<string> {
    const s = store();
    const id = crypto.randomUUID();
    const campaign: CampaignView = {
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
      sentCount: 0,
      failedCount: 0,
      createdAt: new Date().toISOString(),
    };
    for (const r of input.recipients) {
      const template = r.locale === "en" ? input.bodyEn : input.bodyAr;
      const body = template
        .replace(/{patient_name}/g, r.patientName)
        .replace(/{clinic_name}/g, s.settings.clinicNameAr)
        .replace(/{clinic_phone}/g, s.settings.phone);
      s.messages.push({
        id: crypto.randomUUID(),
        campaignId: id,
        patientId: r.patientId,
        patientName: r.patientName,
        phone: r.phone,
        body,
        status: "QUEUED",
        mode: input.channel,
        error: null,
        sentAt: null,
        createdAt: new Date().toISOString(),
      });
    }
    s.campaigns.unshift(campaign);
    return id;
  },

  async markMessage(id: string, status: MessageStatus, error?: string) {
    const s = store();
    const message = s.messages.find((m) => m.id === id);
    if (!message) return;
    message.status = status;
    message.error = error || null;
    message.sentAt = status === "SENT" || status === "DELIVERED" ? new Date().toISOString() : message.sentAt;
    if (message.campaignId) {
      const campaign = s.campaigns.find((c) => c.id === message.campaignId);
      if (campaign) {
        const all = s.messages.filter((m) => m.campaignId === campaign.id);
        campaign.sentCount = all.filter((m) => m.status === "SENT" || m.status === "DELIVERED").length;
        campaign.failedCount = all.filter((m) => m.status === "FAILED").length;
        const queued = all.filter((m) => m.status === "QUEUED").length;
        campaign.status = queued === 0 && all.length > 0 ? "COMPLETED" : all.length ? "SENDING" : "DRAFT";
      }
    }
  },

  async getQueuedMessages(campaignId: string, limit = 25) {
    return store().messages.filter((m) => m.campaignId === campaignId && m.status === "QUEUED").slice(0, limit);
  },

  async getOrthoCases(): Promise<OrthoCaseView[]> {
    const order: Record<string, number> = { ACTIVE: 0, RETENTION: 1, CONSULTATION: 2, COMPLETED: 3 };
    return [...store().orthoCases].sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));
  },

  async getOrthoCase(id: string): Promise<OrthoCaseView | null> {
    return store().orthoCases.find((c) => c.id === id) || null;
  },

  async saveOrthoCase(input: {
    patientId: string;
    status: OrthoCaseStatus;
    appliance: OrthoAppliance;
    totalFee: number;
    downPayment: number;
    installmentCount: number;
    installmentAmount: number;
    alignerTray?: number | null;
    alignerTotal?: number | null;
    nextAdjustment?: string | null;
    startedAt?: string | null;
    notes?: string | null;
  }) {
    const s = store();
    const patient = s.patients.find((p) => p.id === input.patientId);
    if (!patient) return;
    const existing = s.orthoCases.find((c) => c.patientId === input.patientId);
    if (existing) {
      Object.assign(existing, input, { updatedAt: new Date().toISOString(), patientName: patient.name });
      return;
    }
    s.orthoCases.unshift({
      id: crypto.randomUUID(),
      patientId: patient.id,
      patientName: patient.name,
      status: input.status,
      appliance: input.appliance,
      totalFee: input.totalFee,
      downPayment: input.downPayment,
      installmentCount: input.installmentCount,
      installmentAmount: input.installmentAmount,
      installmentsPaid: 0,
      alignerTray: input.alignerTray ?? null,
      alignerTotal: input.alignerTotal ?? null,
      nextAdjustment: input.nextAdjustment ?? null,
      startedAt: input.startedAt ?? null,
      notes: input.notes ?? null,
      visits: [],
      photos: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  },

  async addOrthoVisit(caseId: string, input: {
    action: OrthoVisitAction;
    detail?: string;
    trayNumber?: number | null;
    totalTrays?: number | null;
    intervalWeeks?: number | null;
    notes?: string | null;
    authorName?: string | null;
    visitDate: string;
  }) {
    const ortho = store().orthoCases.find((c) => c.id === caseId);
    if (!ortho) return;
    ortho.visits.unshift({
      id: crypto.randomUUID(),
      action: input.action,
      detail: input.detail ?? null,
      trayNumber: input.trayNumber ?? null,
      totalTrays: input.totalTrays ?? null,
      intervalWeeks: input.intervalWeeks ?? null,
      notes: input.notes ?? null,
      authorName: input.authorName ?? null,
      visitDate: input.visitDate,
    });
    if (input.action === "ALIGNER_TRAY" && input.trayNumber) ortho.alignerTray = input.trayNumber;
    if (input.intervalWeeks) ortho.nextAdjustment = iso(new Date(input.visitDate).getTime() + input.intervalWeeks * 7 * DAY);
    ortho.updatedAt = new Date().toISOString();
  },

  async addOrthoPhoto(caseId: string, input: { phase: OrthoPhotoPhase; kind: OrthoPhotoView["kind"]; name: string; url: string }) {
    const ortho = store().orthoCases.find((c) => c.id === caseId);
    if (!ortho) return;
    ortho.photos.unshift({ id: crypto.randomUUID(), phase: input.phase, kind: input.kind, name: input.name, url: input.url, createdAt: new Date().toISOString() });
  },

  async payOrthoInstallment(caseId: string): Promise<string | null> {
    const ortho = store().orthoCases.find((c) => c.id === caseId);
    if (!ortho || ortho.installmentsPaid >= ortho.installmentCount || ortho.installmentAmount <= 0) return null;
    const invoiceId = await demo.addInvoice({
      patientId: ortho.patientId,
      items: [{ descAr: "قسط تقويم الأسنان", descEn: "Orthodontic installment", qty: 1, price: ortho.installmentAmount }],
      discount: 0,
      insuranceCovered: 0,
      notes: `Ortho installment ${ortho.installmentsPaid + 1} of ${ortho.installmentCount}`,
    });
    if (!invoiceId) return null;
    ortho.installmentsPaid += 1;
    ortho.updatedAt = new Date().toISOString();
    return invoiceId;
  },

  async saveSettings(updates: Partial<SettingsView>) {
    Object.assign(store().settings, updates);
  },

  async restock(id: string, qty: number) {
    const item = store().stock.find((s) => s.id === id);
    if (item) item.quantity += qty;
  },

  async updateLabStatus(id: string, status: LabStatus) {
    const lab = store().labs.find((l) => l.id === id);
    if (lab) lab.status = status;
  },

  async createLabOrder(input: { patientId: string; labName: string; typeAr: string; typeEn: string; toothNo?: number; dueDate: string; cost: number; notes?: string }) {
    const s = store();
    const patient = s.patients.find((p) => p.id === input.patientId);
    if (!patient) return;
    s.labs.push({
      id: crypto.randomUUID(),
      patientId: patient.id,
      patientName: patient.name,
      labName: input.labName,
      typeAr: input.typeAr,
      typeEn: input.typeEn,
      toothNo: input.toothNo ?? null,
      sentDate: new Date().toISOString(),
      dueDate: input.dueDate,
      status: "SENT",
      cost: input.cost,
      notes: input.notes || null,
    });
  },

  async addService(input: { nameAr: string; nameEn: string; category: string; price: number; code?: string }) {
    const s = store();
    s.services.push({
      id: crypto.randomUUID(),
      code: input.code || `SVC-${s.services.length + 1}`,
      nameAr: input.nameAr,
      nameEn: input.nameEn,
      category: input.category,
      price: input.price,
      vatRate: s.settings.vatRate,
      active: true,
    });
  },

  async addPatient(input: { name: string; phone: string; preferredLocale: Locale }) {
    const s = store();
    const existing = s.patients.find((p) => p.phone === input.phone && p.name.toLowerCase() === input.name.toLowerCase());
    if (existing) return { ok: false as const, error: "duplicate" };
    const fileNo = String(s.patientSeq++);
    const patient: PatientView = {
      id: `p-${fileNo}`,
      fileNo,
      name: input.name,
      phone: input.phone,
      allergies: [],
      medicalFlags: [],
      unsubscribed: false,
      preferredLocale: input.preferredLocale,
      lastVisit: null,
      createdAt: new Date().toISOString(),
      source: "manual",
    };
    s.patients.push(patient);
    return { ok: true as const, id: patient.id };
  },

  async importPatients(rows: { name: string; phone: string }[], locale: Locale = "ar") {
    let count = 0;
    for (const row of rows) {
      const result = await demo.addPatient({ name: row.name, phone: row.phone, preferredLocale: locale });
      if (result.ok) count++;
    }
    return count;
  },
};
