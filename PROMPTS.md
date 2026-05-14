# Prompt History

## Prompt 1 — Project Setup + UI Foundation + Google Sheets Integration

**Goal**: Build production-quality analytics dashboard foundation.

**Key deliverables**:
- Next.js 15 App Router project structure
- Dark-default theme with Tailwind + CSS variables
- Collapsible sidebar with Framer Motion animations
- Top navbar with theme toggle and user avatar
- Zustand store for all data, filter, and UI state
- Google Sheets API integration (public sheets, retry logic)
- Data normalization pipeline (`normalizeSheetRow`, `normalizeUploadRow`, `mergeDataSources`)
- Animated KPI cards with CountUp and trend indicators
- 4 Recharts charts: area trend, pie by category, bar by region, user growth
- Sortable + searchable + paginated DataTable
- Filter panel: date range, category/region/status multi-selects, search
- CSV/Excel drag-and-drop upload with PapaParse + SheetJS
- Mock data generator for 300 realistic records
- Skeleton loaders for all data-dependent UI

## Prompt 2 — Charts + Table + Filters + Data Visualization

**Goal**: Full analytics visualization, data interaction, and AI insights.

**Key deliverables**:
- **ChartsSection**: 3 polished Recharts (Area trend, Pie category, Bar region) with:
  - Interactive legends (click to toggle series)
  - Gradient fills, smooth animations, custom tooltips
  - Empty state handling per chart
  - Chart card wrapper with hover effects
  - Category breakdown mini-table below pie chart
- **Filters**: Enhanced filter bar with:
  - Date range with auto-swap validation
  - Category, Region, Status multi-selects with select-all/clear-all
  - Search with clear button
  - Active filter count badge
  - Empty results warning banner
  - Export CSV button integrated
- **DataTable**: Rebuilt with TanStack React Table:
  - Typed column definitions
  - Global search with table-level filtering
  - Sortable columns, sticky headers, zebra striping
  - Pagination with range calculation
  - Export CSV from filtered model
  - Polished empty states and skeleton loaders
- **AI Insights**: Dynamic insight engine generating 5 data-driven cards:
  - Top category analysis
  - Regional performance gap
  - Avg order value assessment
  - Fulfillment health / cancellation rate
  - Growth momentum
  - Revenue forecast chart with 3-month projection
- **Upload Zone**: Enhanced with toast notifications (react-hot-toast):
  - Schema validation on upload
  - File size validation (10MB max)
  - Expandable data preview (first 5 rows)
  - Success/error/loading toasts
- **KPI Grid**: Total Revenue featured card + Orders, Users, Growth compact cards
- **Responsive**: Sidebar hidden on mobile, padding adjustments
- **Zero TypeScript errors** confirmed via `tsc --noEmit`

## Prompt 3 — File Uploads + Polishing + Deployment + README

**Goal**: Production-quality completion with upload pipeline, error handling, and deployment readiness.

**Key deliverables**:
- **react-dropzone**: Proper drag-and-drop with accept/reject visual states and file type validation
- **parseUploadedFile()**: Unified utility that normalizes → validates → deduplicates in one call
- **deduplicateRows()**: Returns unique records + duplicate count for user feedback
- **Upload UX**: File type icons, retry button for errors, expandable data preview, toast reporting
- **Error Handling**: File size (10MB max), empty files, malformed CSVs, schema validation, API failures
- **CSS Polish**: Focus-visible rings, selection colors, smooth scroll, date picker styling, responsive table
- **DashboardProvider**: Memoized Sheets loading with proper React deps
- **Production Build**: `next build` passes with zero errors, all 9 pages compiled
- **Professional README**: Architecture diagram, tech stack table, folder structure, setup guide, upload schema mapping, AI insights docs, demo walkthrough, future improvements
- **Zero TypeScript errors** confirmed via `tsc --noEmit`
