"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Settings,
  Key,
  Eye,
  EyeOff,
  Save,
  Check,
  ExternalLink,
  Database,
  Palette,
  Bell,
  Shield,
  RotateCcw,
  Info,
  Moon,
  Sun,
  Monitor,
  AlertTriangle,
} from "lucide-react";
import { useDashboardStore } from "@/store/dashboard";
import { cn } from "@/lib/utils";
import { useTheme } from "next-themes";
import toast from "react-hot-toast";

// ─── Animation Variants ───────────────────────────────────────────────────────

const stagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20, scale: 0.96, filter: "blur(8px)" },
  show: {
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

// ─── Glass style ──────────────────────────────────────────────────────────────

const glassStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  backdropFilter: "blur(24px) saturate(180%)",
  WebkitBackdropFilter: "blur(24px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.06)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08), 0 24px 48px -12px rgba(0,0,0,0.4)",
};

// ─── Settings Section ─────────────────────────────────────────────────────────

function SettingsSection({
  title,
  icon: Icon,
  description,
  children,
}: {
  title: string;
  icon: React.ElementType;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div variants={fadeUp} className="rounded-2xl overflow-hidden" style={glassStyle}>
      <div className="px-6 py-4 border-b border-white/[0.06] flex items-start gap-3">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <Icon className="w-4 h-4 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
        </div>
      </div>
      <div className="p-6">{children}</div>
    </motion.div>
  );
}

// ─── API Key field ────────────────────────────────────────────────────────────

function ApiKeyField({
  label,
  envVar,
  placeholder,
  helpUrl,
  helpText,
}: {
  label: string;
  envVar: string;
  placeholder: string;
  helpUrl?: string;
  helpText?: string;
}) {
  const [value, setValue] = useState("");
  const [show, setShow] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!value.trim()) {
      toast.error("Enter a value before saving.");
      return;
    }
    setSaved(true);
    toast.success(`${label} saved (session only — add to .env.local to persist)`);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-foreground">{label}</label>
        {helpUrl && (
          <a
            href={helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-[11px] text-primary hover:underline"
          >
            How to get this <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type={show ? "text" : "password"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            className={cn(
              "w-full px-3 py-2.5 pr-10 rounded-xl border text-sm",
              "bg-white/[0.04] border-white/[0.08] text-foreground placeholder:text-muted-foreground/50",
              "focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40",
              "font-mono text-xs transition-all"
            )}
          />
          <button
            onClick={() => setShow(!show)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {show ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
        <motion.button
          onClick={handleSave}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          className={cn(
            "flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200",
            saved
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
              : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
          )}
        >
          {saved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
          {saved ? "Saved" : "Save"}
        </motion.button>
      </div>
      <div className="flex items-start gap-1.5 mt-1">
        <code className="text-[10px] font-mono text-muted-foreground/60 bg-white/[0.04] px-1.5 py-0.5 rounded">
          {envVar}
        </code>
        {helpText && (
          <p className="text-[11px] text-muted-foreground/60 leading-relaxed">{helpText}</p>
        )}
      </div>
    </div>
  );
}

// ─── Toggle row ───────────────────────────────────────────────────────────────

function ToggleRow({
  label,
  description,
  defaultChecked = false,
  onChange,
}: {
  label: string;
  description?: string;
  defaultChecked?: boolean;
  onChange?: (v: boolean) => void;
}) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <div className="flex items-center justify-between py-3 border-b border-white/[0.05] last:border-0">
      <div>
        <p className="text-sm text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <button
        onClick={() => {
          setChecked(!checked);
          onChange?.(!checked);
        }}
        className={cn(
          "relative w-10 rounded-full transition-all duration-200 shrink-0 ml-4",
          "h-[22px]",
          checked ? "bg-primary" : "bg-white/[0.06] border border-white/[0.1]"
        )}
        aria-checked={checked}
        role="switch"
      >
        <motion.div
          animate={{ x: checked ? 18 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="absolute top-[3px] w-4 h-4 rounded-full bg-white shadow-sm"
        />
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { mockData, allRecords, uploadedFiles, resetFilters, initializeMockData } =
    useDashboardStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const handleResetData = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    resetFilters();
    initializeMockData();
    setConfirmReset(false);
    toast.success("Data reset to mock defaults.");
  };

  const THEMES = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ];

  return (
    <div className="space-y-8 max-w-3xl">
      {/* ── Header ── */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96, filter: "blur(8px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      >
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1">
          Config
        </p>
        <h1
          className="text-3xl font-bold tracking-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Settings
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Configure API keys, appearance, and dashboard preferences.
        </p>
      </motion.div>

      <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">

        {/* ── Google Sheets API ── */}
        <SettingsSection
          icon={Key}
          title="Google Sheets Integration"
          description="Connect live spreadsheet data. Sheets must be publicly readable."
        >
          <div className="space-y-5">
            <div
              className="flex items-start gap-2 px-3 py-2.5 rounded-xl text-xs text-muted-foreground"
              style={{ background: "rgba(99,179,237,0.05)", border: "1px solid rgba(99,179,237,0.1)" }}
            >
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-primary" />
              <span>
                Add keys to{" "}
                <code className="font-mono bg-white/[0.06] px-1 py-0.5 rounded text-[10px]">
                  .env.local
                </code>{" "}
                for persistence across sessions. Values entered here are active for this browser
                session only.
              </span>
            </div>
            <ApiKeyField
              label="Sheets API Key"
              envVar="NEXT_PUBLIC_SHEETS_API_KEY"
              placeholder="AIzaSy..."
              helpUrl="https://console.cloud.google.com/apis/credentials"
              helpText="Enable the Sheets API in Google Cloud Console and create an unrestricted key."
            />
            <div className="border-t border-white/[0.06] pt-5 space-y-5">
              <ApiKeyField
                label="Sales Sheet ID"
                envVar="NEXT_PUBLIC_SHEET_ID_SALES"
                placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms"
                helpText="The long ID in your Sheet URL: docs.google.com/spreadsheets/d/YOUR_ID/edit"
              />
              <ApiKeyField
                label="Users Sheet ID"
                envVar="NEXT_PUBLIC_SHEET_ID_USERS"
                placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms"
                helpText="Column headers must include: date, revenue, orders, category, region, status."
              />
            </div>
          </div>
        </SettingsSection>

        {/* ── Appearance ── */}
        <SettingsSection
          icon={Palette}
          title="Appearance"
          description="Choose your preferred color scheme."
        >
          <div className="flex gap-3">
            {THEMES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTheme(id)}
                className="flex-1 flex flex-col items-center gap-2 py-4 rounded-xl transition-all duration-200"
                style={
                  theme === id
                    ? {
                      background: "rgba(99,179,237,0.06)",
                      border: "1px solid rgba(99,179,237,0.2)",
                      color: "hsl(var(--primary))",
                    }
                    : {
                      background: "rgba(255,255,255,0.02)",
                      border: "1px solid rgba(255,255,255,0.06)",
                      color: "hsl(var(--muted-foreground))",
                    }
                }
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{label}</span>
                {theme === id && (
                  <motion.div
                    layoutId="themeIndicator"
                    className="w-1.5 h-1.5 rounded-full bg-primary"
                  />
                )}
              </button>
            ))}
          </div>
        </SettingsSection>

        {/* ── Notifications ── */}
        <SettingsSection
          icon={Bell}
          title="Notifications"
          description="Control in-app toast alerts."
        >
          <div>
            <ToggleRow
              label="Upload success toasts"
              description="Show a notification when a file is successfully parsed"
              defaultChecked={true}
            />
            <ToggleRow
              label="Upload error toasts"
              description="Show a notification when a file fails validation"
              defaultChecked={true}
            />
            <ToggleRow
              label="Export confirmation toasts"
              description="Show a notification after a report is downloaded"
              defaultChecked={true}
            />
            <ToggleRow
              label="Google Sheets sync alerts"
              description="Notify when Sheets data fails to load"
              defaultChecked={true}
            />
          </div>
        </SettingsSection>

        {/* ── Data & Storage ── */}
        <SettingsSection
          icon={Database}
          title="Data & Storage"
          description="Manage the data sources loaded in this session."
        >
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Mock records", value: mockData.length.toLocaleString() },
                { label: "Total records", value: allRecords.length.toLocaleString() },
                { label: "Uploaded files", value: uploadedFiles.length },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="rounded-xl px-4 py-3 text-center"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                >
                  <p
                    className="text-lg font-bold text-foreground"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {value}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-white/[0.06] pt-4 flex flex-col gap-3">
              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  Data is stored in memory only and resets when you reload the page. Upload files on
                  the{" "}
                  <a href="/dashboard/uploads" className="text-primary hover:underline">
                    Uploads
                  </a>{" "}
                  page to add persistent session data.
                </span>
              </div>

              <motion.button
                onClick={handleResetData}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 w-fit",
                  confirmReset
                    ? "bg-destructive/10 text-destructive border border-destructive/30"
                    : "bg-white/[0.04] text-muted-foreground border border-white/[0.06] hover:text-foreground hover:border-white/[0.12]"
                )}
              >
                {confirmReset ? (
                  <>
                    <AlertTriangle className="w-4 h-4" />
                    Click again to confirm reset
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Reset to mock data defaults
                  </>
                )}
              </motion.button>
            </div>
          </div>
        </SettingsSection>

        {/* ── Privacy ── */}
        <SettingsSection
          icon={Shield}
          title="Privacy"
          description="This dashboard runs entirely in your browser."
        >
          <div className="space-y-3 text-sm text-muted-foreground">
            {[
              "No data is sent to any server. All processing happens locally in your browser.",
              "Uploaded files are parsed in memory and never stored on disk or transmitted.",
              "API keys entered above are stored in component state only — not in localStorage or cookies.",
              "Google Sheets API calls are made client-side, directly to Google's servers.",
            ].map((text, i) => (
              <div key={i} className="flex items-start gap-3">
                <Check
                  className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                  style={{ filter: "drop-shadow(0 0 4px rgba(16,185,129,0.6))" }}
                />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </SettingsSection>

      </motion.div>
    </div>
  );
}