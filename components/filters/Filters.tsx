"use client";

import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Filter, X, ChevronDown, Search, Calendar, AlertCircle, Download } from "lucide-react";
import { useDashboardStore } from "@/store/dashboard";
import { cn } from "@/lib/utils";
import type { Category, Region, Status } from "@/types";

const CATEGORIES: Category[] = ["Electronics", "Grocery", "Fashion", "Furniture", "Other"];
const REGIONS: Region[] = ["North", "South", "East", "West"];
const STATUSES: Status[] = ["completed", "pending", "cancelled", "refunded"];

const STATUS_BADGE: Record<string, string> = {
  completed: "text-emerald-500",
  pending: "text-amber-500",
  cancelled: "text-red-500",
  refunded: "text-blue-500",
};

// ─── Reusable Multi-Select Dropdown ───────────────────────────────────────────

function MultiSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  renderOption,
}: {
  label: string;
  options: T[];
  value: T[];
  onChange: (v: T[]) => void;
  renderOption?: (opt: T) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const toggle = useCallback(
    (opt: T) => {
      if (value.includes(opt)) {
        onChange(value.filter((v) => v !== opt));
      } else {
        onChange([...value, opt]);
      }
    },
    [value, onChange]
  );

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-all whitespace-nowrap",
          value.length > 0
            ? "border-primary/30 bg-primary/8 text-primary"
            : "border-border/40 bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        <span>{label}</span>
        {value.length > 0 && (
          <span className="bg-primary text-primary-foreground w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold">
            {value.length}
          </span>
        )}
        <ChevronDown
          className={cn("w-3 h-3 transition-transform duration-200", open ? "rotate-180" : "")}
        />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full mt-1.5 left-0 z-30 min-w-[160px] bg-card border border-border/40 rounded-xl shadow-xl p-1.5 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between px-3 py-1.5 mb-1">
                <button
                  onClick={() => onChange(value.length === options.length ? [] : [...options])}
                  className="text-[10px] font-bold text-primary hover:underline"
                >
                  {value.length === options.length ? "Clear all" : "Select all"}
                </button>
              </div>

              {options.map((opt) => (
                <button
                  key={opt}
                  onClick={() => toggle(opt)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors",
                    value.includes(opt)
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  )}
                >
                  <div
                    className={cn(
                      "w-3.5 h-3.5 rounded-sm border-2 flex items-center justify-center flex-shrink-0 transition-colors",
                      value.includes(opt)
                        ? "border-primary bg-primary"
                        : "border-border"
                    )}
                  >
                    {value.includes(opt) && (
                      <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M16.707 5.293a1 1 0 010 1.414L8.414 15l-4.121-4.121a1 1 0 011.414-1.414L8.414 12.172l7.879-7.879a1 1 0 011.414 0z" />
                      </svg>
                    )}
                  </div>
                  {renderOption ? renderOption(opt) : opt}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Active Filter Pill ────────────────────────────────────────────────────────

function FilterPill({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <motion.span
      layout
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
        "bg-primary/10 border border-primary/20 text-primary",
        "cursor-default select-none"
      )}
    >
      {label}
      <button
        onClick={onRemove}
        className="w-3.5 h-3.5 rounded-full flex items-center justify-center hover:bg-primary/20 transition-colors"
        aria-label={`Remove filter: ${label}`}
      >
        <X className="w-2.5 h-2.5" />
      </button>
    </motion.span>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN FILTERS
// ═══════════════════════════════════════════════════════════════════════════════

export function Filters() {
  const { filters, setFilter, resetFilters, filteredRecords, allRecords } = useDashboardStore();

  // Date validation
  const dateError = useMemo(() => {
    if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
      return "Start date cannot be after end date";
    }
    return null;
  }, [filters.dateFrom, filters.dateTo]);

  const handleDateFrom = useCallback(
    (val: string) => {
      const newVal = val || null;
      if (newVal && filters.dateTo && newVal > filters.dateTo) {
        setFilter("dateFrom", filters.dateTo);
        setFilter("dateTo", newVal);
      } else {
        setFilter("dateFrom", newVal);
      }
    },
    [filters.dateTo, setFilter]
  );

  const handleDateTo = useCallback(
    (val: string) => {
      const newVal = val || null;
      if (newVal && filters.dateFrom && newVal < filters.dateFrom) {
        setFilter("dateTo", filters.dateFrom);
        setFilter("dateFrom", newVal);
      } else {
        setFilter("dateTo", newVal);
      }
    },
    [filters.dateFrom, setFilter]
  );

  const hasActiveFilters =
    filters.categories.length > 0 ||
    filters.regions.length > 0 ||
    filters.statuses.length > 0 ||
    filters.dateFrom ||
    filters.dateTo ||
    filters.searchQuery;

  const activeFilterCount = [
    filters.categories.length > 0,
    filters.regions.length > 0,
    filters.statuses.length > 0,
    !!filters.dateFrom || !!filters.dateTo,
    !!filters.searchQuery,
  ].filter(Boolean).length;

  // Build active pill list
  const activePills = useMemo(() => {
    const pills: { key: string; label: string; remove: () => void }[] = [];

    filters.categories.forEach((c) =>
      pills.push({
        key: `cat-${c}`,
        label: `Category: ${c}`,
        remove: () =>
          setFilter(
            "categories",
            filters.categories.filter((x) => x !== c)
          ),
      })
    );

    filters.regions.forEach((r) =>
      pills.push({
        key: `reg-${r}`,
        label: `Region: ${r}`,
        remove: () =>
          setFilter(
            "regions",
            filters.regions.filter((x) => x !== r)
          ),
      })
    );

    filters.statuses.forEach((s) =>
      pills.push({
        key: `sta-${s}`,
        label: `Status: ${s}`,
        remove: () =>
          setFilter(
            "statuses",
            filters.statuses.filter((x) => x !== s)
          ),
      })
    );

    if (filters.dateFrom)
      pills.push({
        key: "dateFrom",
        label: `From: ${filters.dateFrom}`,
        remove: () => setFilter("dateFrom", null),
      });

    if (filters.dateTo)
      pills.push({
        key: "dateTo",
        label: `To: ${filters.dateTo}`,
        remove: () => setFilter("dateTo", null),
      });

    if (filters.searchQuery)
      pills.push({
        key: "search",
        label: `Search: "${filters.searchQuery}"`,
        remove: () => setFilter("searchQuery", ""),
      });

    return pills;
  }, [filters, setFilter]);

  // Export function
  const handleExport = useCallback(() => {
    if (filteredRecords.length === 0) return;
    const headers = ["Date", "Category", "Region", "Revenue", "Orders", "Users", "Status", "Source"];
    const csvContent = [
      headers.join(","),
      ...filteredRecords.map((r) =>
        [r.date, r.category, r.region, r.revenue, r.orders, r.users, r.status, r.source].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `pulse_export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredRecords]);

  return (
    <div className="space-y-3">
      <div className="relative z-40 flex flex-wrap items-center gap-3 py-1">
        {/* Filter label */}
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mr-1">
          <Filter className="w-4 h-4" />
          <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider">Filters</span>
          {activeFilterCount > 0 && (
            <span className="bg-primary text-primary-foreground text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              {activeFilterCount}
            </span>
          )}
        </div>

        {/* Search */}
        <div className="relative min-w-[160px] max-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => setFilter("searchQuery", e.target.value)}
            placeholder="Search records..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-muted/30 border border-border/40 rounded-xl text-foreground placeholder:text-muted-foreground/60 outline-none focus:ring-1 focus:ring-primary/40 transition-all"
          />
          {filters.searchQuery && (
            <button
              onClick={() => setFilter("searchQuery", "")}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-muted/50 text-muted-foreground"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="w-px h-6 bg-border/30 hidden lg:block" />

        {/* Date range */}
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
          <input
            type="date"
            value={filters.dateFrom ?? ""}
            onChange={(e) => handleDateFrom(e.target.value)}
            className={cn(
              "text-xs bg-muted/30 border rounded-xl px-2.5 py-2 text-foreground outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer transition-all",
              dateError ? "border-red-500/50" : "border-border/40"
            )}
          />
          <span className="text-xs text-muted-foreground/40">—</span>
          <input
            type="date"
            value={filters.dateTo ?? ""}
            onChange={(e) => handleDateTo(e.target.value)}
            className={cn(
              "text-xs bg-muted/30 border rounded-xl px-2.5 py-2 text-foreground outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer transition-all",
              dateError ? "border-red-500/50" : "border-border/40"
            )}
          />
        </div>

        {/* Multi-selects */}
        <div className="flex items-center gap-2 flex-wrap">
          <MultiSelect<Category>
            label="Category"
            options={CATEGORIES}
            value={filters.categories}
            onChange={(v) => setFilter("categories", v)}
          />
          <MultiSelect<Region>
            label="Region"
            options={REGIONS}
            value={filters.regions}
            onChange={(v) => setFilter("regions", v)}
          />
          <MultiSelect<Status>
            label="Status"
            options={STATUSES}
            value={filters.statuses}
            onChange={(v) => setFilter("statuses", v)}
            renderOption={(opt) => (
              <span className={cn("capitalize", STATUS_BADGE[opt])}>{opt}</span>
            )}
          />
        </div>

        {/* Export CSV */}
        <button
          onClick={handleExport}
          disabled={filteredRecords.length === 0}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-border/40 bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all disabled:opacity-40 disabled:cursor-not-allowed ml-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>

        {/* Reset */}
        <AnimatePresence>
          {hasActiveFilters && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9, width: 0 }}
              animate={{ opacity: 1, scale: 1, width: "auto" }}
              exit={{ opacity: 0, scale: 0.9, width: 0 }}
              onClick={resetFilters}
              className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-red-500 bg-red-500/8 hover:bg-red-500/15 border border-red-500/15 transition-all"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* ── Active Filter Pills ──────────────────────────────────── */}
      <AnimatePresence>
        {activePills.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-wrap gap-1.5 pt-0.5"
          >
            <AnimatePresence mode="popLayout">
              {activePills.map((pill) => (
                <FilterPill
                  key={pill.key}
                  label={pill.label}
                  onRemove={pill.remove}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Date error message */}
      <AnimatePresence>
        {dateError && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 text-xs text-red-500 pl-1"
          >
            <AlertCircle className="w-3 h-3" />
            {dateError}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active filter summary & empty state */}
      <AnimatePresence>
        {hasActiveFilters && filteredRecords.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-500/5 border border-amber-500/15 text-xs text-amber-500"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <div>
              <p className="font-semibold">No records match your filters</p>
              <p className="text-amber-500/70 mt-0.5">Try broadening your search criteria or clearing some filters.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}