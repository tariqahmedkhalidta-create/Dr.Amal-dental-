export type Locale = "ar" | "en";
export type Role = "ADMIN" | "RECEPTIONIST" | "DENTIST" | "ACCOUNTANT";
export type AppointmentStatus =
  | "SCHEDULED"
  | "CONFIRMED"
  | "ARRIVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";
export type ToothCondition =
  | "HEALTHY"
  | "CARIES"
  | "FILLING"
  | "CROWN"
  | "ROOT_CANAL"
  | "IMPLANT"
  | "EXTRACTION"
  | "MISSING";
export type InvoiceStatus = "DRAFT" | "UNPAID" | "PARTIAL" | "PAID" | "VOID";
export type PlanStatus = "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";
export type LabStatus = "SENT" | "IN_PROGRESS" | "RECEIVED" | "DELAYED";
export type MessageStatus = "QUEUED" | "SENT" | "DELIVERED" | "FAILED";
export type MessageMode = "CLOUD" | "WAME";
export type CampaignStatus = "DRAFT" | "SENDING" | "COMPLETED";
export type OrthoCaseStatus = "CONSULTATION" | "ACTIVE" | "RETENTION" | "COMPLETED";
export type OrthoAppliance = "METAL" | "CERAMIC" | "ALIGNERS" | "EXPANDER" | "RETAINER" | "NONE";
export type OrthoVisitAction = "WIRE_CHANGE" | "BRACKET_REBOND" | "ALIGNER_TRAY" | "RETAINER_CHECK" | "OTHER";
export type OrthoPhotoPhase = "BEFORE" | "IN_PROGRESS" | "AFTER";
export type OrthoPhotoKind = "PANORAMIC" | "CEPHALOMETRIC" | "INTRAORAL" | "PHOTO";

export interface UserView {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  preferredLocale: Locale;
  active?: boolean;
}

export interface PatientView {
  id: string;
  fileNo: string;
  name: string;
  phone: string;
  email?: string | null;
  gender?: string | null;
  dob?: string | null;
  nationality?: string | null;
  address?: string | null;
  notes?: string | null;
  source?: string | null;
  recordNo?: string | null;
  allergies: string[];
  medicalFlags: string[];
  unsubscribed: boolean;
  preferredLocale: Locale;
  treatmentCategory?: string | null;
  lastVisit?: string | null;
  createdAt: string;
}

export interface ToothView {
  toothNo: number;
  condition: ToothCondition;
  notes?: string | null;
}

export interface ClinicalNoteView {
  id: string;
  note: string;
  toothNo?: number | null;
  authorName: string;
  createdAt: string;
}

export interface AttachmentView {
  id: string;
  name: string;
  type: string;
  url: string;
  createdAt: string;
}

export interface InvoiceItem {
  descAr: string;
  descEn: string;
  qty: number;
  price: number;
}

export interface PaymentView {
  id: string;
  amount: number;
  method: string;
  reference?: string | null;
  date: string;
}

export interface InvoiceView {
  id: string;
  number: string;
  patientId: string;
  patientName: string;
  date: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  insuranceCovered: number;
  vat: number;
  total: number;
  paid: number;
  notes?: string | null;
  payments: PaymentView[];
}

export interface PlanPhase {
  nameAr: string;
  nameEn: string;
  amount: number;
  status: "PENDING" | "ACTIVE" | "PAID";
}

export interface PlanView {
  id: string;
  patientId: string;
  patientName: string;
  titleAr: string;
  titleEn: string;
  status: PlanStatus;
  total: number;
  discount: number;
  items: InvoiceItem[];
  phases: PlanPhase[];
  notes?: string | null;
  createdAt: string;
}

export interface AppointmentView {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  dentistId?: string | null;
  dentistName?: string | null;
  chair: number;
  start: string;
  end: string;
  status: AppointmentStatus;
  reasonAr?: string | null;
  reasonEn?: string | null;
  notes?: string | null;
}

export interface ServiceView {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  category: string;
  price: number;
  vatRate: number;
  active: boolean;
}

export interface MessageView {
  id: string;
  campaignId?: string | null;
  patientId?: string | null;
  patientName: string;
  phone: string;
  body: string;
  status: MessageStatus;
  mode: MessageMode;
  error?: string | null;
  sentAt?: string | null;
  createdAt: string;
}

export interface CampaignView {
  id: string;
  name: string;
  channel: MessageMode;
  audience: string;
  filterValue?: string | null;
  templateKey?: string | null;
  bodyAr: string;
  bodyEn: string;
  status: CampaignStatus;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
}

export interface TemplateView {
  id: string;
  key: string;
  category: string;
  nameAr: string;
  nameEn: string;
  bodyAr: string;
  bodyEn: string;
}

export interface StockView {
  id: string;
  nameAr: string;
  nameEn: string;
  sku: string;
  category: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  cost: number;
  supplier?: string | null;
}

export interface LabView {
  id: string;
  patientId: string;
  patientName: string;
  labName: string;
  typeAr: string;
  typeEn: string;
  toothNo?: number | null;
  sentDate: string;
  dueDate: string;
  status: LabStatus;
  cost: number;
  notes?: string | null;
}

export interface OrthoVisitView {
  id: string;
  action: OrthoVisitAction;
  detail?: string | null;
  trayNumber?: number | null;
  totalTrays?: number | null;
  intervalWeeks?: number | null;
  notes?: string | null;
  authorName?: string | null;
  visitDate: string;
}

export interface OrthoPhotoView {
  id: string;
  phase: OrthoPhotoPhase;
  kind: OrthoPhotoKind;
  name: string;
  url: string;
  createdAt: string;
}

export interface OrthoCaseView {
  id: string;
  patientId: string;
  patientName: string;
  status: OrthoCaseStatus;
  appliance: OrthoAppliance;
  totalFee: number;
  downPayment: number;
  installmentCount: number;
  installmentAmount: number;
  installmentsPaid: number;
  alignerTray?: number | null;
  alignerTotal?: number | null;
  nextAdjustment?: string | null;
  startedAt?: string | null;
  notes?: string | null;
  visits: OrthoVisitView[];
  photos: OrthoPhotoView[];
  createdAt: string;
  updatedAt: string;
}

export interface SettingsView {
  id: string;
  clinicNameAr: string;
  clinicNameEn: string;
  specialtyAr: string;
  specialtyEn: string;
  phone: string;
  addressAr: string;
  addressEn: string;
  vatNumber: string;
  vatRate: number;
  currency: string;
  provider: string;
  waToken: string;
  waPhoneId: string;
  twilioSid: string;
  twilioToken: string;
  ultramsgInstance: string;
  ultramsgToken: string;
  rateLimitSeconds: number;
  reminderHours: number;
}

export interface PatientDetailView extends PatientView {
  ortho: OrthoCaseView | null;
  teeth: ToothView[];
  clinicalNotes: ClinicalNoteView[];
  attachments: AttachmentView[];
  invoices: InvoiceView[];
  plans: PlanView[];
  appointments: AppointmentView[];
  messages: MessageView[];
  totals: { spent: number; balance: number; visits: number };
}

export interface StatsView {
  todayAppointments: number;
  confirmed: number;
  waiting: number;
  inChair: number;
  completed: number;
  noShow: number;
  revenueToday: number;
  revenueMonth: number;
  pendingBalance: number;
  activePlans: number;
  newPatients: number;
  inactivePatients: number;
  totalPatients: number;
  unpaidInvoices: number;
  lowStock: number;
  dueLabs: number;
  orthoActive: number;
  orthoDue: number;
  weekly: { label: string; amount: number; iso: string }[];
  today: AppointmentView[];
  upcoming: AppointmentView[];
  statusCounts: Record<string, number>;
}

export interface PatientListResult {
  items: PatientView[];
  total: number;
  page: number;
  perPage: number;
}

export interface InvoiceListResult {
  items: InvoiceView[];
  total: number;
  outstanding: number;
  collectedMonth: number;
}
