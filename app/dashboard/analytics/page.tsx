"use client";

import { ChartsSection } from "@/components/charts/ChartsSection";
import { motion } from "framer-motion";

export default function AnalyticsPage() {
  return (
    <div className="space-y-8">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">Deep Dive</p>
        <h1 className="text-3xl font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
          Analytics
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Detailed charts and trend analysis.</p>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <ChartsSection />
      </motion.div>
    </div>
  );
}
