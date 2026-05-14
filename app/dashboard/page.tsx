"use client";

import { KPIGrid } from "@/components/kpi/KPIGrid";
import { ChartsSection } from "@/components/charts/ChartsSection";
import { DataTable } from "@/components/table/DataTable";
import { Filters } from "@/components/filters/Filters";
import { AIInsights } from "@/components/insights/AIInsights";
import { HeroAnalytics } from "@/components/hero/HeroAnalytics";
import { UploadZone } from "@/components/upload/UploadZone";
import { motion } from "framer-motion";
import { useState } from "react";
import { Upload, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const stagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] },
  },
};

export default function DashboardPage() {
  const [showUpload, setShowUpload] = useState(false);

  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      {/* ── Hero Analytics Panel ────────────────────────── */}
      <motion.div variants={fadeUp}>
        <HeroAnalytics />
      </motion.div>

      {/* ── Filters (compact, inline) ──────────────────── */}
      <motion.div variants={fadeUp} className="relative z-40">
        <Filters />
      </motion.div>

      {/* ── KPI Metrics ────────────────────────────────── */}
      <motion.div variants={fadeUp}>
        <KPIGrid />
      </motion.div>

      {/* ── Charts (centerpiece) ───────────────────────── */}
      <motion.div variants={fadeUp}>
        <ChartsSection />
      </motion.div>

      {/* ── AI Forecast & Insights ─────────────────────── */}
      <motion.div variants={fadeUp}>
        <AIInsights />
      </motion.div>

      {/* ── Upload Panel (collapsible) ─────────────────── */}
      <motion.div variants={fadeUp}>
        <div className="rounded-3xl border border-border/30 bg-card/40 backdrop-blur-2xl overflow-hidden transition-all duration-300">
          <button
            onClick={() => setShowUpload(!showUpload)}
            className="w-full flex items-center justify-between px-6 py-5 hover:bg-muted/10 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/15">
                <Upload className="w-4 h-4 text-primary" />
              </div>
              <div className="text-left">
                <h3
                  className="text-base font-bold tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Data Upload
                </h3>
                <p className="text-xs text-muted-foreground">
                  Import CSV or Excel files to extend your analytics
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "w-5 h-5 text-muted-foreground transition-transform duration-300",
                showUpload ? "rotate-180" : ""
              )}
            />
          </button>
          {showUpload && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="px-6 pb-6"
            >
              <UploadZone />
            </motion.div>
          )}
        </div>
      </motion.div>

      {/* ── Data Table ─────────────────────────────────── */}
      <motion.div variants={fadeUp}>
        <DataTable />
      </motion.div>
    </motion.div>
  );
}
