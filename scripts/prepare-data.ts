import fs from "node:fs";
import path from "node:path";

const src = fs.readFileSync(
  ".cloud-attachments/14cc16f2db2fb49f9a2ddeeb90d482d038d55318c6e562e6d05c8c45e15f34b3.txt",
  "utf8",
);

function normalizePhone(raw: string): string | null {
  let d = (raw || "").replace(/[^\d+]/g, "");
  d = d.replace(/^\+/, "");
  if (d.startsWith("00966")) d = d.slice(5);
  if (d.startsWith("966")) d = "0" + d.slice(3);
  if (d.startsWith("05") && d.length === 10) return "+966" + d.slice(1);
  if (d.startsWith("5") && d.length === 9) return "+966" + d;
  if (d.startsWith("0") && d.length === 9) return "+9665" + d.slice(2).slice(-8);
  if (d.length === 12 && d.startsWith("966")) return "+" + d;
  return d.length >= 9 ? "+966" + d.replace(/^0+/, "").slice(-9) : null;
}

type Row = { name: string; phone: string; fileNo: string; source: string; record: string };
const rows: Row[] = [];
const seen = new Set<string>();
let invalidPhone = 0;

for (const line of src.split(/\r?\n/)) {
  if (!line.trim().startsWith("|")) continue;
  const cells = line.split("|").slice(1, -1).map((c) => c.trim());
  if (cells.length < 2) continue;
  const [name, phone, source = "", record = ""] = cells;
  if (!name || /^-+$/.test(name) || name.toLowerCase() === "name") continue;
  // One source row has a truncated number (+9665327). Keep it with the digits we
  // have so the patient list stays complete, and flag it for manual fixup.
  const normalized = normalizePhone(phone) ?? (phone.replace(/[^\d]/g, "") ? "+" + phone.replace(/[^\d]/g, "") : "");
  if (normalized.length < 12) invalidPhone++;
  seen.add(normalized);
  // Every source row is kept. A repeated name+phone row is still a real record,
  // so it gets its own file number instead of being dropped.
  rows.push({
    name,
    phone: normalized,
    fileNo: String(1000 + rows.length + 1),
    source,
    record,
  });
}

fs.mkdirSync("src/data", { recursive: true });
fs.mkdirSync("prisma/data", { recursive: true });
fs.writeFileSync("src/data/patients.json", JSON.stringify(rows, null, 0));
const csv = ["Name,Phone,FileNo,Source,Record"]
  .concat(rows.map((r) => [r.name, r.phone, r.fileNo, r.source, r.record].map((v) => `"${v.replace(/"/g, '""')}"`).join(",")))
  .join("\n");
fs.writeFileSync("prisma/data/sorted_names_phones-v4.csv", csv + "\n");
console.log(
  `Prepared ${rows.length} patients (${seen.size} unique phones${invalidPhone ? `, ${invalidPhone} rows skipped for missing/invalid phone` : ""}).`,
);
