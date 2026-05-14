"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import CountUp from "react-countup";
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Users, Percent } from "lucide-react";
import { useDashboardStore } from "@/store/dashboard";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, AreaChart, Area } from "recharts";
import { useRef, useCallback, useEffect, useState } from "react";

// Generate sparkline data
function generateSparklineData(change: number) {
  const isPositive = change >= 0;
  return Array.from({ length: 12 }).map((_, i) => ({
    value: 100 + (isPositive ? i * (Math.random() * 5) : -i * (Math.random() * 5)) + Math.random() * 10,
  }));
}

// Entrance animation variants
const entranceVariants = {
  hidden: {
    opacity: 0,
    y: 20,
    scale: 0.96,
    filter: "blur(8px)",
  },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      duration: 0.5,
      delay,
      ease: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
    },
  }),
};

// Cursor tracking glow hook
function useCursorGlow() {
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

  return { ref, glowStyle, handleMouseMove, handleMouseLeave };
}

/* ─── Featured KPI Card ───────────────────────────── */
function FeaturedKPI({
  title,
  value,
  prefix,
  suffix,
  change,
  icon: Icon,
  format = "number",
}: {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  change: number;
  icon: React.ElementType;
  format?: "currency" | "number" | "percent";
}) {
  const isPositive = change >= 0;
  const sparklineData = generateSparklineData(change);
  const color = isPositive ? "#10b981" : "#ef4444";
  const { ref, glowStyle, handleMouseMove, handleMouseLeave } = useCursorGlow();

  const formatValue = (v: number) => {
    if (format === "currency") {
      if (v >= 1_000_000) return v / 1_000_000;
      if (v >= 1_000) return v / 1_000;
    }
    return v;
  };

  const getDecimals = () => {
    if (format === "percent") return 1;
    if (format === "currency") {
      if (value >= 1_000_000) return 2;
      if (value >= 1_000) return 1;
    }
    return 0;
  };

  const getDisplaySuffix = () => {
    if (suffix) return suffix;
    if (format === "currency") {
      if (value >= 1_000_000) return "M";
      if (value >= 1_000) return "K";
    }
    return "";
  };

  return (
    <motion.div
      custom={0}
      variants={entranceVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden rounded-3xl p-7 group cursor-pointer"
      style={{
        background: "rgba(255,255,255,0.03)",
        backdropFilter: "blur(24px) saturate(180%)",
        WebkitBackdropFilter: "blur(24px) saturate(180%)",
        border: "1px solid rgba(255,255,255,0.06)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 24px 48px -12px rgba(0,0,0,0.4)",
      }}
    >
      {/* Cursor glow overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none transition-opacity duration-300 rounded-3xl"
        style={glowStyle}
      />

      {/* Revenue gradient wash */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.07] via-transparent to-accent/[0.04] pointer-events-none" />

      {/* Large decorative blurred circle */}
      <div
        className="absolute -bottom-16 -right-16 w-48 h-48 rounded-full pointer-events-none"
        style={{
          background: isPositive
            ? "radial-gradient(circle, rgba(16,185,129,0.12) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(239,68,68,0.10) 0%, transparent 70%)",
          filter: "blur(24px)",
        }}
      />

      <div className="relative z-10">
        {/* Title + Icon */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            {/* Icon container with glow ring */}
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 rounded-xl bg-primary/20 blur-md scale-125" />
              <div className="relative w-10 h-10 rounded-xl flex items-center justify-center bg-primary/10 border border-primary/20">
                <Icon
                  className="w-5 h-5 text-primary"
                  style={{ filter: "drop-shadow(0 0 6px hsl(var(--primary)/0.8))" }}
                />
              </div>
            </div>
            <p className="text-sm font-semibold text-muted-foreground">{title}</p>
          </div>
          <div
            className={cn(
              "flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full",
              isPositive
                ? "text-emerald-500 bg-emerald-500/10"
                : "text-red-500 bg-red-500/10"
            )}
          >
            {isPositive ? (
              <TrendingUp className="w-3 h-3" style={{ filter: "drop-shadow(0 0 4px rgba(16,185,129,0.8))" }} />
            ) : (
              <TrendingDown className="w-3 h-3" style={{ filter: "drop-shadow(0 0 4px rgba(239,68,68,0.8))" }} />
            )}
            {Math.abs(change).toFixed(1)}%
          </div>
        </div>

        {/* Large Value */}
        <div className="flex items-baseline gap-1.5 mb-5">
          {prefix && (
            <span className="text-2xl font-medium text-muted-foreground">{prefix}</span>
          )}
          <CountUp
            start={0}
            end={formatValue(value)}
            duration={2.5}
            decimals={getDecimals()}
            separator=","
            className="text-5xl font-extrabold tracking-tight text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          />
          {getDisplaySuffix() && (
            <span className="text-2xl font-medium text-muted-foreground">
              {getDisplaySuffix()}
            </span>
          )}
        </div>

        {/* Sparkline */}
        <div className="h-12 w-full opacity-50 group-hover:opacity-80 transition-opacity duration-300">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparklineData}>
              <defs>
                <linearGradient id="featuredSpark" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="value"
                stroke={color}
                strokeWidth={1.5}
                fill="url(#featuredSpark)"
                isAnimationActive={true}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
}

/* ─── Compact KPI Card ─────────────────────────────── */
function CompactKPI({
  title,
  value,
  prefix,
  suffix,
  change,
  icon: Icon,
  delay,
  format = "number",
}: {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  change: number;
  icon: React.ElementType;
  delay: number;
  format?: "currency" | "number" | "percent";
}) {
  const isPositive = change >= 0;
  const sparklineData = generateSparklineData(change);
  const color = isPositive ? "#10b981" : "#ef4444";
  const { ref, glowStyle, handleMouseMove, handleMouseLeave } = useCursorGlow();

  const formatValue = (v: number) => {
    if (format === "currency") {
      if (v >= 1_000_000) return v / 1_000_000;
      if (v >= 1_000) return v / 1_000;
    }
    return v;
  };

  const getDecimals = () => {
    if (format === "percent") return 1;
    if (format === "currency") {
      if (value >= 1_000_000) return 2;
      if (value >= 1_000) return 1;
    }
    return 0;
  };

  const getDisplaySuffix = () => {
    if (suffix) return suffix;
    if (format === "currency") {
      if (value >= 1_000_000) return "M";
      if (value >= 1_000) return "K";
    }
    return "";
  };

  return (
    <motion.div
      custom={delay}
      variants={entranceVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden rounded-2xl p-5 group cursor-pointer"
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
        className="absolute inset-0 pointer-events-none transition-opacity duration-300 rounded-2xl"
        style={glowStyle}
      />

      <div className="relative z-10">
        {/* Title + Icon */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {/* Icon container */}
            <div className="relative w-9 h-9 shrink-0">
              <div className="absolute inset-0 rounded-xl bg-muted/40 blur-md scale-110" />
              <div className="relative w-9 h-9 rounded-xl flex items-center justify-center bg-muted/60 border border-white/[0.06]">
                <Icon
                  className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors"
                />
              </div>
            </div>
            <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              {title}
            </p>
          </div>
          <div
            className={cn(
              "flex items-center gap-0.5 text-[10px] font-bold px-2 py-1 rounded-full shrink-0",
              isPositive
                ? "text-emerald-500 bg-emerald-500/10"
                : "text-red-500 bg-red-500/10"
            )}
          >
            {isPositive ? (
              <TrendingUp className="w-3 h-3" />
            ) : (
              <TrendingDown className="w-3 h-3" />
            )}
            {Math.abs(change).toFixed(1)}%
          </div>
        </div>

        {/* Value */}
        <div className="flex items-baseline gap-1 mb-3">
          {prefix && (
            <span className="text-sm font-medium text-muted-foreground">{prefix}</span>
          )}
          <CountUp
            start={0}
            end={formatValue(value)}
            duration={2.5}
            delay={delay}
            decimals={getDecimals()}
            separator=","
            className="text-3xl font-bold tracking-tight text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          />
          {getDisplaySuffix() && (
            <span className="text-sm font-medium text-muted-foreground">
              {getDisplaySuffix()}
            </span>
          )}
        </div>
      </div>

      {/* Sparkline */}
      <div className="h-12 w-full opacity-50 group-hover:opacity-80 transition-opacity duration-300">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sparklineData}>
            <defs>
              <linearGradient id={`compactSpark-${delay}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.25} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={1.5}
              fill={`url(#compactSpark-${delay})`}
              isAnimationActive={true}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

/* ─── Summary Stats Card ───────────────────────────── */
function SummaryCard({ kpis }: { kpis: any }) {
  const stats = [
    {
      label: "Avg Order Value",
      value: kpis.ordersCount > 0 ? kpis.totalRevenue / kpis.ordersCount : 0,
    },
    {
      label: "Revenue / User",
      value: kpis.activeUsers > 0 ? kpis.totalRevenue / kpis.activeUsers : 0,
    },
  ];

  return (
    <motion.div
      custom={0.3}
      variants={entranceVariants}
      initial="hidden"
      animate="visible"
      className="relative overflow-hidden rounded-2xl p-5"
      style={{
        background: "rgba(255,255,255,0.03)",
        backdropFilter: "blur(24px) saturate(180%)",
        WebkitBackdropFilter: "blur(24px) saturate(180%)",
        border: "1px solid rgba(255,255,255,0.06)",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 24px 48px -12px rgba(0,0,0,0.4)",
      }}
    >
      <p className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase mb-4">
        Key Ratios
      </p>
      <div className="space-y-4">
        {stats.map((stat) => (
          <div key={stat.label}>
            <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
            <p
              className="text-xl font-bold text-foreground tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              ${stat.value.toFixed(2)}
            </p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

/* ─── KPI Grid ──────────────────────────────────────── */
export function KPIGrid() {
  const { kpis, isInitialized } = useDashboardStore();

  if (!isInitialized || !kpis) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl p-6 space-y-4"
            style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <div className="shimmer h-3 w-24 rounded-full" />
            <div className="shimmer h-8 w-32 rounded-lg" />
            <div className="shimmer h-4 w-20 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Featured: Total Revenue */}
      <div className="lg:col-span-5">
        <FeaturedKPI
          title="Total Revenue"
          value={kpis.totalRevenue}
          change={kpis.revenueChange}
          prefix="$"
          icon={DollarSign}
          format="currency"
        />
      </div>

      {/* Right column: compact cards */}
      <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
        <CompactKPI
          title="Orders"
          value={kpis.ordersCount}
          change={kpis.ordersChange}
          icon={ShoppingCart}
          delay={0.08}
          format="number"
        />
        <CompactKPI
          title="Active Users"
          value={kpis.activeUsers}
          change={kpis.usersChange}
          icon={Users}
          delay={0.16}
          format="number"
        />
        <CompactKPI
          title="Growth Rate"
          value={Math.abs(kpis.growthPercent)}
          suffix="%"
          change={kpis.growthPercent}
          icon={Percent}
          delay={0.24}
          format="percent"
        />
      </div>
    </div>
  );
}
