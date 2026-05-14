"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  X,
  CheckCircle,
  AlertCircle,
  CloudUpload,
  Eye,
  EyeOff,
  FileSpreadsheet,
  RefreshCw,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { useDashboardStore } from "@/store/dashboard";
import { parseUploadedFile } from "@/lib/transform";
import { cn, formatCurrency } from "@/lib/utils";
import type { UploadedFile, DataSource, DataRecord } from "@/types";
import toast from "react-hot-toast";

function generateId() {
  return Math.random().toString(36).slice(2, 11);
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadZone() {
  const [previewFileId, setPreviewFileId] = useState<string | null>(null);
  const [previews, setPreviews] = useState<Map<string, DataRecord[]>>(new Map());
  const [justSucceeded, setJustSucceeded] = useState<Set<string>>(new Set());
  const { uploadedFiles, upsertUploadedFile, removeUploadedFile } = useDashboardStore();

  // ── File Processing ───────────────────────────────────────────────────────
  const processFile = useCallback(
    async (file: File) => {
      const fileId = generateId();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const isCSV = ext === "csv";
      const isExcel = ["xlsx", "xls"].includes(ext);

      if (!isCSV && !isExcel) {
        toast.error(`"${file.name}" — unsupported file type. Use CSV, .xlsx, or .xls.`);
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast.error(`"${file.name}" — file too large (max 10 MB).`);
        return;
      }

      if (file.size === 0) {
        toast.error(`"${file.name}" — file is empty.`);
        return;
      }

      const type = isCSV ? "csv" : "xlsx";
      const source: DataSource = isCSV ? "csv-upload" : "excel-upload";

      const pendingFile: UploadedFile = {
        id: fileId,
        name: file.name,
        size: file.size,
        type,
        status: "parsing",
        recordCount: 0,
      };

      upsertUploadedFile(pendingFile, []);
      toast.loading(`Parsing ${file.name}…`, { id: fileId });

      try {
        let rawRows: Record<string, unknown>[] = [];

        if (isCSV) {
          rawRows = await new Promise((resolve, reject) => {
            Papa.parse(file, {
              header: true,
              skipEmptyLines: true,
              dynamicTyping: true,
              transformHeader: (h: string) => h.trim().toLowerCase(),
              complete: (results) => {
                if (results.errors.length > 0) {
                  const fatalErrors = results.errors.filter((e) => e.type === "Delimiter");
                  if (fatalErrors.length > 0) {
                    reject(new Error(`CSV parse error: ${fatalErrors[0].message}`));
                    return;
                  }
                }
                resolve(results.data as Record<string, unknown>[]);
              },
              error: reject,
            });
          });
        } else {
          const buffer = await file.arrayBuffer();
          const wb = XLSX.read(buffer, { type: "array" });
          if (wb.SheetNames.length === 0) throw new Error("No sheets found in workbook.");
          const ws = wb.Sheets[wb.SheetNames[0]];
          rawRows = XLSX.utils.sheet_to_json(ws) as Record<string, unknown>[];
        }

        if (rawRows.length === 0) {
          throw new Error("File contains no data rows.");
        }

        const { records, validation, duplicateCount } = parseUploadedFile(rawRows, source);

        if (records.length === 0) {
          throw new Error("No valid records found after parsing. Check column names.");
        }

        if (!validation.valid && validation.errors.length > records.length * 0.5) {
          throw new Error(
            `Too many errors: ${validation.errors.length} of ${rawRows.length} rows failed validation.`
          );
        }

        const parts: string[] = [`${records.length} records imported`];
        if (duplicateCount > 0) parts.push(`${duplicateCount} duplicates removed`);
        if (validation.warnings.length > 0) parts.push(`${validation.warnings.length} warnings`);

        const readyFile: UploadedFile = {
          ...pendingFile,
          status: "ready",
          recordCount: records.length,
          errorMessage:
            duplicateCount > 0 || validation.warnings.length > 0
              ? [
                duplicateCount > 0 ? `${duplicateCount} dupes` : "",
                validation.warnings.length > 0 ? `${validation.warnings.length} warnings` : "",
              ]
                .filter(Boolean)
                .join(", ")
              : undefined,
        };

        upsertUploadedFile(readyFile, records);
        setPreviews((prev) => new Map(prev).set(fileId, records.slice(0, 5)));

        // Trigger success animation
        setJustSucceeded((prev) => new Set(prev).add(fileId));
        setTimeout(() => {
          setJustSucceeded((prev) => {
            const next = new Set(prev);
            next.delete(fileId);
            return next;
          });
        }, 2000);

        toast.success(`${file.name}: ${parts.join(" · ")}`, { id: fileId, duration: 4000 });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Parse failed";
        const errorFile: UploadedFile = {
          ...pendingFile,
          status: "error",
          errorMessage: msg,
        };
        upsertUploadedFile(errorFile, []);
        toast.error(`${file.name}: ${msg}`, { id: fileId, duration: 6000 });
      }
    },
    [upsertUploadedFile]
  );

  // ── Retry ─────────────────────────────────────────────────────────────────
  const retryFile = useCallback(
    (fileId: string) => {
      removeUploadedFile(fileId);
      toast("Removed. Please re-upload the file to retry.", { icon: "🔄" });
    },
    [removeUploadedFile]
  );

  // ── react-dropzone ────────────────────────────────────────────────────────
  const { getRootProps, getInputProps, isDragActive, isDragAccept, isDragReject } = useDropzone({
    onDrop: (acceptedFiles) => acceptedFiles.forEach(processFile),
    accept: {
      "text/csv": [".csv"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
      "application/vnd.ms-excel": [".xls"],
    },
    maxSize: 10 * 1024 * 1024,
    multiple: true,
  });

  const rootProps = getRootProps();
  const { onAnimationStart: _a, onDragStart: _d, ...safeRootProps } = rootProps as Record<
    string,
    unknown
  >;

  return (
    <div className="space-y-4">
      {/* ── Drop Zone ──────────────────────────────────────────── */}
      <motion.div
        {...safeRootProps}
        animate={{
          borderColor: isDragReject
            ? "hsl(0, 80%, 60%)"
            : isDragAccept || isDragActive
              ? "hsl(212, 100%, 65%)"
              : "hsl(224, 18%, 24%)",
          backgroundColor: isDragReject
            ? "rgba(239,68,68,0.04)"
            : isDragActive
              ? "rgba(99,179,237,0.05)"
              : "transparent",
          boxShadow: isDragActive
            ? "0 0 0 1px rgba(99,179,237,0.15), 0 8px 32px -8px rgba(99,179,237,0.2), inset 0 1px 0 rgba(255,255,255,0.04)"
            : isDragReject
              ? "0 0 0 1px rgba(239,68,68,0.2)"
              : "none",
        }}
        transition={{ duration: 0.2 }}
        className={cn(
          "relative flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-10 cursor-pointer transition-colors overflow-hidden",
          "group",
          isDragReject ? "border-red-500/60" : "",
          // Hover glow via CSS since motion handles drag states above
          !isDragActive && !isDragReject
            ? "hover:border-primary/40 hover:shadow-[0_0_0_1px_rgba(99,179,237,0.08),0_8px_24px_-8px_rgba(99,179,237,0.12)]"
            : ""
        )}
      >
        <input {...getInputProps()} />

        {/* Ambient glow blob on hover/drag */}
        <div
          className={cn(
            "absolute inset-0 rounded-2xl pointer-events-none transition-opacity duration-300",
            isDragActive
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100"
          )}
          style={{
            background:
              "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(99,179,237,0.06) 0%, transparent 100%)",
          }}
        />

        <motion.div
          animate={{
            scale: isDragActive ? 1.12 : 1,
            y: isDragActive ? -6 : 0,
            rotate: isDragActive ? [0, -3, 3, -3, 0] : 0,
          }}
          transition={
            isDragActive
              ? { type: "spring", stiffness: 260, damping: 18 }
              : { duration: 0.3 }
          }
          className={cn(
            "w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300",
            isDragActive
              ? "bg-primary/15 border border-primary/30 shadow-[0_0_24px_rgba(99,179,237,0.3)]"
              : isDragReject
                ? "bg-red-500/10 border border-red-500/20"
                : "bg-secondary/60 border border-border/30 group-hover:bg-primary/10 group-hover:border-primary/20 group-hover:shadow-[0_0_16px_rgba(99,179,237,0.15)]"
          )}
        >
          {isDragReject ? (
            <AlertTriangle className="w-7 h-7 text-red-500" />
          ) : (
            <CloudUpload
              className={cn(
                "w-7 h-7 transition-colors duration-300",
                isDragActive
                  ? "text-primary"
                  : "text-muted-foreground group-hover:text-primary"
              )}
            />
          )}
        </motion.div>

        <div className="text-center relative z-10">
          <p className="text-sm font-semibold text-foreground">
            {isDragReject
              ? "Unsupported file type"
              : isDragActive
                ? "Release to upload"
                : "Drag & drop your data files"}
          </p>
          <p className="text-xs text-muted-foreground mt-1.5">
            {isDragReject
              ? "Only CSV, XLSX, and XLS files are supported"
              : "CSV, Excel (.xlsx, .xls) — max 10 MB per file"}
          </p>
          {!isDragActive && !isDragReject && (
            <p className="text-[11px] text-muted-foreground/50 mt-1">
              or{" "}
              <span className="text-primary underline underline-offset-2 cursor-pointer">
                browse to choose
              </span>
            </p>
          )}
        </div>

        {/* File type icons */}
        <div className="flex items-center gap-6 mt-1 relative z-10">
          {[
            { icon: FileText, ext: ".csv" },
            { icon: FileSpreadsheet, ext: ".xlsx" },
            { icon: FileSpreadsheet, ext: ".xls" },
          ].map(({ icon: Icon, ext }) => (
            <div key={ext} className="flex items-center gap-1.5 text-muted-foreground/40 group-hover:text-muted-foreground/60 transition-colors duration-300">
              <Icon className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold">{ext}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ── Uploaded File List ──────────────────────────────────── */}
      <AnimatePresence>
        {uploadedFiles.map((file) => {
          const previewData = previews.get(file.id) ?? [];
          const isSuccess = justSucceeded.has(file.id);

          return (
            <motion.div
              key={file.id}
              initial={{ opacity: 0, y: -8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, x: -16, height: 0 }}
              transition={{ duration: 0.25 }}
              className="rounded-xl border border-border/60 bg-secondary/30 overflow-hidden"
            >
              {/* Success flash overlay */}
              <AnimatePresence>
                {isSuccess && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="absolute inset-0 pointer-events-none rounded-xl"
                    style={{
                      background:
                        "linear-gradient(135deg, rgba(16,185,129,0.06) 0%, transparent 60%)",
                      boxShadow: "inset 0 0 0 1px rgba(16,185,129,0.15)",
                    }}
                  />
                )}
              </AnimatePresence>

              <div className="flex items-center gap-3 px-4 py-3 relative">
                {/* Icon */}
                <div
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-500",
                    file.status === "error"
                      ? "bg-red-500/10"
                      : file.status === "ready"
                        ? isSuccess
                          ? "bg-emerald-500/15 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
                          : "bg-emerald-500/8"
                        : "bg-secondary/70"
                  )}
                >
                  {file.type === "csv" ? (
                    <FileText
                      className={cn(
                        "w-4 h-4",
                        file.status === "error" ? "text-red-400" : "text-muted-foreground"
                      )}
                    />
                  ) : (
                    <FileSpreadsheet
                      className={cn(
                        "w-4 h-4",
                        file.status === "error" ? "text-red-400" : "text-muted-foreground"
                      )}
                    />
                  )}
                </div>

                {/* File info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{file.name}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {formatSize(file.size)}
                    {file.status === "ready" && (
                      <>
                        {" · "}
                        <span className="text-emerald-500">
                          {file.recordCount.toLocaleString()} records
                        </span>
                      </>
                    )}
                    {file.status === "ready" && file.errorMessage && (
                      <>
                        {" · "}
                        <span className="text-amber-500">{file.errorMessage}</span>
                      </>
                    )}
                    {file.status === "error" && (
                      <>
                        {" · "}
                        <span className="text-red-500">{file.errorMessage}</span>
                      </>
                    )}
                    {file.status === "parsing" && <span className="text-primary"> · Parsing…</span>}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {file.status === "parsing" && (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full"
                    />
                  )}
                  {file.status === "ready" && (
                    <motion.div
                      initial={isSuccess ? { scale: 0 } : false}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 400, damping: 14 }}
                    >
                      <CheckCircle
                        className={cn(
                          "w-4 h-4 transition-all duration-500",
                          isSuccess
                            ? "text-emerald-400 drop-shadow-[0_0_6px_rgba(16,185,129,0.5)]"
                            : "text-emerald-500"
                        )}
                      />
                    </motion.div>
                  )}
                  {file.status === "error" && (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          retryFile(file.id);
                        }}
                        className="p-1 rounded-md hover:bg-secondary/70 text-muted-foreground hover:text-foreground transition-colors"
                        title="Retry"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  {file.status === "ready" && previewData.length > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewFileId(previewFileId === file.id ? null : file.id);
                      }}
                      className="p-1 rounded-md hover:bg-secondary/70 text-muted-foreground hover:text-foreground transition-colors"
                      title="Preview data"
                    >
                      {previewFileId === file.id ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeUploadedFile(file.id);
                      setPreviews((prev) => {
                        const m = new Map(prev);
                        m.delete(file.id);
                        return m;
                      });
                      toast.success(`${file.name} removed`);
                    }}
                    className="p-1 rounded-md hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* ── Data Preview ────────────────────────────────────── */}
              <AnimatePresence>
                {previewFileId === file.id && previewData.length > 0 && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="border-t border-border/40 overflow-hidden"
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px]">
                        <thead>
                          <tr className="bg-muted/20">
                            {["Date", "Category", "Region", "Revenue", "Orders", "Users", "Status"].map(
                              (h) => (
                                <th
                                  key={h}
                                  className={cn(
                                    "px-3 py-2 font-bold text-muted-foreground whitespace-nowrap",
                                    ["Revenue", "Orders", "Users"].includes(h)
                                      ? "text-right"
                                      : "text-left"
                                  )}
                                >
                                  {h}
                                </th>
                              )
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/10">
                          {previewData.map((r, idx) => (
                            <tr key={idx} className="hover:bg-muted/10">
                              <td className="px-3 py-1.5 font-mono text-muted-foreground">{r.date}</td>
                              <td className="px-3 py-1.5 text-foreground/80">{r.category}</td>
                              <td className="px-3 py-1.5 text-muted-foreground">{r.region}</td>
                              <td className="px-3 py-1.5 text-right font-mono font-medium">
                                {formatCurrency(r.revenue)}
                              </td>
                              <td className="px-3 py-1.5 text-right text-muted-foreground">{r.orders}</td>
                              <td className="px-3 py-1.5 text-right text-muted-foreground">{r.users}</td>
                              <td className="px-3 py-1.5">
                                <span
                                  className={cn(
                                    "text-[10px] font-bold uppercase",
                                    r.status === "completed"
                                      ? "text-emerald-500"
                                      : r.status === "pending"
                                        ? "text-amber-500"
                                        : r.status === "cancelled"
                                          ? "text-red-500"
                                          : "text-blue-500"
                                  )}
                                >
                                  {r.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="px-3 py-2 text-[10px] text-muted-foreground/60 bg-muted/10">
                      Showing first {previewData.length} of {file.recordCount.toLocaleString()} records
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}