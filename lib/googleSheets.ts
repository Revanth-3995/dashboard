import type { DataRecord, SheetConfig } from "@/types";
import { normalizeSheetRow } from "./transform";

const BASE_URL = "https://sheets.googleapis.com/v4/spreadsheets";

// Retry config
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Core fetch utility for a single Google Sheet range.
 * Uses public sheet access — no OAuth required.
 */
export async function fetchSheetData(
  sheetId: string,
  range: string,
  apiKey: string,
  retries = MAX_RETRIES
): Promise<string[][]> {
  const url = `${BASE_URL}/${sheetId}/values/${encodeURIComponent(range)}?key=${apiKey}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 }, // ISR: cache 5 min
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        const msg = errorBody?.error?.message ?? res.statusText;

        // Don't retry on 4xx client errors
        if (res.status >= 400 && res.status < 500) {
          throw new Error(`Google Sheets API error (${res.status}): ${msg}`);
        }

        if (attempt < retries) {
          await sleep(RETRY_DELAY_MS * Math.pow(2, attempt));
          continue;
        }
        throw new Error(`Google Sheets API error (${res.status}): ${msg}`);
      }

      const json = await res.json();
      return (json.values as string[][]) ?? [];
    } catch (err) {
      if (attempt < retries) {
        await sleep(RETRY_DELAY_MS * Math.pow(2, attempt));
        continue;
      }
      throw err;
    }
  }

  return [];
}

/**
 * High-level helper: fetch a configured sheet and return normalized DataRecords.
 */
export async function fetchAndNormalizeSheet(
  config: SheetConfig,
  apiKey: string
): Promise<{ records: DataRecord[]; warnings: string[] }> {
  const rows = await fetchSheetData(config.id, config.range, apiKey);

  if (rows.length < 2) {
    return { records: [], warnings: ["Sheet returned no data rows."] };
  }

  const [headerRow, ...dataRows] = rows;
  const headers = headerRow.map((h) => h.trim().toLowerCase());
  const warnings: string[] = [];
  const records: DataRecord[] = [];

  dataRows.forEach((row, idx) => {
    if (row.every((cell) => !cell?.trim())) return; // skip blank rows

    const rawObj: Record<string, string> = {};
    headers.forEach((h, i) => {
      rawObj[h] = row[i]?.trim() ?? "";
    });

    try {
      const record = normalizeSheetRow(rawObj, config.schema, idx);
      if (record) records.push(record);
    } catch {
      warnings.push(`Row ${idx + 2} skipped: could not normalize.`);
    }
  });

  return { records, warnings };
}

// ─── Preconfigured public demo sheets ─────────────────────────────────────────
// These are read-only public sheets you control or use as demo data.
// Replace SHEET_ID values with your actual public Google Sheet IDs.
export const SHEET_CONFIGS: SheetConfig[] = [
  {
    id: process.env.NEXT_PUBLIC_SHEET_ID_SALES ?? "REPLACE_WITH_SALES_SHEET_ID",
    name: "Sales Data",
    range: "Sheet1!A1:H500",
    schema: "sales",
  },
  {
    id: process.env.NEXT_PUBLIC_SHEET_ID_USERS ?? "REPLACE_WITH_USERS_SHEET_ID",
    name: "User Metrics",
    range: "Sheet1!A1:F500",
    schema: "users",
  },
];
