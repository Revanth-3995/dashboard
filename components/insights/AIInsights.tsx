"use client";

import { motion } from "framer-motion";
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Target,
  ArrowRight,
  Brain,
  Users,
  Calendar,
  BarChart3,
} from "lucide-react";
import { useDashboardStore } from "@/store/dashboard";
import { useMemo, useRef, useState, useCallback } from "react";
import { buildTrendData } from "@/lib/transform";
import { formatCurrency, formatNumber } from "@/lib/utils";
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip } from "recharts";
import { cn } from "@/lib/utils";

const tooltipStyle: React.CSSProperties = {
  background: "rgba(8,15,35,0.95)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(255, 255, 255, 0.08)",
  borderRadius: "14px",
  color: "hsl(210, 20%, 98%)",
  fontSize: "13px",
  padding: "10px 14px",
  boxShadow: "0 20px 40px -8px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06)",
};

// ─── Insight Generator ────────────────────────────────────────────────────────

interface InsightData {
  icon: React.ElementType;
  title: string;
  description: string;
  color: string;
  bgColor: string;
  borderColor: string;
  accentColor: string;
  metric?: string;
}

function generateInsights(
  filteredRecords: typeof useDashboardStore.prototype extends never ? never : ReturnType<typeof useDashboardStore.getState>["filteredRecords"],
  kpis: ReturnType<typeof useDashboardStore.getState>["kpis"]
): InsightData[] {
  if (!kpis || filteredRecords.length === 0) return [];

  const insights: InsightData[] = [];

  const categoryMap = new Map<string, { revenue: number; orders: number }>();
  filteredRecords.forEach((r) => {
    const curr = categoryMap.get(r.category) || { revenue: 0, orders: 0 };
    curr.revenue += r.revenue;
    curr.orders += r.orders;
    categoryMap.set(r.category, curr);
  });
  const categorySorted = [...categoryMap.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
  const topCategory = categorySorted[0];
  const bottomCategory = categorySorted[categorySorted.length - 1];

  if (topCategory) {
    insights.push({
      icon: TrendingUp,
      title: "Top Category",
      description: `${topCategory[0]} leads with ${formatCurrency(topCategory[1].revenue)} revenue and ${formatNumber(topCategory[1].orders)} orders.`,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/8",
      borderColor: "border-emerald-500/15",
      accentColor: "rgba(16,185,129,0.15)",
      metric: formatCurrency(topCategory[1].revenue, true),
    });
  }

  const regionMap = new Map<string, { revenue: number; orders: number; users: number }>();
  filteredRecords.forEach((r) => {
    const curr = regionMap.get(r.region) || { revenue: 0, orders: 0, users: 0 };
    curr.revenue += r.revenue;
    curr.orders += r.orders;
    curr.users += r.users;
    regionMap.set(r.region, curr);
  });
  const regionSorted = [...regionMap.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
  const bestRegion = regionSorted[0];
  const worstRegion = regionSorted[regionSorted.length - 1];

  if (bestRegion && worstRegion && bestRegion[0] !== worstRegion[0]) {
    const diff = ((bestRegion[1].revenue - worstRegion[1].revenue) / worstRegion[1].revenue * 100);
    insights.push({
      icon: BarChart3,
      title: "Regional Gap",
      description: `${bestRegion[0]} outperforms ${worstRegion[0]} by ${diff.toFixed(0)}% in revenue. Consider rebalancing regional strategy.`,
      color: "text-blue-400",
      bgColor: "bg-blue-500/8",
      borderColor: "border-blue-500/15",
      accentColor: "rgba(59,130,246,0.15)",
      metric: `+${diff.toFixed(0)}%`,
    });
  }

  const avgOrderValue = kpis.ordersCount > 0 ? kpis.totalRevenue / kpis.ordersCount : 0;
  insights.push({
    icon: Users,
    title: "Avg Order Value",
    description: `Average order value is ${formatCurrency(avgOrderValue)}. ${avgOrderValue > 200 ? "Premium segment performing well." : "Consider upselling strategies to increase AOV."
      }`,
    color: "text-purple-400",
    bgColor: "bg-purple-500/8",
    borderColor: "border-purple-500/15",
    accentColor: "rgba(168,85,247,0.15)",
    metric: formatCurrency(avgOrderValue),
  });

  const statusMap = new Map<string, number>();
  filteredRecords.forEach((r) => statusMap.set(r.status, (statusMap.get(r.status) || 0) + 1));
  const completionRate = ((statusMap.get("completed") || 0) / filteredRecords.length * 100);
  const cancellationRate = ((statusMap.get("cancelled") || 0) / filteredRecords.length * 100);

  if (cancellationRate > 15) {
    insights.push({
      icon: AlertTriangle,
      title: "High Cancellations",
      description: `Cancellation rate is ${cancellationRate.toFixed(1)}% — above the 15% threshold. Investigate order funnel friction.`,
      color: "text-red-400",
      bgColor: "bg-red-500/8",
      borderColor: "border-red-500/15",
      accentColor: "rgba(239,68,68,0.15)",
      metric: `${cancellationRate.toFixed(1)}%`,
    });
  } else {
    insights.push({
      icon: Target,
      title: "Fulfillment Health",
      description: `${completionRate.toFixed(1)}% completion rate with only ${cancellationRate.toFixed(1)}% cancellations. Order pipeline is healthy.`,
      color: "text-emerald-400",
      bgColor: "bg-emerald-500/8",
      borderColor: "border-emerald-500/15",
      accentColor: "rgba(16,185,129,0.15)",
      metric: `${completionRate.toFixed(1)}%`,
    });
  }

  if (kpis.growthPercent !== 0) {
    const isGrowing = kpis.growthPercent > 0;
    insights.push({
      icon: isGrowing ? TrendingUp : TrendingDown,
      title: isGrowing ? "Growth Momentum" : "Declining Trend",
      description: isGrowing
        ? `Revenue grew ${kpis.growthPercent.toFixed(1)}% vs prior period. Sustain with expanded marketing.`
        : `Revenue declined ${Math.abs(kpis.growthPercent).toFixed(1)}%. Prioritize retention and re-engagement.`,
      color: isGrowing ? "text-emerald-400" : "text-amber-400",
      bgColor: isGrowing ? "bg-emerald-500/8" : "bg-amber-500/8",
      borderColor: isGrowing ? "border-emerald-500/15" : "border-amber-500/15",
      accentColor: isGrowing ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)",
      metric: `${kpis.growthPercent > 0 ? "+" : ""}${kpis.growthPercent.toFixed(1)}%`,
    });
  }

  if (bottomCategory && categorySorted.length > 1) {
    const topPct = topCategory[1].revenue / kpis.totalRevenue * 100;
    const btmPct = bottomCategory[1].revenue / kpis.totalRevenue * 100;
    insights.push({
      icon: AlertTriangle,
      title: "Opportunity Gap",
      description: `${bottomCategory[0]} contributes only ${btmPct.toFixed(1)}% of revenue vs ${topCategory[0]}'s ${topPct.toFixed(1)}%. Explore growth levers.`,
      color: "text-amber-400",
      bgColor: "bg-amber-500/8",
      borderColor: "border-amber-500/15",
      accentColor: "rgba(245,158,11,0.15)",
    });
  }

  return insights.slice(0, 5);
}

// ─── Insight Card with cursor-follow glow ────────────────────────────────────

function InsightCard({
  insight,
  index,
}: {
  insight: InsightData;
  index: number;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [glowPos, setGlowPos] = useState({ x: 50, y: 50 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setGlowPos({ x, y });
  }, []);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 + index * 0.07, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{
        y: -2,
        transition: { duration: 0.2, ease: "easeOut" },
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "group relative rounded-2xl border backdrop-blur-xl p-4 cursor-pointer overflow-hidden",
        "transition-shadow duration-300",
        insight.borderColor,
        insight.bgColor,
        "hover:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.4)]"
      )}
    >
      {/* Cursor-follow glow */}
      <div
        className="absolute inset-0 pointer-events-none rounded-2xl transition-opacity duration-300"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(circle 80px at ${glowPos.x}% ${glowPos.y}%, ${insight.accentColor}, transparent 70%)`,
        }}
      />

      {/* Blurred accent background blob */}
      <div
        className="absolute -top-4 -right-4 w-20 h-20 rounded-full pointer-events-none blur-2xl opacity-20"
        style={{ backgroundColor: insight.accentColor }}
      />

      <div className="flex items-start gap-3 relative z-10">
        <div
          className={cn(
            "p-2 rounded-xl border shrink-0 transition-all duration-300 group-hover:scale-110",
            insight.bgColor,
            insight.borderColor,
            insight.color
          )}
          style={{
            boxShadow: isHovered ? `0 0 16px ${insight.accentColor}` : "none",
          }}
        >
          <insight.icon className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-foreground">{insight.title}</h4>
            {insight.metric && (
              <motion.span
                className={cn("text-xs font-bold tabular-nums", insight.color)}
                animate={isHovered ? { scale: 1.08 } : { scale: 1 }}
                transition={{ duration: 0.15 }}
              >
                {insight.metric}
              </motion.span>
            )}
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed mt-1">{insight.description}</p>
        </div>

        <ArrowRight className="w-4 h-4 text-muted-foreground/40 shrink-0 mt-1 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
      </div>
    </motion.div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function AIInsights() {
  const { filteredRecords, kpis, isInitialized } = useDashboardStore();
  const trendData = useMemo(() => buildTrendData(filteredRecords), [filteredRecords]);

  const forecastData = useMemo(() => {
    if (!trendData || trendData.length === 0) return [];
    const lastThree = trendData.slice(-3);
    const avgGrowth =
      lastThree.reduce((acc, d, i) => {
        if (i === 0) return acc;
        return acc + (d.revenue - lastThree[i - 1].revenue);
      }, 0) / Math.max(1, lastThree.length - 1);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const lastMonth = trendData[trendData.length - 1];
    const lastMonthIndex = months.findIndex((m) => lastMonth?.month?.startsWith(m));

    return [
      ...trendData.map((d) => ({ ...d, forecast: undefined as number | undefined })),
      ...Array.from({ length: 3 }, (_, i) => ({
        month: months[(lastMonthIndex + i + 1) % 12],
        revenue: undefined as number | undefined,
        orders: undefined as number | undefined,
        users: undefined as number | undefined,
        forecast: Math.max(0, (lastMonth?.revenue || 0) + avgGrowth * (i + 1)),
      })),
    ];
  }, [trendData]);

  const insights = useMemo(() => generateInsights(filteredRecords, kpis), [filteredRecords, kpis]);

  if (!isInitialized) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="shimmer w-10 h-10 rounded-xl" />
          <div className="space-y-2">
            <div className="shimmer h-5 w-48 rounded-md" />
            <div className="shimmer h-3 w-64 rounded-md" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-3xl border border-border/30 bg-card/50 p-6">
            <div className="shimmer h-[280px] rounded-2xl" />
          </div>
          <div className="lg:col-span-5 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="shimmer h-24 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (filteredRecords.length === 0) return null;

  return (
    <div className="space-y-6">
      {/* Section header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-center gap-3"
      >
        <div className="p-2 rounded-xl bg-primary/10 border border-primary/15 relative">
          <Brain className="w-5 h-5 text-primary" />
          {/* Subtle glow on the icon */}
          <div className="absolute inset-0 rounded-xl bg-primary/10 blur-md pointer-events-none" />
        </div>
        <div>
          <h2
            className="text-xl font-bold tracking-tight text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            AI Forecast & Insights
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Predictive analytics powered by your data • {insights.length} insights generated
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── Large Forecast Chart Panel ───────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ y: -2, transition: { duration: 0.25, ease: "easeOut" } }}
          className="lg:col-span-7 relative rounded-3xl border border-border/30 bg-card/40 backdrop-blur-2xl p-6 overflow-hidden transition-shadow duration-300 hover:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.4),0_0_0_1px_rgba(99,179,237,0.06)]"
        >
          {/* Background gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.04] to-accent/[0.02] pointer-events-none rounded-3xl" />
          {/* Blurred accent blob */}
          <div
            className="absolute -top-8 -right-8 w-40 h-40 rounded-full blur-3xl pointer-events-none"
            style={{ background: "radial-gradient(circle, rgba(99,179,237,0.08) 0%, transparent 70%)" }}
          />
          {/* Top highlight */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent rounded-t-3xl" />

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3
                  className="text-base font-bold text-foreground tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Revenue Forecast
                </h3>
                <p className="text-xs text-muted-foreground mt-1">3-month projection based on current trends</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 rounded-full bg-[hsl(212,100%,65%)]" />
                  <span className="text-[11px] text-muted-foreground">Actual</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 rounded-full bg-[hsl(265,80%,70%)]" style={{ opacity: 0.6 }} />
                  <span className="text-[11px] text-muted-foreground">Projected</span>
                </div>
              </div>
            </div>

            {forecastData.length === 0 ? (
              <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">
                Not enough data points for forecasting
              </div>
            ) : (
              <div style={{ filter: "drop-shadow(0 0 12px rgba(99,179,237,0.25))" }}>
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="forecastActual" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(212, 100%, 65%)" stopOpacity={0.35} />
                        <stop offset="45%" stopColor="hsl(212, 100%, 65%)" stopOpacity={0.12} />
                        <stop offset="100%" stopColor="hsl(212, 100%, 65%)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="forecastProjected" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="hsl(265, 80%, 70%)" stopOpacity={0.35} />
                        <stop offset="45%" stopColor="hsl(265, 80%, 70%)" stopOpacity={0.12} />
                        <stop offset="100%" stopColor="hsl(265, 80%, 70%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="month"
                      tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => v?.slice(0, 3) || ""}
                      dy={8}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value: number, name: string) => [
                        formatCurrency(value),
                        name === "revenue" ? "Actual" : "Projected",
                      ]}
                    />
                    {/* Actual fill */}
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="none"
                      strokeWidth={0}
                      fill="url(#forecastActual)"
                      fillOpacity={1}
                      connectNulls={false}
                      activeDot={false}
                      isAnimationActive={true}
                      animationDuration={1200}
                    />
                    {/* Actual bright stroke */}
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="hsl(212, 100%, 78%)"
                      strokeWidth={2.5}
                      fill="transparent"
                      fillOpacity={0}
                      connectNulls={false}
                      activeDot={{ r: 4, strokeWidth: 0, fill: "hsl(212, 100%, 78%)" }}
                      isAnimationActive={true}
                      animationDuration={1200}
                    />
                    {/* Forecast fill */}
                    <Area
                      type="monotone"
                      dataKey="forecast"
                      stroke="none"
                      strokeWidth={0}
                      fill="url(#forecastProjected)"
                      fillOpacity={1}
                      connectNulls={false}
                      activeDot={false}
                      isAnimationActive={true}
                      animationDuration={1200}
                    />
                    {/* Forecast dashed stroke */}
                    <Area
                      type="monotone"
                      dataKey="forecast"
                      stroke="hsl(265, 80%, 82%)"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      fill="transparent"
                      fillOpacity={0}
                      connectNulls={false}
                      activeDot={{ r: 4, strokeWidth: 0, fill: "hsl(265, 80%, 82%)" }}
                      isAnimationActive={true}
                      animationDuration={1200}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </motion.div>

        {/* ── Insight Cards Stack ──────────────────────── */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {insights.map((insight, i) => (
            <InsightCard key={`${insight.title}-${i}`} insight={insight} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}