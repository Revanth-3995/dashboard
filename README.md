# Pulse Analytics — Multi-Source SaaS Dashboard

A production-grade analytics dashboard built with **Next.js 15**, **TypeScript**, and **Recharts**. Pulse connects Google Sheets, CSV/Excel uploads, and mock data into a unified analytics experience with real-time filtering, AI-powered insights, and revenue forecasting.

---

## ✨ Features

### Core Analytics
- **Hero Analytics Panel** — Cinematic revenue display with animated counters and inline AI insight
- **KPI Grid** — Weighted layout with featured metric (Total Revenue) and compact cards (Orders, Users, Growth Rate)
- **4 Interactive Charts** — Revenue & Orders trend (Area), Category distribution (Pie), Regional comparison (Bar), User growth (Area)
- **AI Forecast & Insights** — 3-month revenue projection + 5 dynamic data-driven insight cards generated from filtered data

### Data Management
- **Google Sheets Integration** — Connects to public Sheets via API with retry logic and error handling
- **CSV / Excel Upload** — Drag-and-drop (react-dropzone) with PapaParse + SheetJS parsing
- **Schema Normalization** — Intelligent column alias mapping (e.g., `order_date` → `date`, `ltv` → `revenue`)
- **Deduplication** — Automatic duplicate detection with reporting
- **Schema Validation** — Missing fields, negative values, and malformed data flagged with warnings

### Interaction
- **Filters** — Date range, Category, Region, Status multi-selects with select-all/clear-all and active filter count
- **Global Search** — Table-level and filter-level search with instant results
- **TanStack React Table** — Sortable columns, sticky headers, zebra rows, pagination with range calculation
- **CSV Export** — Export filtered data from both the filter bar and table header

### Polish
- **Dark/Light Theme** — CSS custom properties with smooth transitions via `next-themes`
- **Framer Motion Animations** — Staggered entry, hover lifts, interactive legends, collapse transitions
- **Premium UI** — Glassmorphism cards, gradient fills, ambient lighting blurs, custom fonts (Syne, DM Sans, JetBrains Mono)
- **Toast Notifications** — Upload success/error/loading feedback via `react-hot-toast`
- **Responsive** — Sidebar hidden on mobile, charts stack vertically, adaptive padding
- **Accessibility** — Focus-visible rings, semantic HTML, keyboard-navigable filters

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                       Next.js 15 (App Router)                  │
├───────────────┬─────────────────┬───────────────────────────────┤
│  Google       │  CSV / Excel    │  Mock Data                    │
│  Sheets API   │  Uploads        │  Generator                    │
├───────────────┴─────────────────┴───────────────────────────────┤
│              lib/transform.ts                                   │
│   normalizeSheetRow · normalizeUploadRow · parseUploadedFile    │
│   mergeDataSources · deduplicateRows · validateSchema          │
├─────────────────────────────────────────────────────────────────┤
│              store/dashboard.ts (Zustand)                       │
│   allRecords · filteredRecords · kpis · filters · UI state     │
├───────────────┬─────────────────┬───────────────────────────────┤
│  HeroAnalytics│  ChartsSection  │  AIInsights                   │
│  KPIGrid      │  Filters        │  DataTable                    │
│  UploadZone   │  Sidebar/Navbar │  ThemeProvider                │
└───────────────┴─────────────────┴───────────────────────────────┘
```

**Data Flow:**
1. `DashboardProvider` initializes mock data + attempts Google Sheets fetch
2. All sources merge via `mergeDataSources()` with deduplication
3. Zustand store's `recompute()` applies filters → computes KPIs → updates all consumers
4. Components read from `useDashboardStore()` with `useMemo` for expensive transformations

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict mode) |
| State | Zustand 5 |
| Charts | Recharts 2 |
| Table | TanStack React Table |
| Animation | Framer Motion 11 |
| Styling | Tailwind CSS 3 + CSS custom properties |
| File Parsing | PapaParse (CSV) + SheetJS (Excel) |
| Upload UX | react-dropzone |
| Icons | Lucide React |
| Fonts | Google Fonts (Syne, DM Sans, JetBrains Mono) |
| Theme | next-themes |
| Toasts | react-hot-toast |

---

## 📁 Project Structure

```
dashboard/
├── app/
│   ├── globals.css              # Design tokens, scrollbar, shimmer, focus-visible
│   ├── layout.tsx               # Root layout with ThemeProvider + Toaster
│   ├── page.tsx                 # Landing redirect
│   └── dashboard/
│       ├── layout.tsx           # Dashboard shell (Sidebar + Navbar + ambient lighting)
│       ├── page.tsx             # Main dashboard page (all sections)
│       ├── analytics/page.tsx
│       ├── uploads/page.tsx
│       ├── reports/page.tsx
│       └── settings/page.tsx
├── components/
│   ├── charts/ChartsSection.tsx   # Area, Pie, Bar charts with interactive legends
│   ├── filters/Filters.tsx        # Date range, multi-selects, search, export
│   ├── hero/HeroAnalytics.tsx     # Revenue hero panel with sparkline
│   ├── insights/AIInsights.tsx    # Forecast chart + 5 dynamic insight cards
│   ├── kpi/KPIGrid.tsx            # Featured + compact KPI cards
│   ├── layout/
│   │   ├── DashboardProvider.tsx  # Data initialization + Sheets loading
│   │   ├── Navbar.tsx             # Top bar with breadcrumbs, theme toggle
│   │   ├── Sidebar.tsx            # Collapsible nav with active state animation
│   │   └── ThemeProvider.tsx      # next-themes wrapper
│   ├── table/DataTable.tsx        # TanStack table with search, sort, pagination
│   └── upload/UploadZone.tsx      # react-dropzone with preview and toasts
├── lib/
│   ├── googleSheets.ts            # Sheets API fetch, normalize, retry logic
│   ├── transform.ts               # All data utilities (normalize, merge, validate, KPI)
│   └── utils.ts                   # cn(), formatCurrency, formatNumber, formatPercent
├── store/
│   └── dashboard.ts               # Zustand store (single source of truth)
├── types/
│   └── index.ts                   # TypeScript interfaces (DataRecord, FilterState, etc.)
├── test-data/
│   ├── generate-datasets.js       # Node script to generate all test CSVs
│   ├── 01_clean_sales.csv         # 200 rows, realistic sales data
│   ├── 02_missing_values.csv      # 80 rows, deliberate nulls and edge cases
│   ├── 03_invalid_schema_*.csv    # Aliased, bad, and malformed schemas
│   ├── 04_duplicates.csv          # ~95 rows, 40 unique (duplicate stress test)
│   ├── 05_large_performance.csv   # 3500 rows (performance stress test)
│   ├── 06_sheets_sales.csv        # Google Sheets sales schema simulation
│   ├── 07_sheets_users.csv        # Google Sheets users schema (different columns)
│   ├── 08_edge_cases.csv          # Boundary values, currency symbols, date formats
│   └── 09_filter_tests.csv        # Predetermined blocks for filter combo testing
└── public/
    └── favicon.svg
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ and npm

### Installation

```bash
git clone <repo-url>
cd dashboard
npm install
```

### Environment Variables

Copy `.env.local.example` to `.env.local`:

```bash
cp .env.local.example .env.local
```

Configure Google Sheets (optional — mock data is always available):

```env
NEXT_PUBLIC_SHEETS_API_KEY=your_google_api_key
NEXT_PUBLIC_SHEET_ID_SALES=your_sales_sheet_id
NEXT_PUBLIC_SHEET_ID_USERS=your_users_sheet_id
```

### Development

```bash
npm run dev
# → http://localhost:3000/dashboard
```

### Production Build

```bash
npm run build
npm start
```

### Generate Test Datasets

```bash
node test-data/generate-datasets.js
```

---

## 🔗 Google Sheets API Setup

1. Create a Google Cloud project and enable the Google Sheets API
2. Create an API key (restrict to Sheets API)
3. Make your Google Sheet public ("Anyone with the link can view")
4. Copy the Sheet ID from the URL: `docs.google.com/spreadsheets/d/{SHEET_ID}/edit`
5. Add to `.env.local`:
   - `NEXT_PUBLIC_SHEET_ID_SALES` — Sheet with sales data columns
   - `NEXT_PUBLIC_SHEET_ID_USERS` — Sheet with user data columns

**Expected Sales schema:** `date, revenue, orders, category, region, users, status`  
**Expected Users schema:** `signup_date, ltv, purchases, segment, country, active_users, account_status`

The normalization pipeline handles column aliases automatically — see `lib/transform.ts`.

---

## 📊 Upload Schemas

The upload system intelligently maps columns via aliases:

| Target Field | Accepted Column Names |
|-------------|----------------------|
| `date` | date, order_date, created_at, timestamp, day |
| `revenue` | revenue, amount, total, sales, price, ltv |
| `orders` | orders, order_count, count, purchases, quantity |
| `category` | category, product_category, segment, type |
| `region` | region, area, location, country, zone |
| `users` | users, customers, active_users, user_count |
| `status` | status, order_status, account_status, state |

Unrecognized categories default to "Other", regions to "North", statuses to "completed".

---

## 🧠 AI Insights Engine

The dashboard generates 5 dynamic business insights from your filtered data:

1. **Top Category** — Identifies the highest-revenue category with total revenue and order count
2. **Regional Gap** — Compares best vs worst performing regions with percentage difference
3. **Avg Order Value** — Calculates AOV and recommends upselling or confirms premium performance
4. **Fulfillment Health** — Monitors completion rate vs cancellation rate (flags if >15%)
5. **Growth Momentum** — Assesses period-over-period revenue growth trend

All insights update in real-time as filters change.

---

## 🎯 Assumptions

- Google Sheets data is public (no OAuth required)
- Mock data provides a realistic demo without any external dependencies
- Revenue is in USD
- Date range spans approximately 1 year of historical data
- Categories and regions follow a fixed taxonomy (Electronics, Grocery, Fashion, Furniture, Other / North, South, East, West)

---

## 🔮 Future Improvements

- [ ] WebSocket / real-time polling for live data updates
- [ ] Multi-currency support with locale detection
- [ ] OAuth-based Sheets access for private spreadsheets
- [ ] Custom date range presets (Last 7 days, Last 30 days, This quarter)
- [ ] Drill-down charts (click a category → see regional breakdown)
- [ ] User authentication and role-based access
- [ ] Export to PDF with chart snapshots
- [ ] Dashboard customization (drag-and-drop widget layout)
- [ ] Mobile-native sidebar with hamburger menu

---

## 🖼 Screenshots

> Screenshots can be added after deployment. The dashboard features a dark-mode-first design with:
> - Cinematic hero analytics with revenue counter and sparkline
> - Glassmorphism card surfaces with ambient lighting
> - Interactive charts with toggleable legends
> - AI-powered forecast with 3-month projection
> - Premium data table with sticky headers and pagination

---

## 📝 Demo Walkthrough

### 1. Introduction
Open `http://localhost:3000/dashboard` — the dashboard initializes with 300 mock records.

### 2. Dashboard Overview
The hero panel shows total revenue with a trend sparkline. Below, KPI cards display orders, active users, and growth rate with animated counters.

### 3. Google Sheets Integration
If Sheets API keys are configured, real data loads alongside mock data. Status indicators in the Navbar show loading/success/error states.

### 4. Upload Functionality
Expand the "Data Upload" panel → drag-and-drop a CSV from `test-data/`. Watch the toast notification confirm import with record count and any duplicate/warning reports. Click the eye icon to preview imported data.

### 5. Charts & Filters
Apply filters to see charts update in real-time. Click legend items to toggle chart series. Use date range pickers with auto-swap validation.

### 6. Table Features
Search within the table using the search bar. Sort by clicking column headers. Navigate pages with the pagination controls. Export filtered data as CSV.

### 7. Code Structure
- `lib/transform.ts` — All data normalization, validation, and computation
- `store/dashboard.ts` — Zustand store as single source of truth
- `components/` — Modular, focused components with TypeScript types

---

## 📄 License

MIT
