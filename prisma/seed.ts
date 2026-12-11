import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [header, ...data] = rows.filter((r) => r.some((c) => c.trim() !== ""));
  if (!header) return [];
  return data.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

const day = 24 * 60 * 60 * 1000;
const today = new Date();
today.setHours(0, 0, 0, 0);
function at(daysFromToday: number, hour: number, minute = 0) {
  const d = new Date(today.getTime() + daysFromToday * day);
  d.setHours(hour, minute, 0, 0);
  return d;
}

const users = [
  { id: "u-admin", name: "Dr. Amal Al-Amir", email: "amal@clinic.sa", role: "ADMIN" as const, phone: "+966500000001", preferredLocale: "ar" },
  { id: "u-reception", name: "Sara Al-Qahtani", email: "reception@clinic.sa", role: "RECEPTIONIST" as const, phone: "+966500000002", preferredLocale: "ar" },
  { id: "u-dentist", name: "Dr. Faisal Al-Harbi", email: "dentist@clinic.sa", role: "DENTIST" as const, phone: "+966500000003", preferredLocale: "en" },
  { id: "u-accountant", name: "Noura Al-Otaibi", email: "accounting@clinic.sa", role: "ACCOUNTANT" as const, phone: "+966500000004", preferredLocale: "ar" },
];

const services = ([
  ["s-cleaning", "CLN", "تنظيف الأسنان", "Dental Cleaning", "Preventive", 250],
  ["s-whitening", "WHT", "تبييض الأسنان", "Teeth Whitening", "Cosmetic", 900],
  ["s-ortho", "ORT", "تقويم الأسنان المعدني", "Fixed Metal Braces", "Orthodontics", 8500],
  ["s-ceramic", "ORC", "تقويم خزفي", "Ceramic Braces", "Orthodontics", 11000],
  ["s-aligner", "ALG", "تقويم شفاف", "Clear Aligners", "Orthodontics", 12000],
  ["s-retainer", "RTN", "مثبّت تقويم", "Orthodontic Retainer", "Orthodontics", 800],
  ["s-expander", "EXP", "موسّع فكي", "Palatal Expander", "Orthodontics", 2500],
  ["s-ortho-adjust", "ORA", "زيارة تعديل تقويم", "Ortho Adjustment Visit", "Orthodontics", 250],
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
  id, code, nameAr, nameEn, category, price: Number(price), vatRate: 15, active: true,
}));

const templates = [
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

const inventory = [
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
] as const;

async function main() {
  console.log("Seeding Dr. Amal Al-Amir Dental Clinic...");

  await prisma.orthoPhoto.deleteMany();
  await prisma.orthoVisit.deleteMany();
  await prisma.orthoCase.deleteMany();
  await prisma.whatsAppMessage.deleteMany();
  await prisma.whatsAppCampaign.deleteMany();
  await prisma.whatsAppTemplate.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.treatmentPlan.deleteMany();
  await prisma.toothRecord.deleteMany();
  await prisma.clinicalNote.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.labOrder.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();
  await prisma.clinicSettings.deleteMany();

  const passwordHash = hashPassword("clinic123");
  for (const u of users) {
    await prisma.user.create({ data: { ...u, passwordHash } });
  }

  const csvPath = path.join(process.cwd(), "prisma", "data", "sorted_names_phones-v4.csv");
  const rows = parseCsv(fs.readFileSync(csvPath, "utf8"));
  const patients = rows
    .filter((r) => r.Name && r.Phone)
    .map((r, i) => ({
      id: `p-${r.FileNo}`,
      fileNo: r.FileNo,
      name: r.Name,
      phone: r.Phone,
      source: r.Source || null,
      recordNo: r.Record || null,
      createdAt: new Date(Date.now() - ((i % 540) + 30) * day),
      lastVisit: i % 7 === 0 ? null : new Date(Date.now() - ((i % 380) + 2) * day),
      preferredLocale: i % 5 === 0 ? "en" : "ar",
      treatmentCategory: ["General", "Orthodontics", "Cosmetic", "Restorative", "Surgery"][i % 5],
      allergies: i % 61 === 0 ? ["Penicillin"] : i % 97 === 0 ? ["Latex"] : [],
      medicalFlags: i % 43 === 0 ? ["Diabetes"] : i % 71 === 0 ? ["Hypertension"] : [],
      unsubscribed: i % 113 === 0,
    }));

  for (let i = 0; i < patients.length; i += 200) {
    await prisma.patient.createMany({ data: patients.slice(i, i + 200), skipDuplicates: true });
  }
  console.log(`Imported ${patients.length} patients.`);

  await prisma.service.createMany({ data: services });
  await prisma.whatsAppTemplate.createMany({ data: templates });
  await prisma.inventoryItem.createMany({
    data: inventory.map(([id, nameAr, nameEn, sku, category, quantity, minQuantity, unit, cost, supplier]) => ({
      id, nameAr, nameEn, sku, category, quantity, minQuantity, unit, cost, supplier,
    })),
  });

  await prisma.clinicSettings.create({ data: { id: "default", specialtyAr: "تقويم الأسنان", specialtyEn: "Orthodontics" } });

  const dentists = ["u-admin", "u-dentist"];
  const statuses = ["SCHEDULED", "CONFIRMED", "ARRIVED", "IN_PROGRESS", "COMPLETED", "NO_SHOW", "CANCELLED"] as const;
  const reasons = [
    ["فحص دوري", "Routine checkup"],
    ["تنظيف الأسنان", "Dental cleaning"],
    ["ألم في الضرس", "Tooth pain"],
    ["متابعة تقويم", "Ortho follow-up"],
    ["جلسة تبييض", "Whitening session"],
    ["تركيب تاج", "Crown fitting"],
  ];
  let apptCount = 0;
  for (let d = -3; d <= 4; d++) {
    const perDay = d === 0 ? 13 : 9;
    for (let i = 0; i < perDay; i++) {
      const patient = patients[(Math.abs(d) * 13 + i * 3) % patients.length];
      const reason = reasons[i % reasons.length];
      const hour = 9 + Math.floor(i * 0.8);
      const start = at(d, hour, i % 2 === 0 ? 0 : 30);
      const status = d < 0 ? "COMPLETED" : d === 0 ? statuses[i % statuses.length] : i % 4 === 0 ? "CONFIRMED" : "SCHEDULED";
      await prisma.appointment.create({
        data: {
          id: `a-${d + 4}-${i}`,
          patientId: patient.id,
          dentistId: dentists[i % 2],
          chair: (i % 4) + 1,
          start,
          end: new Date(start.getTime() + 45 * 60000),
          status,
          reasonAr: reason[0],
          reasonEn: reason[1],
        },
      });
      apptCount++;
    }
  }
  console.log(`Created ${apptCount} appointments.`);

  const paymentMethods = ["CASH", "CARD", "TRANSFER"];
  for (let i = 0; i < 34; i++) {
    const patient = patients[i * 7 % patients.length];
    const s1 = services[i % services.length];
    const s2 = services[(i + 4) % services.length];
    const items = [
      { descAr: s1.nameAr, descEn: s1.nameEn, qty: 1, price: s1.price },
      { descAr: s2.nameAr, descEn: s2.nameEn, qty: 1, price: s2.price },
    ];
    const subtotal = s1.price + s2.price;
    const discount = i % 5 === 0 ? 100 : 0;
    const vat = Math.round((subtotal - discount) * 0.15);
    const total = subtotal - discount + vat;
    const paid = i % 4 === 0 ? total : i % 4 === 1 ? Math.round(total / 2) : 0;
    const date = new Date(Date.now() - (i % 45) * day);
    await prisma.invoice.create({
      data: {
        id: `inv-${i + 1}`,
        number: `INV-2026-${String(1001 + i)}`,
        patientId: patient.id,
        date,
        status: paid >= total ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID",
        items,
        subtotal,
        discount,
        vat,
        total,
        paid,
        payments: paid > 0 ? { create: { id: `pay-${i + 1}`, amount: paid, method: paymentMethods[i % 3], date } } : undefined,
      },
    });
  }

  for (let i = 0; i < 18; i++) {
    const patient = patients[(i * 11 + 5) % patients.length];
    const total = [8500, 4500, 1200, 9600, 1800][i % 5];
    await prisma.treatmentPlan.create({
      data: {
        id: `plan-${i + 1}`,
        patientId: patient.id,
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
      },
    });
  }

  const orthoStatuses = ["ACTIVE", "ACTIVE", "RETENTION", "CONSULTATION", "COMPLETED", "ACTIVE", "ACTIVE"] as const;
  const orthoAppliances = ["METAL", "ALIGNERS", "CERAMIC", "METAL", "ALIGNERS", "EXPANDER", "METAL"] as const;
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
    const visitCount = status === "CONSULTATION" ? 0 : status === "COMPLETED" ? 6 : 2 + (i % 3);
    const visits = Array.from({ length: visitCount }, (_, v) => {
      const tray = 4 + v * 2;
      return {
        id: `ov-${i + 1}-${v + 1}`,
        action: (isAligner ? "ALIGNER_TRAY" : v % 2 === 0 ? "WIRE_CHANGE" : "BRACKET_REBOND") as "WIRE_CHANGE" | "BRACKET_REBOND" | "ALIGNER_TRAY" | "RETAINER_CHECK" | "OTHER",
        detail: isAligner
          ? `Aligner tray ${tray} of 24 delivered`
          : ["Upper arch wire changed to 0.016 NiTi", "Lower bracket on 36 rebonded", "Elastics started, 3/16 medium"][v % 3],
        trayNumber: isAligner ? tray : null,
        totalTrays: isAligner ? 24 : null,
        intervalWeeks: 4 + (i % 3),
        authorName: "Dr. Amal Al-Amir",
        visitDate: at(-(visitCount - v) * (28 + (i % 3) * 7), 10),
      };
    });
    await prisma.orthoCase.create({
      data: {
        id: `ortho-${i + 1}`,
        patientId: patient.id,
        status,
        appliance,
        totalFee,
        downPayment,
        installmentCount,
        installmentAmount,
        installmentsPaid,
        alignerTray: isAligner ? Math.min(24, 4 + visitCount * 2) : null,
        alignerTotal: isAligner ? 24 : null,
        nextAdjustment: status === "ACTIVE" ? at(3 + (i % 12), 9) : status === "RETENTION" ? at(90, 9) : null,
        startedAt: status === "CONSULTATION" ? null : at(-(120 + i * 9), 9),
        notes: status === "CONSULTATION" ? "Consultation booked. Records and scans pending." : null,
        visits: { create: visits },
      },
    });
  }

  const chartPatient = patients[0].id;
  const toothData = [
    [16, "CARIES"], [26, "FILLING"], [36, "ROOT_CANAL"], [46, "CROWN"],
    [11, "FILLING"], [21, "HEALTHY"], [38, "MISSING"], [48, "IMPLANT"],
  ] as const;
  for (const [toothNo, condition] of toothData) {
    await prisma.toothRecord.create({ data: { id: `tooth-${chartPatient}-${toothNo}`, patientId: chartPatient, toothNo, condition } });
  }
  await prisma.clinicalNote.create({
    data: { id: "note-1", patientId: chartPatient, authorId: "u-admin", toothNo: 36, note: "Pulpitis diagnosed. Root canal started, temporary filling placed. Review in 10 days." },
  });
  await prisma.clinicalNote.create({
    data: { id: "note-2", patientId: chartPatient, authorId: "u-dentist", note: "Patient reports mild sensitivity to cold on the upper left side. Advised desensitizing toothpaste." },
  });

  for (let i = 0; i < 9; i++) {
    const patient = patients[(i * 17 + 3) % patients.length];
    await prisma.labOrder.create({
      data: {
        id: `lab-${i + 1}`,
        patientId: patient.id,
        labName: ["Riyadh Dental Lab", "Al-Faisal Prosthetics", "Smile Craft Lab"][i % 3],
        typeAr: ["تاج زيركون", "طقم أسنان", "تقويم شفاف"][i % 3],
        typeEn: ["Zirconia crown", "Denture", "Clear aligner"][i % 3],
        toothNo: 11 + (i % 8),
        sentDate: at(-(i + 2), 10),
        dueDate: at(3 + i, 12),
        status: ["SENT", "IN_PROGRESS", "RECEIVED", "DELAYED"][i % 4] as "SENT" | "IN_PROGRESS" | "RECEIVED" | "DELAYED",
        cost: [800, 1400, 2500][i % 3],
      },
    });
  }

  const campaignPatients = patients.slice(0, 40);
  await prisma.whatsAppCampaign.create({
    data: {
      id: "camp-1",
      name: "عرض التبييض — يناير",
      channel: "WAME",
      audience: "ALL",
      templateKey: "whitening_offer",
      bodyAr: templates[0].bodyAr,
      bodyEn: templates[0].bodyEn,
      status: "COMPLETED",
      totalRecipients: 40,
      sentCount: 36,
      failedCount: 4,
      messages: {
        create: campaignPatients.map((p, i) => ({
          id: `msg-1-${i}`,
          patientId: p.id,
          patientName: p.name,
          phone: p.phone,
          body: (i % 5 === 0 ? templates[0].bodyEn : templates[0].bodyAr).replace(/{patient_name}/g, p.name).replace(/{clinic_name}/g, "عيادة الدكتورة أمل الأمير لطب الأسنان").replace(/{clinic_phone}/g, "+966500000000"),
          status: i < 36 ? "SENT" : "FAILED",
          mode: "WAME",
          sentAt: i < 36 ? new Date(Date.now() - day) : null,
          error: i >= 36 ? "Invalid WhatsApp number" : null,
        })),
      },
    },
  });
  await prisma.whatsAppCampaign.create({
    data: {
      id: "camp-2",
      name: "Recall — inactive 6 months",
      channel: "CLOUD",
      audience: "INACTIVE",
      filterValue: "6",
      templateKey: "recall_six_months",
      bodyAr: templates[9].bodyAr,
      bodyEn: templates[9].bodyEn,
      status: "DRAFT",
      totalRecipients: 0,
      sentCount: 0,
      failedCount: 0,
    },
  });

  console.log("Seed complete. Login: amal@clinic.sa / clinic123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
