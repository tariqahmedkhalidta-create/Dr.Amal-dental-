// Merge contacts.csv into the app patient dataset (src/data/patients.json).
// Existing patients are kept. A contact is skipped when its phone is already there.
// Usage: bun run scripts/merge-contacts.ts [contacts.csv] [--dry]
import { readFileSync, writeFileSync } from "node:fs";

const csvPath = process.argv[2] ?? "contacts.csv";
const dry = process.argv.includes("--dry");

type Patient = { name: string; phone: string; fileNo: string; source?: string; record?: string };

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const ARABIC_DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669";
const toAsciiDigits = (p: string) =>
  (p ?? "").replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => {
    const code = ch.charCodeAt(0);
    return code <= 0x0669 ? String(code - 0x0660) : String(code - 0x06f0);
  });
const digits = (p: string) => toAsciiDigits(p).replace(/[^\d]/g, "");
const key = (p: string) => digits(p).slice(-9);

function normalizePhone(raw: string): string | null {
  let d = digits(raw);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("966")) {
    const rest = d.slice(3).replace(/^0+/, "");
    if (rest.length === 9) return "+966" + rest;
    if (rest.length > 9) return "+966" + rest.slice(-9);
    return null;
  }
  if (d.startsWith("0")) {
    const rest = d.replace(/^0+/, "");
    if (rest.length === 9) return "+966" + rest;
    return rest.length > 9 ? "+966" + rest.slice(-9) : null;
  }
  // Other country code: keep the number as given.
  if (d.length >= 9) return "+" + d;
  return null;
}

const patients: Patient[] = JSON.parse(readFileSync("src/data/patients.json", "utf8"));
const seen = new Set(patients.map((p) => key(p.phone)));
let nextNo = Math.max(...patients.map((p) => Number(p.fileNo) || 0)) + 1;

const rows = parseCsv(readFileSync(csvPath, "utf8")).slice(1);
const added: Patient[] = [];
let skippedDup = 0;
let skippedBad = 0;

for (const c of rows) {
  const name = (c[1] ?? "").trim();
  const phone = normalizePhone(c[2] ?? "");
  const record = (c[0] ?? "").trim();
  if (!name || !phone) {
    skippedBad++;
    console.log(`  skipped row ${record}: name="${name}" phone="${c[2] ?? ""}"`);
    continue;
  }
  const k = key(phone);
  if (seen.has(k)) {
    skippedDup++;
    continue;
  }
  seen.add(k);
  added.push({
    name: name.replace(/\s+/g, " "),
    phone,
    fileNo: String(nextNo++),
    source: "dentolize_export",
    record: record ? "#" + record : "",
  });
}

console.log(`existing patients: ${patients.length}`);
console.log(`new patients added: ${added.length}`);
console.log(`skipped, already in app: ${skippedDup}`);
console.log(`skipped, missing name or phone: ${skippedBad}`);
console.log(`total after merge: ${patients.length + added.length}`);
console.log(`first new file number: ${added[0]?.fileNo ?? "-"}`);

if (dry) {
  console.log("dry run: no file written");
} else {
  writeFileSync("src/data/patients.json", JSON.stringify([...patients, ...added]) + "\n", "utf8");
  console.log("written: src/data/patients.json");
}
