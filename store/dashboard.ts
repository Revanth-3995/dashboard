import { create } from "zustand";
import { devtools } from "zustand/middleware";
import type {
  DataRecord,
  FilterState,
  KPIData,
  UploadedFile,
  DataSource,
  Category,
  Region,
  Status,
} from "@/types";
import {
  computeKPIs,
  buildTrendData,
  buildCategoryData,
  buildRegionData,
  mergeDataSources,
  generateMockData,
} from "@/lib/transform";

interface SheetsStatus {
  sales: "idle" | "loading" | "success" | "error";
  users: "idle" | "loading" | "success" | "error";
  salesError?: string;
  usersError?: string;
}

interface DashboardState {
  // Raw data per source
  sheetsData: { sales: DataRecord[]; users: DataRecord[] };
  /** Map of fileId → DataRecord[] for each uploaded file */
  uploadedDataMap: Map<string, DataRecord[]>;
  mockData: DataRecord[];

  // Derived / merged
  allRecords: DataRecord[];
  filteredRecords: DataRecord[];
  kpis: KPIData | null;

  // Loading states
  sheetsStatus: SheetsStatus;
  isInitialized: boolean;

  // Uploads
  uploadedFiles: UploadedFile[];

  // Filters
  filters: FilterState;

  // UI state
  sidebarCollapsed: boolean;
  activeSection: string;

  // Actions
  initializeMockData: () => void;
  setSheetsData: (schema: "sales" | "users", data: DataRecord[]) => void;
  setSheetsStatus: (schema: "sales" | "users", status: SheetsStatus["sales"], error?: string) => void;
  /** Upsert a file entry and its associated records */
  upsertUploadedFile: (file: UploadedFile, data: DataRecord[]) => void;
  removeUploadedFile: (fileId: string) => void;
  setFilter: (key: keyof FilterState, value: unknown) => void;
  resetFilters: () => void;
  toggleSidebar: () => void;
  setActiveSection: (section: string) => void;
  recompute: () => void;

  // Legacy compat (so existing code doesn't break)
  addUploadedData: (data: DataRecord[], file: UploadedFile) => void;
}

const defaultFilters: FilterState = {
  dateFrom: null,
  dateTo: null,
  categories: [],
  regions: [],
  statuses: [],
  sources: [],
  searchQuery: "",
};

function applyFilters(records: DataRecord[], filters: FilterState): DataRecord[] {
  return records.filter((r) => {
    if (filters.dateFrom && r.date < filters.dateFrom) return false;
    if (filters.dateTo && r.date > filters.dateTo) return false;
    if (filters.categories.length > 0 && !filters.categories.includes(r.category)) return false;
    if (filters.regions.length > 0 && !filters.regions.includes(r.region)) return false;
    if (filters.statuses.length > 0 && !filters.statuses.includes(r.status)) return false;
    if (filters.sources.length > 0 && !filters.sources.includes(r.source as DataSource)) return false;
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      const haystack = [r.category, r.region, r.status, r.date].join(" ").toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function getPreviousPeriodData(records: DataRecord[]): DataRecord[] {
  if (records.length === 0) return [];
  const dates = records.map((r) => r.date).sort();
  const newest = dates[dates.length - 1];
  const newestDate = new Date(newest);
  
  // Compare most recent 30 days to previous 30 days
  const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
  const currentPeriodEnd = newestDate.getTime();
  const currentPeriodStart = currentPeriodEnd - thirtyDaysInMs;
  const previousPeriodEnd = currentPeriodStart;
  const previousPeriodStart = previousPeriodEnd - thirtyDaysInMs;
  
  return records.filter((r) => {
    const t = new Date(r.date).getTime();
    return t >= previousPeriodStart && t < previousPeriodEnd;
  });
}

export const useDashboardStore = create<DashboardState>()(
  devtools(
    (set, get) => ({
      sheetsData: { sales: [], users: [] },
      uploadedDataMap: new Map(),
      mockData: [],
      allRecords: [],
      filteredRecords: [],
      kpis: null,
      sheetsStatus: {
        sales: "idle",
        users: "idle",
      },
      isInitialized: false,
      uploadedFiles: [],
      filters: defaultFilters,
      sidebarCollapsed: false,
      activeSection: "dashboard",

      initializeMockData: () => {
        const mockData = generateMockData(300);
        set({ mockData, isInitialized: true });
        get().recompute();
      },

      setSheetsData: (schema, data) => {
        set((state) => ({
          sheetsData: { ...state.sheetsData, [schema]: data },
        }));
        get().recompute();
      },

      setSheetsStatus: (schema, status, error) => {
        set((state) => ({
          sheetsStatus: {
            ...state.sheetsStatus,
            [schema]: status,
            [`${schema}Error`]: error,
          },
        }));
      },

      upsertUploadedFile: (file, data) => {
        set((state) => {
          // Upsert file entry (replace if same id exists, otherwise add)
          const existingIndex = state.uploadedFiles.findIndex((f) => f.id === file.id);
          const newFiles =
            existingIndex >= 0
              ? state.uploadedFiles.map((f) => (f.id === file.id ? file : f))
              : [...state.uploadedFiles, file];

          // Upsert data map
          const newMap = new Map(state.uploadedDataMap);
          if (data.length > 0) {
            newMap.set(file.id, data);
          }

          return { uploadedFiles: newFiles, uploadedDataMap: newMap };
        });
        get().recompute();
      },

      // Legacy alias → delegates to upsertUploadedFile
      addUploadedData: (data, file) => {
        get().upsertUploadedFile(file, data);
      },

      removeUploadedFile: (fileId) => {
        set((state) => {
          const newMap = new Map(state.uploadedDataMap);
          newMap.delete(fileId);
          return {
            uploadedFiles: state.uploadedFiles.filter((f) => f.id !== fileId),
            uploadedDataMap: newMap,
          };
        });
        get().recompute();
      },

      setFilter: (key, value) => {
        set((state) => ({
          filters: { ...state.filters, [key]: value },
        }));
        get().recompute();
      },

      resetFilters: () => {
        set({ filters: defaultFilters });
        get().recompute();
      },

      toggleSidebar: () => {
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
      },

      setActiveSection: (section) => {
        set({ activeSection: section });
      },

      recompute: () => {
        const { sheetsData, uploadedDataMap, mockData, filters } = get();

        // Flatten all uploaded data from the map
        const uploadedData = Array.from(uploadedDataMap.values()).flat();

        const allRecords = mergeDataSources([
          sheetsData.sales,
          sheetsData.users,
          uploadedData,
          mockData,
        ]);

        const filteredRecords = applyFilters(allRecords, filters);
        const previousPeriod = getPreviousPeriodData(allRecords);
        const kpis = computeKPIs(filteredRecords, previousPeriod);

        set({ allRecords, filteredRecords, kpis });
      },
    }),
    { name: "dashboard-store" }
  )
);
