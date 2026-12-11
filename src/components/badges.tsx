import { Badge } from "@/components/ui";
import type { InvoiceStatus, LabStatus, MessageStatus, PlanStatus } from "@/lib/types";

type Variant = "default" | "outline" | "success" | "warning" | "danger" | "info" | "primary" | "violet" | "slate";

const appointment: Record<string, Variant> = {
  SCHEDULED: "slate",
  CONFIRMED: "info",
  ARRIVED: "warning",
  IN_PROGRESS: "primary",
  COMPLETED: "success",
  CANCELLED: "outline",
  NO_SHOW: "danger",
};

const invoice: Record<InvoiceStatus, Variant> = {
  DRAFT: "outline",
  UNPAID: "danger",
  PARTIAL: "warning",
  PAID: "success",
  VOID: "slate",
};

const lab: Record<LabStatus, Variant> = {
  SENT: "info",
  IN_PROGRESS: "warning",
  RECEIVED: "success",
  DELAYED: "danger",
};

const message: Record<MessageStatus, Variant> = {
  QUEUED: "outline",
  SENT: "info",
  DELIVERED: "success",
  FAILED: "danger",
};

const plan: Record<PlanStatus, Variant> = {
  DRAFT: "outline",
  ACTIVE: "primary",
  COMPLETED: "success",
  CANCELLED: "slate",
};

export function AppointmentBadge({ status, label }: { status: string; label: string }) {
  return <Badge variant={appointment[status] ?? "outline"}>{label}</Badge>;
}

export function InvoiceBadge({ status, label }: { status: InvoiceStatus; label: string }) {
  return <Badge variant={invoice[status] ?? "outline"}>{label}</Badge>;
}

export function LabBadge({ status, label }: { status: LabStatus; label: string }) {
  return <Badge variant={lab[status] ?? "outline"}>{label}</Badge>;
}

export function MessageBadge({ status, label }: { status: MessageStatus; label: string }) {
  return <Badge variant={message[status] ?? "outline"}>{label}</Badge>;
}

export function PlanBadge({ status, label }: { status: PlanStatus; label: string }) {
  return <Badge variant={plan[status] ?? "outline"}>{label}</Badge>;
}
