"use client";

import { useMemo, useState, useCallback } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { motion } from "framer-motion";
import { useDashboardStore } from "@/store/dashboard";
import { buildTrendData, buildCategoryData, buildRegionData } from "@/lib/transform";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { BarChart3, PieChart as PieIcon, TrendingUp, Users, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Color Palette ────────────────────────────────────────────────────────────

const CHART_COLORS = [
  "hsl(212, 100%, 65%)",
  "hsl(265, 80%, 70%)",
  "hsl(160, 60%, 52%)",
  "hsl(38, 92%, 60%)",
  "hsl(340, 80%, 62%)",
];

// Brighter highlight strokes for the top line
const CHART_COLORS_BRIGHT = [
  "hsl(212, 100%, 78%)",
  "hsl(265, 80%, 83%)",
  "hsl(160, 60%, 67%)",
  "hsl(38, 92%, 74%)",
  "hsl(340, 80%, 75%)",
];

// ─── Glassmorphism Tooltip ────────────────────────────────────────────────────

const tooltipStyle: React.CSSProperties = {
  background: "rgba(8,15,35,0.95)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: "14px",
  color: "hsl(210, 20%, 98%)",
  fontSize: "13px",
  padding: "12px 16px",
  boxShadow: "0 20px 40px -8px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)",
};

// ─── Skeletons ────────────────────────────────────────────────────────────────

function ChartSkeleton({ height = 280 }: { height?: number }) {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center gap-3">
        <div className="shimmer h-5 w-5 rounded-lg" />
        <div className="shimmer h-5 w-32 rounded-md" />
      </div>
      <div className="shimmer rounded-2xl w-full" style={{ height }} />
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function ChartEmptyState({ message = "No data to display" }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="w-12 h-12 rounded-2xl bg-muted/40 flex items-center justify-center">
        <AlertCircle className="w-5 h-5 text-muted-foreground/60" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
      <p className="text-xs text-muted-foreground/50">Adjust your filters to see chart data</p>
    </div>
  );
}

// ─── Chart Card Wrapper ───────────────────────────────────────────────────────

function ChartCard({
  children,
  title,
  subtitle,
  icon: Icon,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{
        y: -2,
        transition: { duration: 0.25, ease: "easeOut" },
      }}
      className={cn(
        "relative rounded-3xl border border-border/30 bg-card/40 backdrop-blur-2xl p-6",
        "transition-shadow duration-300 group overflow-hidden",
        "hover:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.4),0_0_0_1px_rgba(99,179,237,0.06)]",
        className
      )}
      style={{
        willChange: "transform",
      }}
    >
      {/* Ambient hover glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.03] to-transparent pointer-events-none rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      {/* Top highlight line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-t-3xl" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/15">
              <Icon className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h3
                className="text-base font-bold text-foreground tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {title}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
            </div>
          </div>
        </div>
        {children}
      </div>
    </motion.div>
  );
}

// ─── Custom Legend Component ──────────────────────────────────────────────────

function InteractiveLegend({
  items,
  hidden,
  onToggle,
}: {
  items: { key: string; label: string; color: string }[];
  hidden: Set<string>;
  onToggle: (key: string) => void;
}) {
  return (
    <div className="flex items-center gap-4 flex-wrap">
      {items.map((item) => (
        <button
          key={item.key}
          onClick={() => onToggle(item.key)}
          className={cn(
            "flex items-center gap-2 text-xs font-medium transition-all duration-200 px-2 py-1 rounded-lg hover:bg-muted/30",
            hidden.has(item.key) ? "opacity-35 line-through" : "opacity-100"
          )}
        >
          <span
            className="w-2.5 h-0.5 rounded-full block transition-all"
            style={{ backgroundColor: hidden.has(item.key) ? "hsl(215, 15%, 40%)" : item.color }}
          />
          <span className="text-muted-foreground">{item.label}</span>
        </button>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function ChartsSection() {
  const { filteredRecords, isInitialized } = useDashboardStore();

  const trendData = useMemo(() => buildTrendData(filteredRecords), [filteredRecords]);
  const categoryData = useMemo(() => buildCategoryData(filteredRecords), [filteredRecords]);
  const regionData = useMemo(() => buildRegionData(filteredRecords), [filteredRecords]);

  const [hiddenTrend, setHiddenTrend] = useState<Set<string>>(new Set());
  const [hiddenRegion, setHiddenRegion] = useState<Set<string>>(new Set());

  const toggleTrend = useCallback((key: string) => {
    setHiddenTrend((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }, []);

  const toggleRegion = useCallback((key: string) => {
    setHiddenRegion((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  }, []);

  // ── Loading Skeleton ──────────────────────────────────────────────────────
  if (!isInitialized) {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl border border-border/30 bg-card/50 p-8">
          <ChartSkeleton height={360} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-3xl border border-border/30 bg-card/50 p-6">
              <ChartSkeleton height={220} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* ── Primary: Revenue & Orders Trend ──────────────────────── */}
      <ChartCard
        title="Revenue & Orders Trend"
        subtitle="Monthly performance overview"
        icon={TrendingUp}
        className="p-8"
      >
        {trendData.length === 0 ? (
          <ChartEmptyState message="No trend data for the selected period" />
        ) : (
          <>
            <div className="flex items-center justify-end mb-4">
              <InteractiveLegend
                items={[
                  { key: "revenue", label: "Revenue", color: CHART_COLORS[0] },
                  { key: "orders", label: "Orders", color: CHART_COLORS[1] },
                ]}
                hidden={hiddenTrend}
                onToggle={toggleTrend}
              />
            </div>
            <div style={{ filter: "drop-shadow(0 0 12px rgba(99,179,237,0.3))" }}>
              <ResponsiveContainer width="100%" height={360}>
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGradFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS[0]} stopOpacity={0.35} />
                      <stop offset="45%" stopColor={CHART_COLORS[0]} stopOpacity={0.12} />
                      <stop offset="100%" stopColor={CHART_COLORS[0]} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="ordGradFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS[1]} stopOpacity={0.35} />
                      <stop offset="45%" stopColor={CHART_COLORS[1]} stopOpacity={0.12} />
                      <stop offset="100%" stopColor={CHART_COLORS[1]} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="2 6"
                    stroke="rgba(255,255,255,0.09)"
                    opacity={0.06}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 12, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => v.slice(0, 3)}
                    dy={12}
                  />
                  <YAxis
                    tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`}
                    dx={-8}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ stroke: "rgba(255,255,255,0.06)", strokeWidth: 1 }}
                    formatter={(value: number, name: string) => [
                      name === "revenue" ? formatCurrency(value) : formatNumber(value),
                      name === "revenue" ? "Revenue" : "Orders",
                    ]}
                  />
                  {/* Revenue fill */}
                  {!hiddenTrend.has("revenue") && (
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="none"
                      strokeWidth={0}
                      fill="url(#revGradFill)"
                      fillOpacity={1}
                      activeDot={false}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  )}
                  {/* Revenue bright top stroke */}
                  {!hiddenTrend.has("revenue") && (
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke={CHART_COLORS_BRIGHT[0]}
                      strokeWidth={2.5}
                      fill="transparent"
                      fillOpacity={0}
                      activeDot={{ r: 5, strokeWidth: 0, fill: CHART_COLORS_BRIGHT[0] }}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  )}
                  {/* Orders fill */}
                  {!hiddenTrend.has("orders") && (
                    <Area
                      type="monotone"
                      dataKey="orders"
                      stroke="none"
                      strokeWidth={0}
                      fill="url(#ordGradFill)"
                      fillOpacity={1}
                      activeDot={false}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  )}
                  {/* Orders bright top stroke */}
                  {!hiddenTrend.has("orders") && (
                    <Area
                      type="monotone"
                      dataKey="orders"
                      stroke={CHART_COLORS_BRIGHT[1]}
                      strokeWidth={2.5}
                      fill="transparent"
                      fillOpacity={0}
                      activeDot={{ r: 5, strokeWidth: 0, fill: CHART_COLORS_BRIGHT[1] }}
                      isAnimationActive={true}
                      animationDuration={1200}
                      animationEasing="ease-out"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </ChartCard>

      {/* ── Secondary Charts Row ───────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Pie: Category Distribution ────────────────────────── */}
        <ChartCard
          title="By Category"
          subtitle="Revenue share"
          icon={PieIcon}
          delay={0.1}
        >
          {categoryData.length === 0 ? (
            <ChartEmptyState message="No category data" />
          ) : (
            <>
              <div style={{ filter: "drop-shadow(0 0 12px rgba(99,179,237,0.3))" }}>
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="45%"
                      innerRadius={58}
                      outerRadius={86}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="none"
                      isAnimationActive={true}
                      animationDuration={800}
                      animationBegin={200}
                    >
                      {categoryData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value: number) => [formatCurrency(value), "Revenue"]}
                      itemStyle={{ color: "hsl(210, 20%, 98%)" }}
                    />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: "11px", color: "hsl(215, 15%, 55%)", paddingTop: "16px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2">
                {categoryData.slice(0, 3).map((cat, i) => (
                  <div key={cat.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[i] }}
                      />
                      <span className="text-muted-foreground">{cat.category}</span>
                    </div>
                    <span className="font-mono font-medium text-foreground/80">{cat.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </ChartCard>

        {/* ── Bar: Regional Comparison ──────────────────────────── */}
        <ChartCard
          title="By Region"
          subtitle="Regional performance"
          icon={BarChart3}
          delay={0.15}
        >
          {regionData.length === 0 ? (
            <ChartEmptyState message="No regional data" />
          ) : (
            <>
              <div className="flex items-center justify-end mb-2">
                <InteractiveLegend
                  items={[
                    { key: "revenue", label: "Revenue", color: CHART_COLORS[0] },
                    { key: "orders", label: "Orders", color: CHART_COLORS[2] },
                  ]}
                  hidden={hiddenRegion}
                  onToggle={toggleRegion}
                />
              </div>
              <div style={{ filter: "drop-shadow(0 0 12px rgba(99,179,237,0.2))" }}>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={regionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="2 6"
                      stroke="rgba(255,255,255,0.09)"
                      opacity={0.06}
                      vertical={false}
                    />
                    <XAxis
                      dataKey="region"
                      tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      dy={8}
                    />
                    <YAxis
                      tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`}
                      dx={-4}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      cursor={{ fill: "rgba(255,255,255,0.03)" }}
                      formatter={(value: number, name: string) => [
                        name === "revenue" ? formatCurrency(value) : formatNumber(value),
                        name === "revenue" ? "Revenue" : "Orders",
                      ]}
                    />
                    <defs>
                      <linearGradient id="barGradRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS[0]} stopOpacity={0.9} />
                        <stop offset="100%" stopColor={CHART_COLORS[0]} stopOpacity={0.4} />
                      </linearGradient>
                      <linearGradient id="barGradOrd" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART_COLORS[2]} stopOpacity={0.9} />
                        <stop offset="100%" stopColor={CHART_COLORS[2]} stopOpacity={0.4} />
                      </linearGradient>
                    </defs>
                    {!hiddenRegion.has("revenue") && (
                      <Bar
                        dataKey="revenue"
                        fill="url(#barGradRev)"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={true}
                        animationDuration={800}
                      />
                    )}
                    {!hiddenRegion.has("orders") && (
                      <Bar
                        dataKey="orders"
                        fill="url(#barGradOrd)"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                        isAnimationActive={true}
                        animationDuration={800}
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </ChartCard>

        {/* ── Area: User Growth ─────────────────────────────────── */}
        <ChartCard
          title="User Growth"
          subtitle="Monthly trend"
          icon={Users}
          delay={0.2}
        >
          {trendData.length === 0 ? (
            <ChartEmptyState message="No user data" />
          ) : (
            <div style={{ filter: "drop-shadow(0 0 12px rgba(99,179,237,0.25))" }}>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="usersGradNew" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART_COLORS[2]} stopOpacity={0.35} />
                      <stop offset="45%" stopColor={CHART_COLORS[2]} stopOpacity={0.12} />
                      <stop offset="100%" stopColor={CHART_COLORS[2]} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="2 6"
                    stroke="rgba(255,255,255,0.09)"
                    opacity={0.06}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => v.slice(0, 3)}
                    dy={8}
                  />
                  <YAxis
                    tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatNumber(v, true)}
                    dx={-4}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ stroke: "rgba(255,255,255,0.06)", strokeWidth: 1 }}
                    formatter={(value: number) => [formatNumber(value), "Users"]}
                  />
                  {/* Fill */}
                  <Area
                    type="monotone"
                    dataKey="users"
                    stroke="none"
                    strokeWidth={0}
                    fill="url(#usersGradNew)"
                    fillOpacity={1}
                    activeDot={false}
                    isAnimationActive={true}
                    animationDuration={1200}
                    animationEasing="ease-out"
                  />
                  {/* Bright top stroke */}
                  <Area
                    type="monotone"
                    dataKey="users"
                    stroke={CHART_COLORS_BRIGHT[2]}
                    strokeWidth={2.5}
                    fill="transparent"
                    fillOpacity={0}
                    activeDot={{ r: 5, strokeWidth: 0, fill: CHART_COLORS_BRIGHT[2] }}
                    isAnimationActive={true}
                    animationDuration={1200}
                    animationEasing="ease-out"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}