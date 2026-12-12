// Build a contact sheet from the Dentolize patient export (markdown table text).
// Usage: bun run scripts/patients-to-contacts.ts <input.txt> <output.csv>
import { readFileSync, writeFileSync } from "node:fs";

const input = process.argv[2];
const output = process.argv[3] ?? "contacts.csv";
if (!input) {
  console.error("Give the input file path.");
  process.exit(1);
}

const text = readFileSync(input, "utf8");
const lines = text.split(/\r?\n/).filter((l) => l.trimStart().startsWith("|"));

function cells(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split(/(?<!\\)\s\|\s/).map((c) => c.trim().replace(/\\\|/g, "|"));
}

const header = cells(lines[0]);
const idx = (name: string) => header.findIndex((h) => h.toLowerCase() === name.toLowerCase());
const iNum = idx("Patient #");
const iName = idx("Name");
const iPhone = idx("Phone Number");
const iEmail = idx("Email");
const iNat = idx("National ID");
const iGender = idx("Gender");
const iCountry = idx("Nationality");
const iBranch = idx("Branch");
const iLast = idx("Last Appointment");
const iCreated = idx("Created");

type Row = {
  num: string;
  name: string;
  phone: string;
  email: string;
  nat: string;
  gender: string;
  country: string;
  branch: string;
  last: string;
  created: string;
};

const rows: Row[] = [];
let badRows = 0;
for (const line of lines.slice(2)) {
  if (/^\|\s*-+/.test(line)) continue;
  const c = cells(line);
  if (c.length < 20) {
    badRows++;
    continue;
  }
  const get = (i: number) => (i >= 0 && i < c.length ? c[i] : "");
  const name = get(iName);
  const phone = get(iPhone);
  if (!name && !phone) continue;
  rows.push({
    num: get(iNum),
    name,
    phone,
    email: get(iEmail),
    nat: get(iNat),
    gender: get(iGender),
    country: get(iCountry),
    branch: get(iBranch),
    last: get(iLast),
    created: get(iCreated),
  });
}

const norm = (p: string) => p.replace(/[^\d]/g, "").replace(/^966/, "0").replace(/^0+/, "");
const seen = new Map<string, Row>();
const out: Row[] = [];
let dupes = 0;
for (const r of rows) {
  const key = norm(r.phone) || ("name:" + r.name);
  if (seen.has(key)) {
    dupes++;
    continue;
  }
  seen.set(key, r);
  out.push(r);
}

const esc = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
const csv = [
  ["Patient #", "Name", "Phone", "Email", "National ID", "Gender", "Nationality", "Branch", "Last Appointment", "Created"],
  ...out.map((r) => [r.num, r.name, r.phone, r.email, r.nat, r.gender, r.country, r.branch, r.last, r.created]),
]
  .map((line) => line.map(esc).join(","))
  .join("\n");

// Excel needs a BOM to show Arabic correctly.
writeFileSync(output, "\uFEFF" + csv + "\n", "utf8");

const withPhone = out.filter((r) => norm(r.phone).length >= 9).length;
const withEmail = out.filter((r) => r.email.includes("@")).length;
console.log(`rows read: ${rows.length}`);
console.log(`contacts written: ${out.length}`);
console.log(`duplicates removed: ${dupes}`);
console.log(`incomplete rows skipped: ${badRows}`);
console.log(`with phone: ${withPhone}`);
console.log(`with email: ${withEmail}`);
console.log(`output: ${output}`);
