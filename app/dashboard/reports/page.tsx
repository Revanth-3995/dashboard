"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Download,
  FileSpreadsheet,
  BarChart3,
  TrendingUp,
  PieChart,
  Table2,
  Layers,
  Filter,
  Clock,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useDashboardStore } from "@/store/dashboard";
import {
  buildTrendData,
  buildCategoryData,
  buildRegionData,
} from "@/lib/transform";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

type ExportFormat = "csv" | "json";
type ReportType = "full" | "summary" | "trend" | "category" | "region";

interface ReportConfig {
  id: ReportType;
  label: string;
  description: string;
  icon: React.ElementType;
  rowEstimate: (count: number, months?: number) => string;
  color: string;
  accentRgb: string;
}

const tooltipStyle: React.CSSProperties = {
  background: "rgba(8,15,35,0.95)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: "12px",
  color: "hsl(210, 20%, 98%)",
  fontSize: "12px",
  padding: "10px 14px",
  boxShadow: "0 20px 40px -8px rgba(0,0,0,0.6)",
};

const REPORT_CONFIGS: ReportConfig[] = [
  {
    id: "full",
    label: "Full Data Export",
    description: "All filtered records with every field",
    icon: Table2,
    rowEstimate: (n) => `${formatNumber(n)} rows`,
    color: "hsl(212, 100%, 65%)",
    accentRgb: "99,179,237",
  },
  {
    id: "summary",
    label: "KPI Summary",
    description: "Revenue, orders, users, and growth metrics",
    icon: BarChart3,
    rowEstimate: () => "7 metrics",
    color: "hsl(160, 60%, 52%)",
    accentRgb: "52,211,153",
  },
  {
    id: "trend",
    label: "Monthly Trend",
    description: "Revenue and orders broken out by month",
    icon: TrendingUp,
    rowEstimate: (_n, months = 0) => `${months} months`,
    color: "hsl(265, 80%, 70%)",
    accentRgb: "168,85,247",
  },
  {
    id: "category",
    label: "Category Breakdown",
    description: "Revenue and share per product category",
    icon: PieChart,
    rowEstimate: () => "5 categories",
    color: "hsl(38, 92%, 60%)",
    accentRgb: "251,191,36",
  },
  {
    id: "region",
    label: "Regional Performance",
    description: "Revenue and order volume by region",
    icon: Layers,
    rowEstimate: () => "4 regions",
    color: "hsl(340, 80%, 62%)",
    accentRgb: "251,113,133",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function rowsToCSV(headers: string[], rows: (string | number)[][]): string {
  const escape = (v: string | number) => {
    const s = String(v);
    return s.includes(",") || s.includes('"') || s.includes("\n")
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  return [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
}

function downloadCSV(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadJSON(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Animation Variants ───────────────────────────────────────────────────────

const stagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20, scale: 0.96, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number] },
  },
};

// ─── Glass Panel ──────────────────────────────────────────────────────────────

const glassStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.07)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.07), 0 24px 48px -12px rgba(0,0,0,0.4)",
};

// ─── Glass Section Wrapper ─────────────────────────────────────────────────────

function GlassSection({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -1, transition: { duration: 0.2 } }}
      className={cn("rounded-2xl overflow-hidden transition-shadow duration-300 hover:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.4)]", className)}
      style={{ ...glassStyle, ...style }}
    >
      {children}
    </motion.div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const { filteredRecords, kpis, filters } = useDashboardStore();
  const [selectedReport, setSelectedReport] = useState<ReportType>("full");
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [exporting, setExporting] = useState(false);

  const trendData = useMemo(() => buildTrendData(filteredRecords), [filteredRecords]);
  const categoryData = useMemo(() => buildCategoryData(filteredRecords), [filteredRecords]);
  const regionData = useMemo(() => buildRegionData(filteredRecords), [filteredRecords]);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (filters.dateFrom || filters.dateTo) n++;
    if (filters.categories.length) n++;
    if (filters.regions.length) n++;
    if (filters.statuses.length) n++;
    if (filters.searchQuery) n++;
    return n;
  }, [filters]);

  const selectedConfig = REPORT_CONFIGS.find((r) => r.id === selectedReport)!;

  const handleExport = async () => {
    if (!filteredRecords.length) {
      toast.error("No data to export. Adjust your filters.");
      return;
    }
    setExporting(true);
    const date = new Date().toISOString().split("T")[0];
    try {
      await new Promise((r) => setTimeout(r, 400));
      if (selectedReport === "full") {
        const headers = ["id", "date", "revenue", "orders", "users", "category", "region", "status", "source"];
        const rows = filteredRecords.map((r) =>
          headers.map((h) => r[h as keyof typeof r] as string | number)
        );
        if (format === "json") downloadJSON(`pulse_full_${date}.json`, filteredRecords);
        else downloadCSV(`pulse_full_${date}.csv`, rowsToCSV(headers, rows));
      } else if (selectedReport === "summary") {
        if (!kpis) { toast.error("KPI data not available."); return; }
        const headers = ["Metric", "Value"];
        const rows: [string, string][] = [
          ["Total Revenue", formatCurrency(kpis.totalRevenue)],
          ["Total Orders", String(kpis.ordersCount)],
          ["Active Users", String(kpis.activeUsers)],
          ["Revenue Growth %", formatPercent(kpis.revenueChange)],
          ["Orders Growth %", formatPercent(kpis.ordersChange)],
          ["Users Growth %", formatPercent(kpis.usersChange)],
          ["Overall Growth %", formatPercent(kpis.growthPercent)],
        ];
        if (format === "json") downloadJSON(`pulse_summary_${date}.json`, Object.fromEntries(rows));
        else downloadCSV(`pulse_summary_${date}.csv`, rowsToCSV(headers, rows));
      } else if (selectedReport === "trend") {
        const headers = ["Month", "Revenue", "Orders", "Users"];
        const rows = trendData.map((d) => [d.month, d.revenue, d.orders, d.users]);
        if (format === "json") downloadJSON(`pulse_trend_${date}.json`, trendData);
        else downloadCSV(`pulse_trend_${date}.csv`, rowsToCSV(headers, rows));
      } else if (selectedReport === "category") {
        const headers = ["Category", "Revenue", "Share %"];
        const rows = categoryData.map((d) => [d.category, d.value, d.percentage.toFixed(1)]);
        if (format === "json") downloadJSON(`pulse_category_${date}.json`, categoryData);
        else downloadCSV(`pulse_category_${date}.csv`, rowsToCSV(headers, rows));
      } else if (selectedReport === "region") {
        const headers = ["Region", "Revenue", "Orders"];
        const rows = regionData.map((d) => [d.region, d.revenue, d.orders]);
        if (format === "json") downloadJSON(`pulse_region_${date}.json`, regionData);
        else downloadCSV(`pulse_region_${date}.csv`, rowsToCSV(headers, rows));
      }
      toast.success(`${selectedConfig.label} exported as ${format.toUpperCase()}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* ── Page header ── */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      >
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">Export</p>
        <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
          Reports
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Generate and download reports from your filtered dataset.
        </p>
      </motion.div>

      <AnimatePresence>
        {activeFilterCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: 8, height: 0 }}
            className="flex items-center gap-2 text-xs px-4 py-2.5 rounded-xl border border-primary/20 bg-primary/5 text-primary w-fit"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>
              {activeFilterCount} active filter{activeFilterCount !== 1 ? "s" : ""} — exports reflect
              filtered data ({formatNumber(filteredRecords.length)} records)
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div variants={stagger} initial="hidden" animate="show" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Report type selector */}
        <motion.div variants={fadeUp} className="lg:col-span-2 space-y-3">
          <h2 className="text-sm font-semibold text-foreground mb-4">Select Report Type</h2>
          {REPORT_CONFIGS.map((config) => {
            const Icon = config.icon;
            const isSelected = selectedReport === config.id;
            return (
              <motion.button
                key={config.id}
                onClick={() => setSelectedReport(config.id)}
                whileHover={{ x: 2, transition: { duration: 0.15 } }}
                whileTap={{ scale: 0.99 }}
                className="w-full flex items-center gap-4 px-5 py-4 rounded-2xl text-left transition-all duration-200 group relative overflow-hidden"
                style={
                  isSelected
                    ? {
                      ...glassStyle,
                      borderColor: `rgba(${config.accentRgb},0.25)`,
                      background: `rgba(${config.accentRgb},0.05)`,
                      boxShadow: `0 0 0 1px rgba(${config.accentRgb},0.15), inset 0 1px 0 rgba(${config.accentRgb},0.08)`,
                    }
                    : { ...glassStyle }
                }
              >
                {/* Hover glow */}
                {isSelected && (
                  <div
                    className="absolute inset-0 pointer-events-none rounded-2xl"
                    style={{
                      background: `radial-gradient(ellipse 120% 80% at 0% 50%, rgba(${config.accentRgb},0.06), transparent 70%)`,
                    }}
                  />
                )}
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300"
                  style={{
                    backgroundColor: `rgba(${config.accentRgb},0.12)`,
                    boxShadow: isSelected ? `0 0 16px rgba(${config.accentRgb},0.2)` : "none",
                  }}
                >
                  <Icon
                    className="w-5 h-5"
                    style={{
                      color: config.color,
                      filter: isSelected ? `drop-shadow(0 0 6px ${config.color})` : "none",
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0 relative z-10">
                  <p className="text-sm font-semibold text-foreground">{config.label}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{config.description}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0 relative z-10">
                  <span className="text-xs text-muted-foreground font-mono">
                    {config.rowEstimate(filteredRecords.length, trendData.length)}
                  </span>
                  <div
                    className={cn(
                      "w-4 h-4 rounded-full border-2 transition-all duration-200",
                      isSelected ? "border-primary bg-primary scale-110" : "border-border/50"
                    )}
                  />
                </div>
              </motion.button>
            );
          })}
        </motion.div>

        {/* Export panel */}
        <motion.div variants={fadeUp} className="space-y-4">
          {/* Format selector */}
          <GlassSection className="p-5 space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Export Format</h2>
            <div className="space-y-2">
              {(["csv", "json"] as ExportFormat[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all duration-150"
                  style={
                    format === f
                      ? { background: "rgba(99,179,237,0.06)", border: "1px solid rgba(99,179,237,0.2)" }
                      : { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }
                  }
                >
                  {f === "csv" ? (
                    <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <FileSpreadsheet className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-foreground uppercase">{f}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {f === "csv" ? "Spreadsheet-compatible" : "Machine-readable"}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "ml-auto w-3.5 h-3.5 rounded-full border-2 transition-all",
                      format === f ? "border-primary bg-primary" : "border-border/50"
                    )}
                  />
                </button>
              ))}
            </div>
          </GlassSection>

          {/* Preview */}
          <GlassSection className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Preview</h2>
            <div className="space-y-2 text-xs">
              {[
                ["Report", selectedConfig.label],
                ["Format", format.toUpperCase()],
                ["Rows", selectedConfig.rowEstimate(filteredRecords.length, trendData.length)],
                ["Filters", activeFilterCount > 0 ? `${activeFilterCount} active` : "None"],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between">
                  <span className="text-muted-foreground">{label}</span>
                  <span
                    className={cn(
                      "font-medium",
                      label === "Filters" && activeFilterCount > 0 ? "text-primary" : "text-foreground"
                    )}
                  >
                    {val}
                  </span>
                </div>
              ))}
            </div>
            {filteredRecords.length === 0 && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-destructive/10 text-destructive text-xs">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>No data matches current filters</span>
              </div>
            )}
          </GlassSection>

          <motion.button
            onClick={handleExport}
            disabled={exporting || filteredRecords.length === 0}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className={cn(
              "w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200",
              "bg-primary text-primary-foreground",
              "shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30",
              "disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
            )}
          >
            {exporting ? (
              <>
                <Clock className="w-4 h-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download {format.toUpperCase()}
              </>
            )}
          </motion.button>
        </motion.div>
      </motion.div>

      {/* Data previews */}
      <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
        <motion.h2 variants={fadeUp} className="text-sm font-semibold text-foreground">
          Data Preview
        </motion.h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category table */}
          <GlassSection className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <PieChart className="w-4 h-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Category Revenue</h3>
            </div>
            {categoryData.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No data</p>
            ) : (
              <div className="space-y-3">
                {categoryData.map((c) => (
                  <div key={c.category} className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-20 shrink-0">{c.category}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${c.percentage}%` }}
                        transition={{ duration: 0.7, ease: "easeOut" }}
                        className="h-full rounded-full bg-primary"
                        style={{
                          boxShadow: "0 0 8px rgba(99,179,237,0.4)",
                        }}
                      />
                    </div>
                    <span className="text-xs font-mono text-foreground w-14 text-right shrink-0">
                      {formatCurrency(c.value, true)}
                    </span>
                    <span className="text-xs text-muted-foreground w-10 text-right shrink-0">
                      {c.percentage.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </GlassSection>

          {/* Region bar chart */}
          <GlassSection className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-4 h-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Revenue by Region</h3>
            </div>
            {regionData.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No data</p>
            ) : (
              <div style={{ filter: "drop-shadow(0 0 8px rgba(99,179,237,0.2))" }}>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={regionData} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="2 6" stroke="rgba(255,255,255,0.04)" />
                    <XAxis
                      dataKey="region"
                      tick={{ fontSize: 11, fill: "hsl(215, 15%, 60%)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "hsl(215, 15%, 60%)" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCurrency(v, true)}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v: number) => [formatCurrency(v), "Revenue"]}
                    />
                    <defs>
                      <linearGradient id="rptBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(212,100%,65%)" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="hsl(212,100%,65%)" stopOpacity={0.4} />
                      </linearGradient>
                    </defs>
                    <Bar dataKey="revenue" fill="url(#rptBarGrad)" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </GlassSection>
        </div>

        {/* Sample records table */}
        <GlassSection>
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              <Table2 className="w-4 h-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Sample Records</h3>
            </div>
            <span className="text-xs text-muted-foreground">
              First 8 of {formatNumber(filteredRecords.length)}
            </span>
          </div>
          {filteredRecords.length === 0 ? (
            <div className="py-12 flex flex-col items-center gap-2">
              <AlertCircle className="w-8 h-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No records match the current filters</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/[0.06]" style={{ background: "rgba(255,255,255,0.02)" }}>
                    {["Date", "Revenue", "Orders", "Category", "Region", "Status"].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 text-left font-semibold text-muted-foreground uppercase tracking-wider text-[10px]"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.slice(0, 8).map((r, i) => (
                    <motion.tr
                      key={r.id}
                      initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{
                        duration: 0.35,
                        delay: i * 0.04,
                        ease: [0.25, 0.46, 0.45, 0.94],
                      }}
                      className={cn(
                        "border-b border-white/[0.04] transition-colors hover:bg-white/[0.03]",
                        i % 2 === 1 && "bg-white/[0.015]"
                      )}
                    >
                      <td className="px-4 py-2.5 font-mono text-muted-foreground">{r.date}</td>
                      <td className="px-4 py-2.5 font-semibold text-foreground">
                        {formatCurrency(r.revenue)}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{r.orders}</td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded-md bg-white/[0.05] text-muted-foreground">
                          {r.category}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">{r.region}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide",
                            {
                              "bg-emerald-500/10 text-emerald-400": r.status === "completed",
                              "bg-amber-500/10 text-amber-400": r.status === "pending",
                              "bg-red-500/10 text-red-400": r.status === "cancelled",
                              "bg-blue-500/10 text-blue-400": r.status === "refunded",
                            }
                          )}
                        >
                          {r.status}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassSection>
      </motion.div>
    </div>
  );
}