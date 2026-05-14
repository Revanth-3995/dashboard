/**
 * Test Dataset Generator for Pulse Analytics Dashboard
 * Run: node test-data/generate-datasets.js
 * 
 * Generates all CSV datasets for testing upload, validation, filtering,
 * performance, and edge-case scenarios.
 */

const fs = require("fs");
const path = require("path");

const OUT_DIR = path.join(__dirname);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}

function pick(arr) {
  return arr[randInt(0, arr.length - 1)];
}

function formatDate(d) {
  return d.toISOString().split("T")[0];
}

function dateInRange(startDate, endDate) {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  return new Date(start + Math.random() * (end - start));
}

function csvEscape(val) {
  if (val === null || val === undefined) return "";
  const s = String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCSV(headers, rows) {
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(row.map(csvEscape).join(","));
  }
  return lines.join("\n");
}

function writeCSV(filename, content) {
  const filepath = path.join(OUT_DIR, filename);
  fs.writeFileSync(filepath, content, "utf-8");
  console.log(`  ✓ ${filename} (${content.split("\n").length - 1} rows)`);
}

// ─── Domain Constants ─────────────────────────────────────────────────────────

const CATEGORIES = ["Electronics", "Grocery", "Fashion", "Furniture", "Other"];
const REGIONS = ["North", "South", "East", "West"];
const STATUSES = ["completed", "pending", "cancelled", "refunded"];

// Weighted status distribution (realistic: most orders complete)
const STATUS_WEIGHTS = [
  { status: "completed", weight: 0.62 },
  { status: "pending", weight: 0.18 },
  { status: "cancelled", weight: 0.12 },
  { status: "refunded", weight: 0.08 },
];

function weightedStatus() {
  const r = Math.random();
  let cumulative = 0;
  for (const { status, weight } of STATUS_WEIGHTS) {
    cumulative += weight;
    if (r <= cumulative) return status;
  }
  return "completed";
}

// Category revenue profiles (realistic price distributions)
const CATEGORY_PROFILES = {
  Electronics: { avgRev: 1200, stdDev: 800, minOrders: 1, maxOrders: 8, avgUsers: 45 },
  Grocery: { avgRev: 65, stdDev: 35, minOrders: 5, maxOrders: 40, avgUsers: 120 },
  Fashion: { avgRev: 150, stdDev: 90, minOrders: 2, maxOrders: 15, avgUsers: 75 },
  Furniture: { avgRev: 850, stdDev: 500, minOrders: 1, maxOrders: 5, avgUsers: 20 },
  Other: { avgRev: 80, stdDev: 50, minOrders: 1, maxOrders: 12, avgUsers: 30 },
};

// Box-Muller for normal distribution
function normalRandom(mean, stdDev) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return z * stdDev + mean;
}

function generateRealisticRow(date, source = "mock") {
  const category = pick(CATEGORIES);
  const profile = CATEGORY_PROFILES[category];

  // Seasonal multiplier
  const month = date.getMonth();
  let seasonal = 1.0;
  if (month === 10 || month === 11) seasonal = 1.55; // Nov-Dec holiday
  if (month === 0) seasonal = 1.2; // Jan post-holiday
  if (month >= 5 && month <= 7) seasonal = 0.82; // Summer dip

  // Day-of-week effect (weekends slightly higher for consumer)
  const dow = date.getDay();
  const dowFactor = (dow === 0 || dow === 6) ? 1.15 : 1.0;

  // Growth over time (newer data slightly higher)
  const daysSinceStart = (date.getTime() - new Date("2024-06-01").getTime()) / (86400 * 1000);
  const growth = 1.0 + Math.max(0, daysSinceStart / 365) * 0.25;

  const revenue = Math.max(5, normalRandom(profile.avgRev * seasonal * dowFactor * growth, profile.stdDev));
  const orders = Math.max(1, Math.round(normalRandom(
    (profile.minOrders + profile.maxOrders) / 2 * seasonal,
    (profile.maxOrders - profile.minOrders) / 4
  )));
  const users = Math.max(1, Math.round(normalRandom(profile.avgUsers * growth, profile.avgUsers * 0.3)));

  return {
    date: formatDate(date),
    revenue: Math.round(revenue * 100) / 100,
    orders,
    category,
    region: pick(REGIONS),
    users,
    status: weightedStatus(),
    source,
  };
}


// ═══════════════════════════════════════════════════════════════════════════════
// 1. CLEAN SALES DATASET (200 rows)
// ═══════════════════════════════════════════════════════════════════════════════

function generateCleanSales() {
  const headers = ["date", "revenue", "orders", "category", "region", "users", "status"];
  const rows = [];

  for (let i = 0; i < 200; i++) {
    const date = dateInRange("2024-06-01", "2025-05-14");
    const row = generateRealisticRow(date);
    rows.push([row.date, row.revenue, row.orders, row.category, row.region, row.users, row.status]);
  }

  // Sort by date descending
  rows.sort((a, b) => b[0].localeCompare(a[0]));
  writeCSV("01_clean_sales.csv", toCSV(headers, rows));
}


// ═══════════════════════════════════════════════════════════════════════════════
// 2. MISSING / NULL VALUES DATASET (80 rows)
// ═══════════════════════════════════════════════════════════════════════════════

function generateMissingValues() {
  const headers = ["date", "revenue", "orders", "category", "region", "users", "status"];
  const rows = [];

  for (let i = 0; i < 80; i++) {
    const date = dateInRange("2024-09-01", "2025-05-14");
    const row = generateRealisticRow(date);
    const values = [row.date, row.revenue, row.orders, row.category, row.region, row.users, row.status];

    // Introduce specific missing patterns
    if (i % 10 === 0) values[0] = "";          // Missing date
    if (i % 8 === 0) values[1] = "";           // Missing revenue
    if (i % 12 === 0) values[2] = "";          // Missing orders
    if (i % 15 === 0) values[3] = "";          // Missing category
    if (i % 11 === 0) values[4] = "";          // Missing region
    if (i % 9 === 0) values[5] = "";           // Missing users
    if (i % 13 === 0) values[6] = "";          // Missing status
    if (i === 25) { values[0] = ""; values[1] = ""; values[3] = ""; } // Multiple missing
    if (i === 50) { values[1] = "N/A"; }       // Invalid revenue value
    if (i === 55) { values[2] = "abc"; }       // Non-numeric orders
    if (i === 60) { values[5] = "-5"; }        // Negative users
    if (i === 65) { values[1] = "-100.50"; }   // Negative revenue

    rows.push(values);
  }

  writeCSV("02_missing_values.csv", toCSV(headers, rows));
}


// ═══════════════════════════════════════════════════════════════════════════════
// 3. INVALID SCHEMA DATASET (50 rows)
// ═══════════════════════════════════════════════════════════════════════════════

function generateInvalidSchema() {
  // Wrong column names — tests alias mapping robustness
  const headers = ["order_date", "total", "quantity", "product_category", "zone", "customer_count", "state"];
  const rows = [];

  for (let i = 0; i < 50; i++) {
    const date = dateInRange("2024-06-01", "2025-05-14");
    const row = generateRealisticRow(date);
    rows.push([
      row.date,
      row.revenue,
      row.orders,
      row.category,
      row.region,
      row.users,
      row.status,
    ]);
  }

  writeCSV("03_invalid_schema_aliased.csv", toCSV(headers, rows));

  // Completely wrong schema — should fail or map everything to defaults
  const badHeaders = ["timestamp_unix", "gross_profit", "sku_count", "department", "city", "session_count", "fulfillment"];
  const badRows = [];

  for (let i = 0; i < 30; i++) {
    const date = dateInRange("2024-06-01", "2025-05-14");
    const row = generateRealisticRow(date);
    badRows.push([
      Math.floor(new Date(row.date).getTime() / 1000), // unix timestamp
      row.revenue,
      row.orders,
      pick(["Dept A", "Dept B", "Dept C"]), // non-matching categories
      pick(["New York", "London", "Tokyo"]), // non-matching regions
      row.users,
      pick(["shipped", "returned", "processing"]), // non-matching statuses
    ]);
  }

  writeCSV("03_invalid_schema_bad.csv", toCSV(badHeaders, badRows));

  // Malformed CSV — extra/missing columns
  const malformedLines = [
    "date,revenue,orders,category,region,users,status",
    "2025-01-15,1200.50,5,Electronics,North,45,completed",
    "2025-01-14,800.00,3,Fashion,South,30",              // Missing status
    "2025-01-13,500,2,Grocery,East,20,pending,extra_col", // Extra column
    "2025-01-12,,,,,,",                                    // All empty
    ",,,",                                                  // Fewer columns
    "2025-01-11,not_a_number,abc,Unknown,Nowhere,-1,invalid_status",
    "2025-01-10,1500.75,8,Electronics,West,60,completed",
  ];

  fs.writeFileSync(path.join(OUT_DIR, "03_malformed_structure.csv"), malformedLines.join("\n"), "utf-8");
  console.log(`  ✓ 03_malformed_structure.csv (${malformedLines.length - 1} rows)`);
}


// ═══════════════════════════════════════════════════════════════════════════════
// 4. DUPLICATE-HEAVY DATASET (120 rows, ~40 actual unique)
// ═══════════════════════════════════════════════════════════════════════════════

function generateDuplicates() {
  const headers = ["date", "revenue", "orders", "category", "region", "users", "status"];

  // Generate 40 unique rows
  const uniqueRows = [];
  for (let i = 0; i < 40; i++) {
    const date = dateInRange("2025-01-01", "2025-05-14");
    const row = generateRealisticRow(date);
    uniqueRows.push([row.date, row.revenue, row.orders, row.category, row.region, row.users, row.status]);
  }

  // Now duplicate them
  const allRows = [...uniqueRows];

  // Triple some rows
  for (let i = 0; i < 15; i++) {
    allRows.push([...uniqueRows[i]]);
    allRows.push([...uniqueRows[i]]);
  }

  // Double some rows
  for (let i = 15; i < 30; i++) {
    allRows.push([...uniqueRows[i]]);
  }

  // Add some near-duplicates (same date/revenue/orders but different region)
  for (let i = 0; i < 10; i++) {
    const base = [...uniqueRows[i]];
    base[4] = pick(REGIONS.filter(r => r !== base[4])); // different region
    allRows.push(base);
  }

  // Shuffle
  allRows.sort(() => Math.random() - 0.5);

  writeCSV("04_duplicates.csv", toCSV(headers, allRows));
}


// ═══════════════════════════════════════════════════════════════════════════════
// 5. LARGE PERFORMANCE DATASET (3500 rows)
// ═══════════════════════════════════════════════════════════════════════════════

function generateLargeDataset() {
  const headers = ["date", "revenue", "orders", "category", "region", "users", "status"];
  const rows = [];

  for (let i = 0; i < 3500; i++) {
    const date = dateInRange("2023-01-01", "2025-05-14");
    const row = generateRealisticRow(date);
    rows.push([row.date, row.revenue, row.orders, row.category, row.region, row.users, row.status]);
  }

  rows.sort((a, b) => b[0].localeCompare(a[0]));
  writeCSV("05_large_performance.csv", toCSV(headers, rows));
}


// ═══════════════════════════════════════════════════════════════════════════════
// 6. GOOGLE SHEETS SIMULATION — Sales Schema (150 rows)
// ═══════════════════════════════════════════════════════════════════════════════

function generateSheetsSales() {
  // Uses column names that match what the Google Sheets "sales" schema expects
  const headers = ["date", "revenue", "orders", "category", "region", "users", "status"];
  const rows = [];

  // Generate a realistic SaaS B2C sales funnel
  const productLines = ["Electronics", "Fashion", "Grocery", "Furniture"];

  for (let i = 0; i < 150; i++) {
    const date = dateInRange("2024-07-01", "2025-05-14");
    const category = pick(productLines);
    const profile = CATEGORY_PROFILES[category];

    const month = date.getMonth();
    let seasonal = 1.0;
    if (month >= 10) seasonal = 1.5;
    if (month >= 5 && month <= 7) seasonal = 0.85;

    const revenue = Math.max(10, normalRandom(profile.avgRev * seasonal, profile.stdDev));
    const orders = Math.max(1, Math.round(normalRandom(
      (profile.minOrders + profile.maxOrders) / 2,
      (profile.maxOrders - profile.minOrders) / 5
    )));
    const users = Math.max(1, Math.round(normalRandom(profile.avgUsers, profile.avgUsers * 0.2)));

    rows.push([
      formatDate(date),
      Math.round(revenue * 100) / 100,
      orders,
      category,
      pick(REGIONS),
      users,
      weightedStatus(),
    ]);
  }

  rows.sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  writeCSV("06_sheets_sales.csv", toCSV(headers, rows));
}


// ═══════════════════════════════════════════════════════════════════════════════
// 7. GOOGLE SHEETS SIMULATION — Users Schema (120 rows)
//    Uses different column names to test normalization
// ═══════════════════════════════════════════════════════════════════════════════

function generateSheetsUsers() {
  const headers = ["signup_date", "ltv", "purchases", "segment", "country", "active_users", "account_status"];
  const rows = [];

  const segments = ["Electronics", "Fashion", "Grocery", "Furniture", "Other"];
  const countries = ["North", "South", "East", "West"];
  const accountStatuses = ["completed", "pending", "cancelled"];

  for (let i = 0; i < 120; i++) {
    const signupDate = dateInRange("2024-06-01", "2025-05-14");

    const segment = pick(segments);
    const ltv = Math.round(rand(50, 5000) * 100) / 100;
    const purchases = randInt(0, 25);
    const activeUsers = randInt(1, 300);

    // Weight account status
    const statusRoll = Math.random();
    const accountStatus = statusRoll < 0.7 ? "completed" : statusRoll < 0.9 ? "pending" : "cancelled";

    rows.push([
      formatDate(signupDate),
      ltv,
      purchases,
      segment,
      pick(countries),
      activeUsers,
      accountStatus,
    ]);
  }

  rows.sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  writeCSV("07_sheets_users.csv", toCSV(headers, rows));
}


// ═══════════════════════════════════════════════════════════════════════════════
// 8. EDGE CASE TESTING DATASET
// ═══════════════════════════════════════════════════════════════════════════════

function generateEdgeCases() {
  const headers = ["date", "revenue", "orders", "category", "region", "users", "status"];
  const rows = [
    // Extreme values
    ["2025-05-01", "0", "0", "Electronics", "North", "0", "completed"],
    ["2025-05-01", "999999.99", "9999", "Fashion", "South", "50000", "completed"],
    ["2025-05-01", "0.01", "1", "Grocery", "East", "1", "pending"],

    // Boundary dates
    ["2020-01-01", "100", "5", "Electronics", "North", "10", "completed"],
    ["2030-12-31", "200", "3", "Fashion", "South", "20", "pending"],
    ["1999-01-01", "50", "1", "Other", "West", "5", "cancelled"],

    // Special characters in data
    ["2025-03-15", "1500", "10", "Electronics", "North", "40", "completed"],

    // Case variations (should normalize correctly)
    ["2025-04-01", "300", "5", "electronics", "north", "15", "COMPLETED"],
    ["2025-04-02", "400", "6", "FASHION", "SOUTH", "20", "Pending"],
    ["2025-04-03", "150", "3", "grocery", "east", "10", "Cancelled"],

    // Different date formats (should parse correctly)
    ["05/01/2025", "500", "8", "Electronics", "West", "30", "completed"],
    ["01/05/2025", "600", "4", "Furniture", "North", "25", "completed"],
    ["2025/03/20", "450", "7", "Fashion", "South", "35", "pending"],
    ["Mar 15, 2025", "700", "9", "Grocery", "East", "50", "completed"],

    // Whitespace issues
    ["  2025-02-10  ", "  850  ", " 12 ", " Electronics ", " North ", " 40 ", " completed "],
    ["2025-02-11", " $1,200.50 ", "15", "Fashion", "South", "55", "pending"],

    // Currency symbols
    ["2025-01-20", "$2500", "20", "Electronics", "North", "80", "completed"],
    ["2025-01-21", "£1800", "15", "Furniture", "South", "60", "completed"],
    ["2025-01-22", "€900", "10", "Fashion", "East", "45", "pending"],
    ["2025-01-23", "₹75000", "30", "Grocery", "West", "100", "completed"],

    // Very long values
    ["2025-03-01", "1234567.89", "1", "Other", "North", "1", "refunded"],

    // Negative values
    ["2025-02-15", "-500", "5", "Electronics", "South", "20", "refunded"],
    ["2025-02-16", "300", "-3", "Fashion", "East", "-10", "cancelled"],

    // Zero-value records
    ["2025-04-10", "0", "0", "Grocery", "North", "0", "pending"],
    ["2025-04-11", "0.00", "0", "Other", "West", "0", "cancelled"],

    // Realistic single-day data
    ["2025-05-14", "2340.75", "18", "Electronics", "North", "95", "completed"],
    ["2025-05-14", "890.20", "12", "Fashion", "South", "65", "completed"],
    ["2025-05-14", "45.99", "30", "Grocery", "East", "180", "completed"],
    ["2025-05-14", "1750.00", "3", "Furniture", "West", "15", "pending"],
    ["2025-05-14", "120.50", "7", "Other", "North", "35", "completed"],
  ];

  writeCSV("08_edge_cases.csv", toCSV(headers, rows));
}


// ═══════════════════════════════════════════════════════════════════════════════
// 9. FILTER TESTING DATASET — Targeted for specific filter combos
// ═══════════════════════════════════════════════════════════════════════════════

function generateFilterTests() {
  const headers = ["date", "revenue", "orders", "category", "region", "users", "status"];
  const rows = [];

  // Block A: Only Electronics + North + completed (for combined filter isolation)
  for (let i = 0; i < 15; i++) {
    const date = dateInRange("2025-01-01", "2025-03-31");
    const rev = Math.round(rand(500, 3000) * 100) / 100;
    rows.push([formatDate(date), rev, randInt(1, 10), "Electronics", "North", randInt(10, 80), "completed"]);
  }

  // Block B: Only Grocery + South + pending
  for (let i = 0; i < 15; i++) {
    const date = dateInRange("2025-02-01", "2025-04-30");
    const rev = Math.round(rand(20, 120) * 100) / 100;
    rows.push([formatDate(date), rev, randInt(5, 40), "Grocery", "South", randInt(50, 200), "pending"]);
  }

  // Block C: Fashion + East + cancelled (Q1 only)
  for (let i = 0; i < 10; i++) {
    const date = dateInRange("2025-01-01", "2025-03-31");
    const rev = Math.round(rand(50, 300) * 100) / 100;
    rows.push([formatDate(date), rev, randInt(2, 15), "Fashion", "East", randInt(20, 100), "cancelled"]);
  }

  // Block D: Furniture + West + refunded (April only)
  for (let i = 0; i < 8; i++) {
    const date = dateInRange("2025-04-01", "2025-04-30");
    const rev = Math.round(rand(200, 2000) * 100) / 100;
    rows.push([formatDate(date), rev, randInt(1, 5), "Furniture", "West", randInt(5, 25), "refunded"]);
  }

  // Block E: Mixed for realistic noise
  for (let i = 0; i < 50; i++) {
    const date = dateInRange("2024-06-01", "2025-05-14");
    const row = generateRealisticRow(date);
    rows.push([row.date, row.revenue, row.orders, row.category, row.region, row.users, row.status]);
  }

  // Block F: Extreme date boundaries
  rows.push(["2024-06-01", "100", "2", "Other", "North", "10", "completed"]); // Oldest possible
  rows.push(["2025-05-14", "999", "99", "Electronics", "South", "500", "completed"]); // Latest possible

  rows.sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  writeCSV("09_filter_tests.csv", toCSV(headers, rows));
}


// ═══════════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════════

console.log("\n🔧 Generating test datasets for Pulse Analytics Dashboard\n");
console.log("─".repeat(55));

generateCleanSales();
generateMissingValues();
generateInvalidSchema();
generateDuplicates();
generateLargeDataset();
generateSheetsSales();
generateSheetsUsers();
generateEdgeCases();
generateFilterTests();

console.log("─".repeat(55));
console.log("\n✅ All datasets generated in:", OUT_DIR);
console.log("\nDataset summary:");
console.log("  01 — Clean sales (200 rows)");
console.log("  02 — Missing/null values (80 rows)");
console.log("  03 — Invalid schema: aliased, bad, malformed");
console.log("  04 — Duplicate-heavy (120 rows, ~40 unique)");
console.log("  05 — Large performance (3500 rows)");
console.log("  06 — Google Sheets sales schema (150 rows)");
console.log("  07 — Google Sheets users schema (120 rows)");
console.log("  08 — Edge cases (30 rows)");
console.log("  09 — Filter testing (100 rows)");
console.log("");
