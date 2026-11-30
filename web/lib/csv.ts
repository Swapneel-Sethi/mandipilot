import { Lot } from "./types";

function splitLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let quoted = false;
  for (const char of line) {
    if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      values.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  values.push(current.trim());
  return values.map((value) => value.replace(/^"|"$/g, ""));
}

export function parseLotsCsv(text: string): Lot[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) throw new Error("CSV needs a header and at least one row.");

  const headers = splitLine(lines[0]);
  const required = ["lot_id", "farmer_name", "crop", "quantity_kg", "grade", "origin", "current_destination_id"];
  const missing = required.filter((field) => !headers.includes(field));
  if (missing.length > 0) throw new Error(`Missing columns: ${missing.join(", ")}`);

  return lines.slice(1).map((line, index) => {
    const cells = splitLine(line);
    const row = Object.fromEntries(headers.map((header, i) => [header, cells[i] ?? ""]));
    const quantity = Number(row.quantity_kg);
    if (!Number.isFinite(quantity) || quantity <= 0) throw new Error(`Invalid quantity on row ${index + 2}.`);
    if (!['A', 'B', 'C'].includes(row.grade)) throw new Error(`Invalid grade on row ${index + 2}. Use A, B or C.`);
    return {
      lot_id: row.lot_id,
      farmer_name: row.farmer_name,
      crop: row.crop,
      quantity_kg: quantity,
      grade: row.grade as Lot["grade"],
      origin: row.origin,
      current_destination_id: row.current_destination_id
    };
  });
}

export function buildAllocationCsv(rows: { lot_id: string; farmer_name: string; quantity_kg: number; destination_name: string; net_per_kg: number; net_value: number }[]): string {
  const header = ["lot_id", "farmer_name", "quantity_kg", "destination", "net_per_kg", "net_value"];
  const lines = rows.map((row) => [row.lot_id, row.farmer_name, row.quantity_kg.toFixed(0), row.destination_name, row.net_per_kg.toFixed(2), row.net_value.toFixed(2)].join(","));
  return [header.join(","), ...lines].join("\n");
}
