# عيادة الدكتورة أمل الأمير لطب الأسنان — نظام إدارة العيادة
# Dr. Amal Al-Amir Dental Clinic — Management System & CRM

نظام متكامل لإدارة عيادة أسنان متخصصة في تقويم الأسنان، ثنائي اللغة (عربي / إنجليزي) مع دعم RTL/LTR فوري، ملفات مرضى إلكترونية، مخطط أسنان تفاعلي، ملف تقويم متكامل، مواعيد، فواتير ضريبة وباقات تقسيط، مخزون ومختبر، ومركز حملات واتساب.

A bilingual (Arabic / English) orthodontic and dental clinic platform inspired by Dentolize: EMR, interactive dental chart, full orthodontic case tracking, appointments, VAT invoices and installment packages, inventory and lab tracking, and a WhatsApp marketing center.

---

## المحتويات | Contents

- [المزايا | Features](#المزايا--features)
- [تقويم الأسنان | Orthodontics](#تقويم-الأسنان--orthodontics)
- [التقنيات | Tech stack](#التقنيات--tech-stack)
- [التشغيل السريع | Quick start](#التشغيل-السريع--quick-start)
- [الوضع التجريبي | Demo mode](#الوضع-التجريبي--demo-mode)
- [بيانات المرضى | Patient seed](#بيانات-المرضى--patient-seed)
- [حسابات الدخول | Demo accounts](#حسابات-الدخول--demo-accounts)
- [متغيرات البيئة | Environment variables](#متغيرات-البيئة--environment-variables)
- [واتساب | WhatsApp](#واتساب--whatsapp)
- [الصلاحيات | Roles & permissions](#الصلاحيات--roles--permissions)
- [بنية المشروع | Project structure](#بنية-المشروع--project-structure)
- [النشر على Vercel | Deploy to Vercel](#النشر-على-vercel--deploy-to-vercel)
- [ملاحظات الإنتاج | Production notes](#ملاحظات-الإنتاج--production-notes)

---

## المزايا | Features

### عربي
- **ثنائي اللغة بالكامل**: كل النصوص في `messages/ar.json` و `messages/en.json`، مع تبديل فوري للغة والاتجاه (RTL/LTR) من الرأس وشاشة الدخول. تُحفظ اللغة في كوكي وفي ملف المستخدم (`preferredLocale`).
- **لوحة تحكم**: مواعيد اليوم حسب الحالة، إيرادات اليوم والشهر، المبالغ المستحقة، خطط العلاج النشطة، رسم إيرادات أسبوعي، إجراءات سريعة.
- **المرضى (EMR)**: بحث فوري بالاسم أو الجوال أو رقم الملف، ملف كامل: معلومات شخصية، حساسية وتنبيهات طبية، مخطط أسنان FDI تفاعلي (تسوس، حشوة، تاج، عصب، زراعة، خلع، مفقود)، خطط علاج، ملاحظات سريرية، أشعة وملفات، فواتير، سجل واتساب، وإلغاء الاشتراك.
- **تقويم الأسنان**: تبويب مخصص في ملف المريض لحالة الحالة (استشارة، قيد العلاج، مرحلة التثبيت، مكتمل)، نوع الجهاز، سجل الجلسات والتعديلات (تغيير السلك، إعادة تركيب براكيت، رقم القالب مثل 12 من 24، فترة التعديل القادمة)، وتجميع الصور والأشعة في قبل / أثناء / بعد.
- **باقات التقويم**: إجمالي قيمة الحالة، دفعة مقدمة، أقساط شهرية، المدفوع والمتبقي، وتسجيل القسط كفاتورة من صفحة الفواتير.
- **المواعيد**: عروض يومي/أسبوعي/حسب الطبيب/حسب الكرسي، كشف تعارض المواعيد، مسار الحالة (مجدول → مؤكد → في الانتظار → على الكرسي → مكتمل / ملغي / لم يحضر)، وتذكير واتساب.
- **الفواتير**: كتالوج خدمات بالريال، خطط علاج بمراحل، خصم وتأمين، دفعات جزئية، فاتورة A4 جاهزة للطباعة بالعربية أو الإنجليزية مع الرقم الضريبي.
- **المخزون والمختبر**: تنبيهات نقص المستهلكات، إعادة التعبئة، طلبات مختبر خارجي مع تاريخ استحقاق وتتبع الحالة.
- **مركز واتساب**: بناء جمهور (الكل، غير نشط ٦+ أشهر، تصنيف العلاج، اختيار يدوي)، قوالب عربية/إنجليزية بمتغيرات، وضعان للإرسال (Cloud API تلقائي أو wa.me يدوي)، تحليلات، واستبعاد الملغين للاشتراك.

### English
- **Fully bilingual**: all copy in `messages/ar.json` / `messages/en.json`, with instant AR/EN and RTL/LTR switching in the header and on the login screen. The choice is stored in a cookie and in `User.preferredLocale`.
- **Dashboard**: today's appointments by status, daily/monthly revenue, pending balances, active plans, weekly revenue chart and quick actions.
- **Patients (EMR)**: instant search by name, phone or file number; personal info, allergies/medical alerts, interactive FDI dental chart (caries, filling, crown, root canal, implant, extraction, missing), treatment plans, clinical notes, X-rays/files, invoices, WhatsApp log and opt-out.
- **Orthodontics**: a dedicated patient tab for case status (consultation, active treatment, retention, completed), appliance type, visit and adjustment log (wire change, bracket rebond, aligner tray 12 of 24, next interval in weeks), and before / in-progress / after photo and radiograph groups.
- **Ortho packages**: total case fee, down payment, monthly installments, paid and remaining balance, and one-click installment invoices in Billing.
- **Appointments**: day, week, doctor and chair views; conflict detection; status workflow (Scheduled → Confirmed → Waiting → In chair → Completed / Cancelled / No-show); WhatsApp reminders.
- **Billing**: SAR service catalog, phased treatment plans, discounts and insurance, partial payments, and VAT-ready A4 invoices in Arabic or English.
- **Inventory & lab**: low-stock alerts, restocking, external lab orders with due dates and status tracking.
- **WhatsApp center**: audience builder (all, inactive 6+ months, treatment category, manual), bilingual templates with variables, Cloud API or wa.me sending, analytics and opt-out handling.

---

## تقويم الأسنان | Orthodontics

الدكتورة أمل الأمير أخصائية تقويم أسنان. التخصص هو الأساس في لوحة التحكم وبيانات العيادة وكتالوج الخدمات، مع دعم خدمات الأسنان العامة والوقائية.

- تظهر «أخصائية تقويم الأسنان» في لوحة التحكم وبيانات العيادة.
- كتالوج الخدمات يبدأ بخدمات التقويم: معدني، خزفي، شفاف، مثبّت، موسّع فكي، وزيارة تعديل.
- تبويب **تقويم الأسنان** في ملف المريض يجمع الحالة والجهاز والجلسات والصور والأشعة والباقة المالية.
- تبويب **باقات التقويم** في الفواتير يعرض كل حالة: قيمة الحالة، الدفعة المقدمة، الأقساط، المدفوع، والمتبقي، مع زر تسجيل قسط ينشئ فاتورة.
- قوالب واتساب جاهزة للتقويم: استشارة، عرض التقويم الشفاف، عرض التقويم المعدني، تذكير تعديل، وتذكير مثبّت. تستخدم `{patient_name}` و`{clinic_name}` و`{clinic_phone}`.

The clinic's primary specialty is orthodontics. It is first-class in the dashboard, clinic profile, service catalog and reports, while general and preventive dentistry stay available.

- The dashboard and clinic profile show "Orthodontist" from `ClinicSettings.specialtyAr` / `specialtyEn`.
- The service catalog lists orthodontic services first: metal braces, ceramic braces, clear aligners, retainer, expander and adjustment visit.
- The **Orthodontics** patient tab holds case status, appliance, adjustment log, photo groups and the financial package.
- The **Ortho packages** billing tab shows each case fee, down payment, installments, paid and remaining balance; recording an installment creates an invoice.
- Ready-made WhatsApp templates: consultation, clear aligner offer, braces offer, adjustment reminder and retainer reminder, using `{patient_name}` and `{clinic_name}`.

---

## التقنيات | Tech stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn-style UI components (Cairo / IBM Plex Sans Arabic / Inter)
- Prisma ORM + PostgreSQL (Neon compatible)
- Server Actions + Zod validation
- lucide-react icons

---

## التشغيل السريع | Quick start

```bash
# 1) Install dependencies
bun install          # or: npm install

# 2) Environment
cp .env.example .env
# edit DATABASE_URL and AUTH_SECRET

# 3) Database (PostgreSQL / Neon)
bunx prisma generate
bunx prisma db push      # first setup
bun run db:seed          # imports 1,420 patients + demo clinic data

# 4) Run
bun run dev              # http://localhost:3000
```

If `bun` is not available, use `npm install`, `npx prisma ...`, and `npm run dev`. The seed script runs with Bun (`bun prisma/seed.ts`); with npm, set `"seed": "tsx prisma/seed.ts"` and install `tsx`.

### Neon
1. Create a project at [neon.tech](https://neon.tech).
2. Copy the pooled connection string (with `?sslmode=require`) into `DATABASE_URL`.
3. Run `bunx prisma db push && bun run db:seed`.

---

## الوضع التجريبي | Demo mode

The app starts even without a database. If `DATABASE_URL` is missing or PostgreSQL is unreachable, all reads and writes use an in-memory demo store built from the real 1,420-patient dataset, with sample appointments, invoices, plans, stock, lab orders and campaigns.

- No setup is needed to preview the UI.
- Demo writes (new appointments, payments, campaigns) last until the server restarts.
- Connect PostgreSQL and run the seed to persist everything.

The header shows a **Demo data** badge, and **Settings → Integrations** shows the database status.

---

## بيانات المرضى | Patient seed

`prisma/data/sorted_names_phones-v4.csv` contains the clinic's patient list.

- The seed reads all rows and creates **1,420 patient records**.
- Every source row is kept, including rows that repeat a name and phone and family members who share a phone.
- Phones are normalized to E.164 (`+9665XXXXXXXX`). One source row (`نوره عمر حمود العمر`, record #4264) has a truncated number (`+9665327`); fix it in the patient record after the seed.
- File numbers are sequential from **#1001**.
- Original source and record numbers are kept for traceability.

Re-run with:

```bash
bun run prepare-data   # regenerate CSV/JSON from the source table (optional)
bun run db:seed
```

Manual CSV import is also available on **Patients → Import / Export** (`Name,Phone`).

---

## حسابات الدخول | Demo accounts

Password for all demo accounts: `clinic123`

| Role | Email |
| --- | --- |
| Admin (Dr. Amal) | `amal@clinic.sa` |
| Receptionist | `reception@clinic.sa` |
| Dentist | `dentist@clinic.sa` |
| Accountant | `accounting@clinic.sa` |

Production: change passwords after seeding. Passwords are hashed with `scrypt` (salt + hash) in `prisma/seed.ts`.

---

## متغيرات البيئة | Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | For persistence | PostgreSQL / Neon connection string |
| `AUTH_SECRET` | Recommended | Signs the HttpOnly session cookie. Use a long random value. |
| `WHATSAPP_API_TOKEN` | Cloud API only | Meta WhatsApp Cloud API permanent token (also configurable in Settings) |
| `WHATSAPP_PHONE_ID` | Cloud API only | Meta phone number ID |
| `WHATSAPP_VERIFY_TOKEN` | Webhook | Verification token for `GET /api/whatsapp/webhook` |
| `WHATSAPP_PROVIDER` | Optional | Default provider hint (`demo`, `cloud`, `twilio`, `ultramsg`) |
| `WHATSAPP_TWILIO_SID` / `WHATSAPP_TWILIO_TOKEN` | Twilio only | Twilio account credentials |
| `WHATSAPP_ULTRAMSG_INSTANCE` / `WHATSAPP_ULTRAMSG_TOKEN` | UltraMsg only | UltraMsg instance and token |

Every variable is optional. Keep secrets out of git: only `.env.example` (empty values) is committed, and `.env*` is ignored.

WhatsApp credentials can also be saved in **Settings → WhatsApp integration**; they are stored in the database and used only on the server.

---

## واتساب | WhatsApp

### 1) Click-to-chat (wa.me) — no API fees
Create a campaign with **Click-to-chat**. The queue opens `https://wa.me/{phone}?text={encoded_message}` with the personalized message. Reception sends it, then marks it **Sent** or **Failed**. This works immediately with no provider.

### 2) Cloud API / Twilio / UltraMsg — automatic
1. In **Settings**, choose the provider and enter credentials.
2. Create a campaign with **Cloud API** mode.
3. Open the campaign and press **Send queued (Cloud API)**. Messages are sent in small batches with the configured delay between them (rate-limit / anti-ban).
4. Delivery status is tracked as `Queued → Sent → Delivered`, or `Failed` with an error.
5. Point the Meta webhook to `https://your-domain/api/whatsapp/webhook` and set `WHATSAPP_VERIFY_TOKEN`.

Provider adapters live in `src/lib/whatsapp.ts`.

**Opt-out**: patients with *Do not disturb / Unsubscribed* are always excluded from campaigns. Manage this from the patient's **Medical history** tab.

---

## الصلاحيات | Roles & permissions

| Area | Admin | Receptionist | Dentist | Accountant |
| --- | :-: | :-: | :-: | :-: |
| Dashboard | ✓ | ✓ | ✓ | ✓ |
| Patients | ✓ | ✓ | ✓ | ✓ |
| Appointments | ✓ | ✓ | ✓ | — |
| Billing | ✓ | ✓ | — | ✓ |
| WhatsApp | ✓ | ✓ | — | — |
| Inventory & Lab | ✓ | ✓ | — | — |
| Settings | ✓ | — | — | — |

Sessions are signed (HMAC-SHA256), HttpOnly cookies. `src/lib/auth.ts` holds RBAC.

---

## بنية المشروع | Project structure

```
messages/               ar.json, en.json (all UI copy)
prisma/
  schema.prisma         PostgreSQL schema
  seed.ts               1,420 patients + sample clinic data
  data/                 sorted_names_phones-v4.csv
src/
  app/
    (auth)/login        bilingual login
    (app)/              dashboard, patients, appointments, billing, whatsapp, inventory, settings
    print/invoice/[id]  printable A4 invoice (AR/EN)
    api/patients/export CSV export
    api/whatsapp/       webhook
    actions.ts          server actions + Zod
  components/           UI, shell, dental chart, invoice form, campaign builder, queue
  lib/
    repo.ts             data access (Prisma with demo fallback)
    demo-store.ts       in-memory demo dataset
    auth.ts, i18n.ts, whatsapp.ts, types.ts, utils.ts
  data/patients.json    generated patient dataset for demo mode
```

### Scripts

```bash
bun run dev          # dev server
bun run build        # prisma generate + next build
bun run typecheck    # tsc --noEmit
bun run db:push      # sync schema
bun run db:seed      # seed patients and demo data
bun run prepare-data # rebuild CSV/JSON from the source table
```

### Language switching
The **AR / EN** control sets the `locale` cookie, updates `<html lang dir>` immediately, saves `User.preferredLocale`, and refreshes server components without leaving the page. Arabic uses Cairo / IBM Plex Sans Arabic; English uses Inter.

---

## النشر على Vercel | Deploy to Vercel

المشروع يعمل مباشرة على Vercel. بدون `DATABASE_URL` يعمل بالوضع التجريبي ببيانات المرضى الـ1,420، مع حفظ مؤقت للكتابات. أضف `DATABASE_URL` و `AUTH_SECRET` في **Project Settings → Environment Variables** لتفعيل قاعدة البيانات والجلسات الآمنة.

The app runs on Vercel as is. Without `DATABASE_URL` it uses demo mode with the 1,420 seeded patients, and writes are temporary. Add `DATABASE_URL` and `AUTH_SECRET` in **Project Settings → Environment Variables** for persistence and secure sessions.

`vercel.json` sets the build command to `prisma generate && next build`, and `prisma/schema.prisma` includes the `rhel-openssl-3.0.x` binary target for Vercel.

### 1) Commit and push

```bash
git status
git add .
git commit -m "feat: bilingual dental clinic CRM with orthodontics"
git branch -M main
git remote add origin https://github.com/<your-account>/<repo>.git
git push -u origin main
```

### 2) Deploy

```bash
# Option A: Vercel dashboard
# Import the GitHub repo at vercel.com/new. Framework: Next.js. Deploy.

# Option B: Vercel CLI
npm i -g vercel
vercel link
vercel --prod
```

### 3) Database (only if you use PostgreSQL)

```bash
# Local .env must contain the production DATABASE_URL
bun run db:push
bun run db:seed
```

Run these commands from your machine against the same database that Vercel uses (for example Neon). Do not run them from the Vercel dashboard. After the seed, the header stops showing the demo badge.

### 4) Check the deployment

- Open `/login` and sign in with `amal@clinic.sa` / `clinic123` (change the password after seeding).
- Use **AR / EN** in the header and check the RTL and LTR direction.
- Open **Patients**, **Billing → Ortho packages**, **WhatsApp** and a patient's **Orthodontics** tab.
- Print one invoice from **Billing**.

### Vercel limits

- File uploads (`public/uploads`) are read-only on Vercel. The app shows a clear message instead of failing. Connect S3, R2 or UploadThing in `repo.addAttachment` to store X-rays and ortho photos.
- Demo-mode writes reset when the serverless function restarts.

---

## ملاحظات الإنتاج | Production notes

- Set a strong `AUTH_SECRET`; the app refuses invalid or expired session cookies.
- **File uploads** are written to `public/uploads`. On serverless hosts (Vercel), use object storage (S3, R2, UploadThing) instead; `repo.addAttachment` is the single integration point.
- **WhatsApp queue** processing uses an authenticated server action and short batches to fit request limits. For very large campaigns, call `processCampaignQueue` from a cron/worker and keep the configured delay.
- Add database backups and restrict dashboard access in your hosting provider.
- Patient data is confidential. Do not commit `.env`, exports or uploaded X-rays.

---

© 2026 عيادة الدكتورة أمل الأمير لطب الأسنان — Dr. Amal Al-Amir Dental Clinic
