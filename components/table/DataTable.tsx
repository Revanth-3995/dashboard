"use client";

import { useState, useMemo, useCallback } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { motion } from "framer-motion";
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Search,
  Download,
  AlertCircle,
} from "lucide-react";
import { useDashboardStore } from "@/store/dashboard";
import { cn, formatCurrency, formatNumber } from "@/lib/utils";
import type { DataRecord } from "@/types";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  completed: "text-emerald-500 bg-emerald-500/10",
  pending: "text-amber-500 bg-amber-500/10",
  cancelled: "text-red-500 bg-red-500/10",
  refunded: "text-blue-500 bg-blue-500/10",
};

const SOURCE_LABELS: Record<string, string> = {
  "google-sheets-sales": "Sheets: Sales",
  "google-sheets-users": "Sheets: Users",
  "csv-upload": "CSV Upload",
  "excel-upload": "Excel Upload",
  mock: "Mock Data",
};

const PAGE_SIZES = [10, 25, 50, 100];

// ─── Column Definitions ───────────────────────────────────────────────────────

const columns: ColumnDef<DataRecord>[] = [
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ getValue }) => (
      <span className="font-mono text-[12px] text-muted-foreground whitespace-nowrap group-hover:text-foreground transition-colors">
        {getValue<string>()}
      </span>
    ),
    size: 120,
  },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ getValue }) => (
      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white/[0.05] text-foreground/80">
        {getValue<string>()}
      </span>
    ),
    size: 120,
  },
  {
    accessorKey: "region",
    header: "Region",
    cell: ({ getValue }) => (
      <span className="text-[12px] text-muted-foreground whitespace-nowrap">
        {getValue<string>()}
      </span>
    ),
    size: 100,
  },
  {
    accessorKey: "revenue",
    header: "Revenue",
    cell: ({ getValue }) => (
      <span className="font-mono text-[12px] font-medium whitespace-nowrap text-foreground text-right block">
        {formatCurrency(getValue<number>())}
      </span>
    ),
    size: 120,
    meta: { align: "right" },
  },
  {
    accessorKey: "orders",
    header: "Orders",
    cell: ({ getValue }) => (
      <span className="text-[12px] text-muted-foreground whitespace-nowrap text-right block">
        {formatNumber(getValue<number>())}
      </span>
    ),
    size: 80,
    meta: { align: "right" },
  },
  {
    accessorKey: "users",
    header: "Users",
    cell: ({ getValue }) => (
      <span className="text-[12px] text-muted-foreground whitespace-nowrap text-right block">
        {formatNumber(getValue<number>())}
      </span>
    ),
    size: 80,
    meta: { align: "right" },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ getValue }) => {
      const status = getValue<string>();
      return (
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
            STATUS_COLORS[status] ?? "text-muted-foreground bg-muted/40"
          )}
        >
          {status}
        </span>
      );
    },
    size: 110,
  },
  {
    accessorKey: "source",
    header: "Source",
    cell: ({ getValue }) => (
      <span className="text-[11px] text-muted-foreground/70">
        {SOURCE_LABELS[getValue<string>()] ?? getValue<string>()}
      </span>
    ),
    size: 120,
  },
];

// ─── Sort Icon ────────────────────────────────────────────────────────────────

function SortIcon({ sorted }: { sorted: false | "asc" | "desc" }) {
  if (!sorted) return <ChevronsUpDown className="w-3 h-3 opacity-30" />;
  return sorted === "asc" ? (
    <ChevronUp className="w-3 h-3 text-primary" />
  ) : (
    <ChevronDown className="w-3 h-3 text-primary" />
  );
}

// ─── Animated Table Row ───────────────────────────────────────────────────────

function AnimatedRow({
  children,
  index,
  isEven,
}: {
  children: React.ReactNode;
  index: number;
  isEven: boolean;
}) {
  const isFirst8 = index < 8;
  const [hovered, setHovered] = useState(false);

  return (
    <motion.tr
      initial={isFirst8 ? { opacity: 0, y: 8, filter: "blur(4px)" } : false}
      animate={isFirst8 ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
      transition={
        isFirst8
          ? {
            duration: 0.4,
            delay: index * 0.04,
            ease: [0.25, 0.46, 0.45, 0.94],
          }
          : undefined
      }
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      className={cn(
        "group cursor-default",
        isEven ? "bg-white/[0.015]" : "",
        hovered ? "bg-primary/[0.03]" : ""
      )}
      style={{
        position: "relative",
        borderLeft: hovered ? "2px solid hsl(var(--primary))" : "2px solid transparent",
        transition: "border-color 0.15s ease-out, background-color 0.15s ease-out",
      }}
    >
      {children}
    </motion.tr>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function DataTable() {
  const { filteredRecords, isInitialized } = useDashboardStore();

  const [sorting, setSorting] = useState<SortingState>([{ id: "date", desc: true }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [pageSize, setPageSize] = useState(25);

  const data = useMemo(() => filteredRecords, [filteredRecords]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    initialState: {
      pagination: { pageSize },
    },
  });

  useMemo(() => {
    table.setPageSize(pageSize);
  }, [pageSize, table]);

  const { pageIndex } = table.getState().pagination;
  const totalPages = table.getPageCount();
  const rowCount = table.getFilteredRowModel().rows.length;

  const handleExport = useCallback(() => {
    const rows = table.getFilteredRowModel().rows;
    if (rows.length === 0) return;
    const headers = ["Date", "Category", "Region", "Revenue", "Orders", "Users", "Status", "Source"];
    const csvContent = [
      headers.join(","),
      ...rows.map((row) => {
        const r = row.original;
        return [r.date, r.category, r.region, r.revenue, r.orders, r.users, r.status, r.source].join(",");
      }),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `pulse_table_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [table]);

  const paginationRange = useMemo(() => {
    const range: number[] = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible) {
      for (let i = 0; i < totalPages; i++) range.push(i);
    } else if (pageIndex <= 2) {
      for (let i = 0; i < maxVisible; i++) range.push(i);
    } else if (pageIndex >= totalPages - 3) {
      for (let i = totalPages - maxVisible; i < totalPages; i++) range.push(i);
    } else {
      for (let i = pageIndex - 2; i <= pageIndex + 2; i++) range.push(i);
    }
    return range;
  }, [pageIndex, totalPages]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.96, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="rounded-3xl overflow-hidden transition-all duration-300"
      style={{
        background: "rgba(255,255,255,0.03)",
        backdropFilter: "blur(24px) saturate(180%)",
        WebkitBackdropFilter: "blur(24px) saturate(180%)",
        border: "1px solid rgba(255,255,255,0.06)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 24px 48px -12px rgba(0,0,0,0.4)",
      }}
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9">
            <div className="absolute inset-0 rounded-xl bg-primary/20 blur-md scale-125" />
            <div className="relative w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20">
              <Database className="w-4 h-4 text-primary" style={{ filter: "drop-shadow(0 0 5px hsl(var(--primary)/0.7))" }} />
            </div>
          </div>
          <div>
            <h3
              className="text-base font-bold tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Data Records
            </h3>
            <p className="text-xs text-muted-foreground">
              {rowCount.toLocaleString()} records
              {globalFilter && ` matching "${globalFilter}"`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 ml-auto flex-wrap">
          <div className="relative min-w-[140px] max-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={globalFilter}
              onChange={(e) => {
                setGlobalFilter(e.target.value);
                table.setPageIndex(0);
              }}
              placeholder="Search table..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white/[0.04] border border-white/[0.07] rounded-lg text-foreground placeholder:text-muted-foreground/60 outline-none focus:ring-1 focus:ring-primary/40 transition-all"
            />
          </div>

          <button
            onClick={handleExport}
            disabled={rowCount === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium hidden sm:inline">Rows:</span>
            <div className="relative">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  table.setPageIndex(0);
                }}
                className="appearance-none text-xs bg-white/[0.04] border border-white/[0.07] rounded-lg pl-3 pr-8 py-1.5 text-foreground cursor-pointer outline-none focus:ring-1 focus:ring-primary/40 transition-all"
              >
                {PAGE_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* ── Table ──────────────────────────────────────────────── */}
      <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
        <table className="w-full text-sm relative">
          <thead
            className="sticky top-0 z-10"
            style={{
              background: "rgba(15,20,35,0.85)",
              backdropFilter: "blur(16px)",
            }}
          >
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-y border-white/[0.06]">
                {headerGroup.headers.map((header) => {
                  const align = (header.column.columnDef.meta as { align?: string })?.align;
                  return (
                    <th
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                      className={cn(
                        "px-6 py-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground cursor-pointer select-none whitespace-nowrap hover:text-foreground transition-colors",
                        align === "right" ? "text-right" : "text-left"
                      )}
                      style={{ width: header.getSize() }}
                    >
                      <div
                        className={cn(
                          "flex items-center gap-1.5",
                          align === "right" ? "justify-end" : ""
                        )}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <SortIcon sorted={header.column.getIsSorted()} />
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {!isInitialized ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((col, ci) => (
                    <td key={ci} className="px-6 py-3.5">
                      <div className="shimmer h-4 rounded-md w-3/4 opacity-50" />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-20 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/[0.04] flex items-center justify-center">
                      <AlertCircle className="w-5 h-5 text-muted-foreground/50" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">No records found</p>
                      <p className="text-xs text-muted-foreground/50 mt-1">
                        {globalFilter
                          ? `No results for "${globalFilter}". Try a different search.`
                          : "Adjust your filters to see data."}
                      </p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row, i) => (
                <AnimatedRow key={row.id} index={i} isEven={i % 2 === 1}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-6 py-3.5 relative">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </AnimatedRow>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ─────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div
          className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-t border-white/[0.05]"
        >
          <p className="text-xs text-muted-foreground">
            <span className="text-foreground font-medium">
              {pageIndex * pageSize + 1}–{Math.min((pageIndex + 1) * pageSize, rowCount)}
            </span>{" "}
            of {rowCount.toLocaleString()}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="p-1.5 rounded-lg hover:bg-white/[0.05] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {paginationRange.map((p) => (
              <button
                key={p}
                onClick={() => table.setPageIndex(p)}
                className={cn(
                  "w-8 h-8 rounded-lg text-xs font-semibold transition-all duration-150",
                  pageIndex === p
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "hover:bg-white/[0.05] text-muted-foreground hover:text-foreground"
                )}
              >
                {p + 1}
              </button>
            ))}

            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="p-1.5 rounded-lg hover:bg-white/[0.05] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}