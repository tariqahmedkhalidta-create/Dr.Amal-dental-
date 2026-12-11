import { requireUser } from "@/lib/auth";
import { repo } from "@/lib/repo";

export async function GET(request: Request) {
  await requireUser();
  const url = new URL(request.url);
  const q = url.searchParams.get("q") || "";
  const filter = url.searchParams.get("filter") || "all";
  const result = await repo.listPatients({ q, filter, perPage: 2000 });
  const header = ["FileNo", "Name", "Phone", "LastVisit", "TreatmentCategory", "Allergies", "MedicalFlags", "Unsubscribed", "PreferredLocale"];
  const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const lines = result.items.map((p) =>
    [p.fileNo, p.name, p.phone, p.lastVisit ? p.lastVisit.slice(0, 10) : "", p.treatmentCategory ?? "", p.allergies.join("; "), p.medicalFlags.join("; "), p.unsubscribed ? "yes" : "no", p.preferredLocale]
      .map(escape)
      .join(","),
  );
  const csv = `\uFEFF${header.join(",")}\n${lines.join("\n")}\n`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="patients-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
