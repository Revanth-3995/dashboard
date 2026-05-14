"use client";

import { motion } from "framer-motion";
import { useDashboardStore } from "@/store/dashboard";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { useMemo, useRef, useCallback, useState } from "react";
import { buildTrendData } from "@/lib/transform";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { TrendingUp, TrendingDown, Sparkles, ArrowUpRight } from "lucide-react";
import CountUp from "react-countup";

const entranceVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.96, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      duration: 0.5,
      ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
    },
  },
};

export function HeroAnalytics() {
  const { kpis, filteredRecords, isInitialized } = useDashboardStore();
  const trendData = useMemo(() => buildTrendData(filteredRecords), [filteredRecords]);

  const ref = useRef<HTMLDivElement>(null);
  const [glowStyle, setGlowStyle] = useState<React.CSSProperties>({ opacity: 0 });
  const isTouchDevice =
    typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (isTouchDevice || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setGlowStyle({
        opacity: 1,
        background: `radial-gradient(600px circle at ${x}px ${y}px, rgba(99,179,237,0.06), transparent 70%)`,
      });
    },
    [isTouchDevice]
  );

  const handleMouseLeave = useCallback(() => {
    setGlowStyle({ opacity: 0 });
  }, []);

  if (!isInitialized || !kpis) {
    return (
      <div
        className="rounded-3xl p-10 h-[260px]"
        style={{
          background: "rgba(255,255,255,0.03)",
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          border: "1px solid rgba(255,255,255,0.06)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 24px 48px -12px rgba(0,0,0,0.4)",
        }}
      >
        <div className="flex items-center gap-8">
          <div className="space-y-4 flex-1">
            <div className="shimmer h-4 w-40 rounded-full" />
            <div className="shimmer h-14 w-64 rounded-xl" />
            <div className="shimmer h-5 w-48 rounded-full" />
          </div>
          <div className="shimmer flex-1 h-[180px] rounded-2xl" />
        </div>
      </div>
    );
  }

  const isPositive = kpis.revenueChange >= 0;

  const topCategory = filteredRecords.reduce(
    (acc, r) => {
      acc[r.category] = (acc[r.category] || 0) + r.revenue;
      return acc;
    },
    {} as Record<string, number>
  );
  const bestCategory = Object.entries(topCategory).sort((a, b) => b[1] - a[1])[0];

  return (
    <motion.div
      variants={entranceVariants}
      initial="hidden"
      animate="visible"
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative rounded-3xl overflow-hidden"
      style={{
        background: "rgba(255,255,255,0.03)",
        backdropFilter: "blur(24px) saturate(180%)",
        WebkitBackdropFilter: "blur(24px) saturate(180%)",
        border: "1px solid rgba(255,255,255,0.06)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 24px 48px -12px rgba(0,0,0,0.4)",
      }}
    >
      {/* Cursor glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-opacity duration-300 rounded-3xl z-10"
        style={glowStyle}
      />

      {/* Ambient lighting */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.08] via-transparent to-accent/[0.05] pointer-events-none" />
      <div className="absolute top-0 right-0 w-[50%] h-[60%] bg-primary/[0.06] blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[30%] h-[50%] bg-accent/[0.04] blur-[80px] rounded-full pointer-events-none" />

      <div className="relative z-10 p-8 lg:p-10">
        <div className="flex flex-col lg:flex-row lg:items-center gap-8">
          {/* Left: Revenue hero metric */}
          <div className="flex-1 min-w-0 space-y-5">
            {/* Eyebrow with live dot */}
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-2.5 h-2.5">
                <span
                  className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 pulse-ring"
                  aria-hidden="true"
                />
                <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-400" />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                Live Analytics
              </span>
              <span className="text-[11px] text-muted-foreground/60">•</span>
              <span className="text-[11px] text-muted-foreground/60">
                {filteredRecords.length.toLocaleString()} records
              </span>
            </div>

            {/* Revenue display */}
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
              <div className="flex items-baseline gap-3">
                <span className="text-muted-foreground text-3xl font-light">$</span>
                <CountUp
                  start={0}
                  end={
                    kpis.totalRevenue >= 1_000_000
                      ? kpis.totalRevenue / 1_000_000
                      : kpis.totalRevenue / 1_000
                  }
                  duration={2.5}
                  decimals={kpis.totalRevenue >= 1_000_000 ? 2 : 1}
                  separator=","
                  className="text-6xl lg:text-7xl font-extrabold tracking-tighter text-foreground"
                  style={{ fontFamily: "var(--font-display)" }}
                />
                <span className="text-2xl font-medium text-muted-foreground">
                  {kpis.totalRevenue >= 1_000_000 ? "M" : "K"}
                </span>
              </div>
            </div>

            {/* Growth pill */}
            <div className="flex items-center gap-4 flex-wrap">
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold ${isPositive
                    ? "text-emerald-500 bg-emerald-500/10 border border-emerald-500/20"
                    : "text-red-500 bg-red-500/10 border border-red-500/20"
                  }`}
              >
                {isPositive ? (
                  <TrendingUp
                    className="w-4 h-4"
                    style={{ filter: "drop-shadow(0 0 5px rgba(16,185,129,0.8))" }}
                  />
                ) : (
                  <TrendingDown
                    className="w-4 h-4"
                    style={{ filter: "drop-shadow(0 0 5px rgba(239,68,68,0.8))" }}
                  />
                )}
                {formatPercent(kpis.revenueChange)}
              </div>
              <span className="text-sm text-muted-foreground">vs previous period</span>
            </div>

            {/* AI Quick Insight */}
            {bestCategory && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.5 }}
                className="flex items-start gap-3 p-3 rounded-2xl max-w-md"
                style={{
                  background: "rgba(99,179,237,0.06)",
                  border: "1px solid rgba(99,179,237,0.12)",
                }}
              >
                <div
                  className="p-1.5 rounded-lg mt-0.5"
                  style={{ background: "rgba(99,179,237,0.12)" }}
                >
                  <Sparkles
                    className="w-3.5 h-3.5 text-primary"
                    style={{ filter: "drop-shadow(0 0 5px hsl(var(--primary)/0.8))" }}
                  />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground/80">AI Insight</p>
                  <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                    <span className="text-foreground font-medium">{bestCategory[0]}</span> is
                    your top category at{" "}
                    <span className="text-foreground font-medium">
                      {formatCurrency(bestCategory[1], true)}
                    </span>{" "}
                    revenue
                  </p>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-primary/50 shrink-0 mt-1" />
              </motion.div>
            )}
          </div>

          {/* Right: Chart */}
          <div className="flex-1 min-w-0 h-[200px] lg:h-[220px] relative">
            <div className="absolute inset-0 rounded-2xl overflow-hidden">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="heroRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(212, 100%, 65%)" stopOpacity={0.3} />
                      <stop offset="50%" stopColor="hsl(212, 100%, 65%)" stopOpacity={0.08} />
                      <stop offset="100%" stopColor="hsl(212, 100%, 65%)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="heroOrdGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(265, 80%, 70%)" stopOpacity={0.15} />
                      <stop offset="100%" stopColor="hsl(265, 80%, 70%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="hsl(212, 100%, 65%)"
                    strokeWidth={2.5}
                    fill="url(#heroRevGrad)"
                    isAnimationActive={true}
                    animationDuration={2000}
                    animationEasing="ease-out"
                  />
                  <Area
                    type="monotone"
                    dataKey="orders"
                    stroke="hsl(265, 80%, 70%)"
                    strokeWidth={1.5}
                    fill="url(#heroOrdGrad)"
                    isAnimationActive={true}
                    animationDuration={2000}
                    animationEasing="ease-out"
                    strokeDasharray="6 4"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}