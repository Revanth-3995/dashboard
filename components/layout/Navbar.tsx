"use client";

import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Bell, Search, ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import { useDashboardStore } from "@/store/dashboard";

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const { filteredRecords, allRecords } = useDashboardStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="h-14 flex items-center justify-between px-6 lg:px-8 border-b border-white/[0.06] bg-white/[0.02] backdrop-blur-xl shrink-0">
      {/* Left: breadcrumb + live indicator */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-foreground">Dashboard</span>
        <span className="text-muted-foreground/40 text-sm">/</span>
        <span className="text-sm text-muted-foreground">Overview</span>
        <span className="text-muted-foreground/30 text-xs mx-2">•</span>
        <span className="text-xs text-muted-foreground/60">
          {filteredRecords.length.toLocaleString()} of {allRecords.length.toLocaleString()} records
        </span>

        {/* Live pulse indicator */}
        <div className="hidden sm:flex items-center gap-1.5 ml-2 pl-2 border-l border-border/20">
          <div className="relative flex items-center justify-center w-3 h-3">
            {/* Sonar ring */}
            <span
              className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 pulse-ring"
              aria-hidden="true"
            />
            {/* Core dot */}
            <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-emerald-400" />
          </div>
          <span
            className="text-emerald-400 uppercase tracking-wider"
            style={{ fontSize: "10px", fontFamily: "var(--font-mono)" }}
          >
            Live
          </span>
        </div>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-1">
        <button className="p-2 rounded-lg hover:bg-white/[0.05] text-muted-foreground hover:text-foreground transition-colors">
          <Search className="w-4 h-4" />
        </button>

        <button className="relative p-2 rounded-lg hover:bg-white/[0.05] text-muted-foreground hover:text-foreground transition-colors">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-primary rounded-full" />
        </button>

        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="p-2 rounded-lg hover:bg-white/[0.05] text-muted-foreground hover:text-foreground transition-colors"
        >
          {mounted ? (
            theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />
          ) : (
            <Sun className="w-4 h-4 opacity-0" />
          )}
        </button>

        <div className="w-px h-5 bg-border/30 mx-1" />

        {/* Avatar */}
        <button className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-white/[0.05] transition-colors">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-primary to-accent flex items-center justify-center text-[10px] font-bold text-white">
            A
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-medium leading-tight">Admin</p>
          </div>
          <ChevronDown className="w-3 h-3 text-muted-foreground hidden sm:block" />
        </button>
      </div>
    </header>
  );
}