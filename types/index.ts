// Unified data schema that all sources normalize into
export interface DataRecord {
  id: string;
  date: string; // ISO string
  revenue: number;
  orders: number;
  category: Category;
  region: Region;
  users: number;
  status: Status;
  source: DataSource;
  [key: string]: unknown; // allow extra fields
}

export type Category = "Electronics" | "Grocery" | "Fashion" | "Furniture" | "Other";
export type Region = "North" | "South" | "East" | "West";
export type Status = "completed" | "pending" | "cancelled" | "refunded";
export type DataSource = "google-sheets-sales" | "google-sheets-users" | "csv-upload" | "excel-upload" | "mock";

// KPI derived types
export interface KPIData {
  totalRevenue: number;
  ordersCount: number;
  activeUsers: number;
  growthPercent: number;
  revenueChange: number;
  ordersChange: number;
  usersChange: number;
}

// Chart data types
export interface TrendDataPoint {
  month: string;
  revenue: number;
  orders: number;
  users: number;
}

export interface CategoryDataPoint {
  category: string;
  value: number;
  percentage: number;
}

export interface RegionDataPoint {
  region: string;
  revenue: number;
  orders: number;
}

// Filter state
export interface FilterState {
  dateFrom: string | null;
  dateTo: string | null;
  categories: Category[];
  regions: Region[];
  statuses: Status[];
  sources: DataSource[];
  searchQuery: string;
}

// Google Sheets config
export interface SheetConfig {
  id: string;
  name: string;
  range: string;
  schema: "sales" | "users";
}

// Upload state
export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: "csv" | "xlsx";
  status: "parsing" | "ready" | "error";
  recordCount: number;
  errorMessage?: string;
}

// Validation result
export interface ValidationResult {
  valid: boolean;
  warnings: string[];
  errors: string[];
  normalizedRows: number;
  skippedRows: number;
}
