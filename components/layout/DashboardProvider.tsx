"use client";

import { useEffect, useRef, useCallback } from "react";
import { useDashboardStore } from "@/store/dashboard";
import { fetchAndNormalizeSheet, SHEET_CONFIGS } from "@/lib/googleSheets";

const API_KEY = process.env.NEXT_PUBLIC_SHEETS_API_KEY ?? "";

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const initialized = useRef(false);
  const {
    initializeMockData,
    setSheetsData,
    setSheetsStatus,
  } = useDashboardStore();

  // Load sheets data with retry capability
  const loadSheets = useCallback(async () => {
    console.log("🔍 Google Sheets API Key:", API_KEY ? `${API_KEY.substring(0, 10)}...` : "MISSING");
    console.log("🔍 Sheet Configs:", SHEET_CONFIGS);
    
    if (!API_KEY || API_KEY === "your_google_api_key_here" || API_KEY === "your_api_key_here") {
      console.warn("⚠️ API key not configured, skipping Google Sheets fetch");
      return;
    }

    for (const config of SHEET_CONFIGS) {
      const schema = config.schema as "sales" | "users";
      console.log(`📊 Loading ${config.name} (ID: ${config.id})...`);
      setSheetsStatus(schema, "loading");

      try {
        const { records, warnings } = await fetchAndNormalizeSheet(config, API_KEY);
        console.log(`✅ ${config.name}: Loaded ${records.length} records`);
        if (warnings.length > 0) {
          console.warn(`[${config.name}] Warnings:`, warnings);
        }
        setSheetsData(schema, records);
        setSheetsStatus(schema, "success");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        console.error(`❌ [${config.name}] Failed:`, msg);
        setSheetsStatus(schema, "error", msg);
      }
    }
  }, [setSheetsData, setSheetsStatus]);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    // Always start with mock data for immediate display
    initializeMockData();

    // Attempt to load Google Sheets on top of mock data
    loadSheets();
  }, [initializeMockData, loadSheets]);

  return <>{children}</>;
}
