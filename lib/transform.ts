import { format, parse, isValid, parseISO } from "date-fns";
import type {
  DataRecord,
  Category,
  Region,
  Status,
  DataSource,
  KPIData,
  TrendDataPoint,
  CategoryDataPoint,
  RegionDataPoint,
  ValidationResult,
} from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────
const VALID_CATEGORIES: Category[] = ["Electronics", "Grocery", "Fashion", "Furniture", "Other"];
const VALID_REGIONS: Region[] = ["North", "South", "East", "West"];
const VALID_STATUSES: Status[] = ["completed", "pending", "cancelled", "refunded"];

const DATE_FORMATS = [
  "yyyy-MM-dd",
  "MM/dd/yyyy",
  "dd/MM/yyyy",
  "MMM d, yyyy",
  "d MMM yyyy",
  "yyyy/MM/dd",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function generateId(): string {
  return Math.random().toString(36).slice(2, 11);
}

function parseDate(raw: string): string {
  if (!raw) return new Date().toISOString().split("T")[0];

  // Try ISO first
  const iso = parseISO(raw);
  if (isValid(iso)) return format(iso, "yyyy-MM-dd");

  // Try known formats
  for (const fmt of DATE_FORMATS) {
    try {
      const d = parse(raw, fmt, new Date());
      if (isValid(d)) return format(d, "yyyy-MM-dd");
    } catch {}
  }

  // Timestamp number
  const ts = Number(raw);
  if (!isNaN(ts) && ts > 1e9) {
    return format(new Date(ts * (raw.length <= 10 ? 1000 : 1)), "yyyy-MM-dd");
  }

  return new Date().toISOString().split("T")[0];
}

function parseNumber(raw: string | number | undefined): number {
  if (typeof raw === "number") return isNaN(raw) ? 0 : raw;
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[$,£€₹\s]/g, "");
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
}

function parseCategory(raw: string): Category {
  if (!raw) return "Other";
  const normalized = raw.trim();
  const match = VALID_CATEGORIES.find(
    (c) => c.toLowerCase() === normalized.toLowerCase()
  );
  return match ?? "Other";
}

function parseRegion(raw: string): Region {
  if (!raw) return "North";
  const normalized = raw.trim();
  const match = VALID_REGIONS.find(
    (r) => r.toLowerCase() === normalized.toLowerCase()
  );
  return match ?? "North";
}

function parseStatus(raw: string): Status {
  if (!raw) return "completed";
  const normalized = raw.trim().toLowerCase();
  const match = VALID_STATUSES.find((s) => s === normalized);
  return match ?? "completed";
}

// ─── Row Normalizers ──────────────────────────────────────────────────────────

/** Normalize a raw key-value row from Google Sheets */
export function normalizeSheetRow(
  raw: Record<string, string>,
  schema: "sales" | "users",
  rowIndex: number
): DataRecord | null {
  if (schema === "sales") {
    return {
      ...raw,
      id: generateId(),
      date: parseDate(raw["date"] ?? raw["order_date"] ?? raw["created_at"] ?? ""),
      revenue: parseNumber(raw["revenue"] ?? raw["amount"] ?? raw["total"] ?? "0"),
      orders: parseNumber(raw["orders"] ?? raw["order_count"] ?? raw["count"] ?? "1"),
      category: parseCategory(raw["category"] ?? raw["product_category"] ?? ""),
      region: parseRegion(raw["region"] ?? raw["area"] ?? raw["location"] ?? ""),
      users: parseNumber(raw["users"] ?? raw["customers"] ?? "0"),
      status: parseStatus(raw["status"] ?? raw["order_status"] ?? "completed"),
      source: "google-sheets-sales",
    };
  }

  if (schema === "users") {
    return {
      ...raw,
      id: generateId(),
      date: parseDate(raw["date"] ?? raw["signup_date"] ?? raw["created_at"] ?? ""),
      revenue: parseNumber(raw["revenue"] ?? raw["ltv"] ?? "0"),
      orders: parseNumber(raw["orders"] ?? raw["purchases"] ?? "0"),
      category: parseCategory(raw["category"] ?? raw["segment"] ?? "Other"),
      region: parseRegion(raw["region"] ?? raw["country"] ?? raw["location"] ?? ""),
      users: parseNumber(raw["users"] ?? raw["active_users"] ?? raw["count"] ?? "1"),
      status: parseStatus(raw["status"] ?? raw["account_status"] ?? "completed"),
      source: "google-sheets-users",
    };
  }

  return null;
}

/** Normalize a row from CSV/Excel upload */
export function normalizeUploadRow(
  raw: Record<string, unknown>,
  source: DataSource,
  rowIndex: number
): DataRecord | null {
  const str = (key: string): string => {
    // Try common aliases
    const aliases: Record<string, string[]> = {
      date: ["date", "order_date", "created_at", "timestamp", "day"],
      revenue: ["revenue", "amount", "total", "sales", "price", "ltv"],
      orders: ["orders", "order_count", "count", "purchases", "quantity"],
      category: ["category", "product_category", "segment", "type"],
      region: ["region", "area", "location", "country", "zone"],
      users: ["users", "customers", "active_users", "user_count"],
      status: ["status", "order_status", "account_status", "state"],
    };
    for (const alias of aliases[key] ?? [key]) {
      for (const k of Object.keys(raw)) {
        if (k.toLowerCase() === alias.toLowerCase()) {
          return String(raw[k] ?? "");
        }
      }
    }
    return "";
  };

  // Spread raw extras first, then overlay with parsed values so parsing always wins
  const extras = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, String(v ?? "")])
  );

  return {
    ...extras,
    id: generateId(),
    date: parseDate(str("date")),
    revenue: parseNumber(str("revenue")),
    orders: parseNumber(str("orders")),
    category: parseCategory(str("category")),
    region: parseRegion(str("region")),
    users: parseNumber(str("users")),
    status: parseStatus(str("status")),
    source,
  };
}

// ─── Merge & Deduplicate ──────────────────────────────────────────────────────

/** Build a dedup key for a record */
function dedupKey(r: DataRecord): string {
  return `${r.date}|${r.revenue}|${r.orders}|${r.category}`;
}

/** Remove duplicate rows from a flat array of records */
export function deduplicateRows(records: DataRecord[]): { unique: DataRecord[]; duplicateCount: number } {
  const seen = new Map<string, DataRecord>();
  let duplicateCount = 0;

  for (const record of records) {
    const key = dedupKey(record);
    if (seen.has(key)) {
      duplicateCount++;
    } else {
      seen.set(key, record);
    }
  }

  return {
    unique: Array.from(seen.values()),
    duplicateCount,
  };
}

/** Merge multiple data source arrays, deduplicate, and sort by date desc */
export function mergeDataSources(sources: DataRecord[][]): DataRecord[] {
  const all = sources.flat();
  const { unique } = deduplicateRows(all);

  return unique.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}

// ─── File Parsing Utility ─────────────────────────────────────────────────────

export interface ParseResult {
  records: DataRecord[];
  validation: ValidationResult;
  duplicateCount: number;
}

/** High-level utility: parse raw rows from CSV/Excel into validated, deduped records */
export function parseUploadedFile(
  rawRows: Record<string, unknown>[],
  source: DataSource
): ParseResult {
  // Normalize all rows
  const records = rawRows
    .map((row, i) => normalizeUploadRow(row, source, i))
    .filter((r): r is DataRecord => r !== null);

  // Validate schema
  const validation = validateSchema(records);

  // Deduplicate
  const { unique, duplicateCount } = deduplicateRows(records);

  return {
    records: unique,
    validation,
    duplicateCount,
  };
}

// ─── Validation ───────────────────────────────────────────────────────────────

export function validateSchema(records: DataRecord[]): ValidationResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  let skipped = 0;

  const normalized = records.filter((r, i) => {
    if (!r.date) {
      errors.push(`Row ${i + 1}: missing date`);
      skipped++;
      return false;
    }
    if (r.revenue < 0) {
      warnings.push(`Row ${i + 1}: negative revenue (${r.revenue})`);
    }
    if (r.orders < 0) {
      warnings.push(`Row ${i + 1}: negative orders`);
    }
    if (r.category === "Other") {
      warnings.push(`Row ${i + 1}: unrecognized category, defaulted to "Other"`);
    }
    return true;
  });

  return {
    valid: errors.length === 0,
    warnings,
    errors,
    normalizedRows: normalized.length,
    skippedRows: skipped,
  };
}

// ─── KPI Computation ─────────────────────────────────────────────────────────

export function computeKPIs(current: DataRecord[], previous: DataRecord[]): KPIData {
  const sum = (arr: DataRecord[], key: keyof DataRecord) =>
    arr.reduce((acc, r) => acc + (Number(r[key]) || 0), 0);

  const totalRevenue = sum(current, "revenue");
  const prevRevenue = sum(previous, "revenue");
  const ordersCount = sum(current, "orders");
  const prevOrders = sum(previous, "orders");
  const activeUsers = sum(current, "users");
  const prevUsers = sum(previous, "users");

  const pct = (curr: number, prev: number) =>
    prev === 0 ? 0 : ((curr - prev) / prev) * 100;

  return {
    totalRevenue,
    ordersCount,
    activeUsers,
    growthPercent: pct(totalRevenue, prevRevenue),
    revenueChange: pct(totalRevenue, prevRevenue),
    ordersChange: pct(ordersCount, prevOrders),
    usersChange: pct(activeUsers, prevUsers),
  };
}

// ─── Chart Data ───────────────────────────────────────────────────────────────

export function buildTrendData(records: DataRecord[]): TrendDataPoint[] {
  const monthMap = new Map<string, TrendDataPoint>();

  for (const r of records) {
    const month = r.date.slice(0, 7); // "2024-01"
    const label = format(parseISO(month + "-01"), "MMM yyyy");

    if (!monthMap.has(month)) {
      monthMap.set(month, { month: label, revenue: 0, orders: 0, users: 0 });
    }
    const entry = monthMap.get(month)!;
    entry.revenue += r.revenue;
    entry.orders += r.orders;
    entry.users += r.users;
  }

  return Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);
}

export function buildCategoryData(records: DataRecord[]): CategoryDataPoint[] {
  const catMap = new Map<string, number>();
  const total = records.reduce((acc, r) => acc + r.revenue, 0);

  for (const r of records) {
    catMap.set(r.category, (catMap.get(r.category) ?? 0) + r.revenue);
  }

  return Array.from(catMap.entries())
    .map(([category, value]) => ({
      category,
      value,
      percentage: total > 0 ? (value / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

export function buildRegionData(records: DataRecord[]): RegionDataPoint[] {
  const regionMap = new Map<string, RegionDataPoint>();

  for (const r of records) {
    if (!regionMap.has(r.region)) {
      regionMap.set(r.region, { region: r.region, revenue: 0, orders: 0 });
    }
    const entry = regionMap.get(r.region)!;
    entry.revenue += r.revenue;
    entry.orders += r.orders;
  }

  return Array.from(regionMap.values()).sort((a, b) => b.revenue - a.revenue);
}

// ─── Mock Data Generator ──────────────────────────────────────────────────────

const CATEGORIES: Category[] = ["Electronics", "Grocery", "Fashion", "Furniture", "Other"];
const REGIONS: Region[] = ["North", "South", "East", "West"];
const STATUSES: Status[] = ["completed", "completed", "completed", "completed", "pending", "pending", "cancelled", "refunded"];

export function generateMockData(count = 500): DataRecord[] {
  const records: DataRecord[] = [];
  const now = new Date();
  
  // Base parameters for realistic growth
  let baseUsers = 500;
  
  for (let i = 0; i < count; i++) {
    // Generate dates over the past year, but skewed slightly towards recent
    const daysAgo = Math.floor(Math.pow(Math.random(), 1.5) * 365);
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    
    // Seasonal factor: higher in Q4, lower in summer
    const month = date.getMonth();
    const isHolidaySeason = month >= 10; // Nov, Dec
    const isSummer = month >= 5 && month <= 7; // Jun, Jul, Aug
    let seasonalMultipler = 1.0;
    if (isHolidaySeason) seasonalMultipler = 1.6;
    if (isSummer) seasonalMultipler = 0.8;
    
    // Growth factor: things generally increase over time
    const growthFactor = 1 + ((365 - daysAgo) / 365) * 0.5;
    
    const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    
    // Realistic revenue distributions
    let baseRev = 0;
    switch(category) {
      case "Electronics": baseRev = 800 + Math.random() * 2000; break;
      case "Furniture": baseRev = 400 + Math.random() * 1500; break;
      case "Fashion": baseRev = 50 + Math.random() * 250; break;
      case "Grocery": baseRev = 20 + Math.random() * 100; break;
      default: baseRev = 30 + Math.random() * 150; break;
    }
    
    const revenue = baseRev * seasonalMultipler * growthFactor;
    
    // Correlation: higher revenue often means fewer orders (expensive items) or just more volume
    // But let's just make orders roughly correlated with revenue, adjusted by category
    const avgOrderVal = category === "Electronics" ? 250 : category === "Furniture" ? 300 : category === "Fashion" ? 60 : 30;
    const orders = Math.max(1, Math.round((revenue / avgOrderVal) * (0.8 + Math.random() * 0.4)));
    
    // Users: naturally grows, correlates slightly with orders
    const users = Math.round(orders * (1.2 + Math.random() * 0.8));

    records.push({
      id: generateId(),
      date: format(date, "yyyy-MM-dd"),
      revenue: Math.round(revenue * 100) / 100,
      orders,
      category,
      region: REGIONS[Math.floor(Math.random() * REGIONS.length)],
      users,
      status: STATUSES[Math.floor(Math.random() * STATUSES.length)], // More 'completed'
      source: "mock",
    });
  }

  return records.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
}
