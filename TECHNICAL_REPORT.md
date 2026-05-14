# Dashboard Technical Architecture Report

## Overview

This dashboard is a Next.js application that provides real-time analytics visualization with support for multiple data sources including Google Sheets, CSV/Excel file uploads, and mock data generation. The system uses a unified data schema, Zustand for state management, and Recharts for data visualization.

---

## 1. Data Sources and Fetching Mechanisms

### 1.1 Data Sources

The dashboard supports three primary data sources:

1. **Google Sheets Integration** (`lib/googleSheets.ts`)
   - Public sheet access via Google Sheets API v4
   - No OAuth required (uses API key)
   - Configured for two schemas: `sales` and `users`
   - Implements retry logic with exponential backoff
   - Uses Next.js ISR (Incremental Static Regeneration) with 5-minute cache

2. **File Uploads** (`components/upload/UploadZone.tsx`)
   - CSV files parsed using PapaParse library
   - Excel files (.xlsx, .xls) parsed using XLSX library
   - Maximum file size: 10MB
   - Drag-and-drop interface with react-dropzone
   - Real-time validation and error reporting

3. **Mock Data Generation** (`lib/transform.ts`)
   - Generates realistic test data (default: 300 records)
   - Spans 365 days with seasonal variations
   - Includes growth factors and category-based revenue distributions
   - Used for initial dashboard state and testing

### 1.2 Google Sheets Fetching Process

**Location:** `lib/googleSheets.ts`

**Flow:**
```
fetchSheetData() → fetchSheetData() with retry → normalizeSheetRow() → DataRecord[]
```

**Key Features:**
- Retry mechanism: Up to 3 attempts with exponential backoff (1s, 2s, 4s)
- Error handling: Distinguishes between 4xx client errors (no retry) and 5xx server errors (retry)
- Caching: Next.js `revalidate: 300` for 5-minute ISR cache
- Header normalization: Converts headers to lowercase for consistent mapping

**Configuration:**
```typescript
SHEET_CONFIGS = [
  { id: "SALES_SHEET_ID", name: "Sales Data", range: "Sales!A1:H500", schema: "sales" },
  { id: "USERS_SHEET_ID", name: "User Metrics", range: "Users!A1:F500", schema: "users" }
]
```

---

## 2. Data Transformation and Parsing Logic

### 2.1 Unified Data Schema

**Location:** `types/index.ts`

All data sources normalize to a single `DataRecord` interface:

```typescript
interface DataRecord {
  id: string;                    // Unique identifier
  date: string;                  // ISO format (YYYY-MM-DD)
  revenue: number;               // Revenue value
  orders: number;                // Order count
  category: Category;            // Electronics, Grocery, Fashion, Furniture, Other
  region: Region;                // North, South, East, West
  users: number;                 // User count
  status: Status;                // completed, pending, cancelled, refunded
  source: DataSource;            // Source identifier
  [key: string]: unknown;         // Extra fields preserved
}
```

### 2.2 Data Normalization Pipeline

**Location:** `lib/transform.ts`

#### 2.2.1 Date Parsing
- Supports multiple formats: ISO, MM/dd/yyyy, dd/MM/yyyy, MMM d, yyyy, etc.
- Fallback to current date if parsing fails
- Normalizes all dates to ISO format (YYYY-MM-DD)

#### 2.2.2 Number Parsing
- Handles currency symbols ($, £, €, ₹)
- Removes commas and whitespace
- Returns 0 for invalid values

#### 2.2.3 Category Normalization
- Case-insensitive matching
- Defaults to "Other" for unrecognized categories
- Valid categories: Electronics, Grocery, Fashion, Furniture, Other

#### 2.2.4 Region Normalization
- Case-insensitive matching
- Defaults to "North" for unrecognized regions
- Valid regions: North, South, East, West

#### 2.2.5 Status Normalization
- Case-insensitive matching
- Defaults to "completed" for unrecognized statuses
- Valid statuses: completed, pending, cancelled, refunded

### 2.3 Row Normalization Functions

#### Google Sheets Normalization (`normalizeSheetRow`)
```typescript
// Maps sheet columns to DataRecord fields using aliases
sales: date/order_date/created_at → date
       revenue/amount/total → revenue
       orders/order_count/count → orders
       category/product_category → category
       region/area/location → region
       users/customers → users
       status/order_status → status
```

#### Upload Normalization (`normalizeUploadRow`)
- Uses flexible column name matching
- Supports common aliases for each field
- Preserves all original columns as extra fields
- Applies same parsing logic as Google Sheets

### 2.4 Data Deduplication

**Location:** `lib/transform.ts` (lines 180-203)

**Deduplication Key:** `${date}|${revenue}|${orders}|${category}`

**Process:**
1. Creates Map with dedup keys
2. Tracks duplicate count
3. Returns unique records sorted by date (descending)

### 2.5 Data Merging

**Location:** `lib/transform.ts` (lines 205-213)

**Process:**
1. Flattens all data source arrays
2. Applies deduplication
3. Sorts by date descending (newest first)
4. Returns unified dataset

---

## 3. State Management and KPI Computation

### 3.1 Zustand Store Architecture

**Location:** `store/dashboard.ts`

**State Structure:**
```typescript
interface DashboardState {
  // Raw data sources
  sheetsData: { sales: DataRecord[]; users: DataRecord[] }
  uploadedDataMap: Map<string, DataRecord[]>
  mockData: DataRecord[]
  
  // Derived data
  allRecords: DataRecord[]
  filteredRecords: DataRecord[]
  kpis: KPIData | null
  
  // Loading states
  sheetsStatus: { sales: string; users: string }
  isInitialized: boolean
  
  // Uploads
  uploadedFiles: UploadedFile[]
  
  // Filters
  filters: FilterState
  
  // UI state
  sidebarCollapsed: boolean
  activeSection: string
}
```

### 3.2 Filter System

**Location:** `store/dashboard.ts` (lines 82-97)

**Filter Fields:**
- `dateFrom` / `dateTo`: Date range filtering
- `categories`: Category multi-select
- `regions`: Region multi-select
- `statuses`: Status multi-select
- `sources`: Data source filtering
- `searchQuery`: Text search across fields

**Filter Logic:**
```typescript
applyFilters(records, filters) → filtered records
- Date range: Inclusive filtering
- Multi-select: OR logic within each filter type
- Search: Case-insensitive search across category, region, status, date
```

### 3.3 KPI Computation

**Location:** `lib/transform.ts` (lines 282-305)

**Computation Process:**
```typescript
computeKPIs(currentRecords, previousRecords) → KPIData
```

**Metrics Calculated:**
1. **Total Revenue**: Sum of all revenue values
2. **Orders Count**: Sum of all order values
3. **Active Users**: Sum of all user values
4. **Growth Percentages**: 
   - Formula: `((current - previous) / previous) * 100`
   - Returns 0% when previous period is empty
   - Applied to revenue, orders, and users

**Previous Period Calculation:**
**Location:** `store/dashboard.ts` (lines 99-116)

**Logic:**
- Compares most recent 30 days to previous 30 days
- Ensures mock data has comparable periods
- Prevents division by zero in growth calculations

**Implementation:**
```typescript
// Fixed to use 30-day windows instead of full date range
const thirtyDaysInMs = 30 * 24 * 60 * 60 * 1000;
const currentPeriodEnd = newestDate.getTime();
const currentPeriodStart = currentPeriodEnd - thirtyDaysInMs;
const previousPeriodEnd = currentPeriodStart;
const previousPeriodStart = previousPeriodEnd - thirtyDaysInMs;
```

### 3.4 Reactive Recomputation

**Trigger Points:**
- Data source updates (Google Sheets, uploads, mock data)
- Filter changes
- File additions/removals

**Recompute Function:**
```typescript
recompute() {
  1. Flatten uploaded data from map
  2. Merge all data sources
  3. Apply filters
  4. Calculate previous period
  5. Compute KPIs
  6. Update state
}
```

---

## 4. Chart/Plotting Implementation

### 4.1 Chart Library

**Library:** Recharts (React charting library)

**Chart Types Used:**
- AreaChart (trend lines with gradient fills)
- PieChart (category distribution)
- BarChart (regional comparison)

### 4.2 Data Transformation for Charts

**Location:** `lib/transform.ts`

#### 4.2.1 Trend Data (`buildTrendData`)
```typescript
buildTrendData(records) → TrendDataPoint[]
```
- Groups data by month (YYYY-MM)
- Aggregates revenue, orders, users per month
- Returns sorted array with formatted month labels
- Used for: Revenue & Orders Trend, User Growth charts

#### 4.2.2 Category Data (`buildCategoryData`)
```typescript
buildCategoryData(records) → CategoryDataPoint[]
```
- Groups by category
- Calculates total revenue per category
- Computes percentage share of total
- Sorted by revenue descending
- Used for: By Category pie chart

#### 4.2.3 Region Data (`buildRegionData`)
```typescript
buildRegionData(records) → RegionDataPoint[]
```
- Groups by region
- Aggregates revenue and orders per region
- Sorted by revenue descending
- Used for: By Region bar chart

### 4.3 Chart Component Architecture

**Location:** `components/charts/ChartsSection.tsx`

#### 4.3.1 Chart Card Wrapper
- Glassmorphism design with backdrop blur
- Hover effects with ambient glow
- Consistent spacing and typography
- Loading skeleton states
- Empty state handling

#### 4.3.2 Revenue & Orders Trend Chart
**Type:** Dual AreaChart
**Features:**
- Two overlapping area charts (revenue + orders)
- Gradient fills with opacity transitions
- Bright stroke lines on top
- Interactive legend for toggling series
- Custom tooltip with formatted values
- 360px height
- Animation duration: 1200ms

**Color Scheme:**
- Revenue: Blue (hsl(212, 100%, 65%))
- Orders: Purple (hsl(265, 80%, 70%))

#### 4.3.3 Category Distribution Chart
**Type:** Donut PieChart
**Features:**
- Inner radius: 58px, outer radius: 86px
- 5-color palette rotation
- Legend with category names
- Top 3 categories displayed below chart
- 240px height
- Animation duration: 800ms

#### 4.3.4 Regional Comparison Chart
**Type:** Stacked BarChart
**Features:**
- Revenue and orders side-by-side bars
- Gradient fills
- Interactive legend
- Rounded bar corners (6px radius)
- Max bar size: 36px
- 240px height
- Animation duration: 800ms

#### 4.3.5 User Growth Chart
**Type:** Single AreaChart
**Features:**
- Similar design to trend chart
- Green color scheme (hsl(160, 60%, 52%))
- Shows user growth over time
- 240px height
- Animation duration: 1200ms

### 4.4 Chart Styling

**Glassmorphism Effects:**
- Background: `rgba(255,255,255,0.03)` with backdrop blur
- Border: `1px solid rgba(255,255,255,0.06)`
- Box shadow: `inset 0 1px 0 rgba(255,255,255,0.08), 0 24px 48px -12px rgba(0,0,0,0.4)`
- Hover glow: Radial gradient overlay

**Tooltip Styling:**
- Dark background with blur
- Rounded corners (14px)
- Custom border and shadow
- Formatted values (currency, number)

**Color Palette:**
```typescript
CHART_COLORS = [
  "hsl(212, 100%, 65%)",   // Blue
  "hsl(265, 80%, 70%)",    // Purple
  "hsl(160, 60%, 52%)",    // Green
  "hsl(38, 92%, 60%)",     // Orange
  "hsl(340, 80%, 62%)"     // Pink
]
```

### 4.5 Performance Optimizations

**Memoization:**
```typescript
const trendData = useMemo(() => buildTrendData(filteredRecords), [filteredRecords]);
const categoryData = useMemo(() => buildCategoryData(filteredRecords), [filteredRecords]);
const regionData = useMemo(() => buildRegionData(filteredRecords), [filteredRecords]);
```

**Conditional Rendering:**
- Charts only render when data is available
- Skeleton states during loading
- Empty states when no data matches filters

**Animation Control:**
- `isAnimationActive` flag for performance
- Staggered animations for chart entry
- Hover effects disabled on touch devices

---

## 5. File Upload and Extraction

### 5.1 Upload Component

**Location:** `components/upload/UploadZone.tsx`

**Libraries Used:**
- `react-dropzone`: Drag-and-drop functionality
- `papaparse`: CSV parsing
- `xlsx`: Excel file parsing

### 5.2 File Processing Pipeline

```
File Drop → Validation → Parsing → Normalization → Validation → Store Update
```

#### 5.2.1 File Validation
- File type check (CSV, XLSX, XLS only)
- Size limit (10MB max)
- Empty file check
- Extension validation

#### 5.2.2 CSV Parsing (PapaParse)
```typescript
Papa.parse(file, {
  header: true,
  skipEmptyLines: true,
  dynamicTyping: true,
  transformHeader: (h) => h.trim().toLowerCase()
})
```

#### 5.2.3 Excel Parsing (XLSX)
```typescript
const buffer = await file.arrayBuffer();
const wb = XLSX.read(buffer, { type: "array" });
const ws = wb.Sheets[wb.SheetNames[0]];
const rawRows = XLSX.utils.sheet_to_json(ws);
```

#### 5.2.4 Data Normalization
- Uses `parseUploadedFile()` from transform.ts
- Applies same normalization as Google Sheets
- Validates schema and data types
- Removes duplicates

#### 5.2.5 Validation Results
- **Valid**: No errors
- **Warnings**: Non-critical issues (negative values, unrecognized categories)
- **Errors**: Critical issues (missing dates, too many errors)
- **Skipped**: Rows that failed validation

### 5.3 Upload State Management

**File Status States:**
1. `parsing`: File is being processed
2. `ready`: File successfully parsed and imported
3. `error`: File failed to parse

**Stored Information:**
```typescript
interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: "csv" | "xlsx";
  status: "parsing" | "ready" | "error";
  recordCount: number;
  errorMessage?: string;
}
```

### 5.4 Data Preview

**Features:**
- Shows first 5 records of uploaded file
- Table format with all key fields
- Color-coded status indicators
- Expandable/collapsible preview
- Real-time record count display

### 5.5 Error Handling

**Common Errors:**
- Unsupported file type
- File too large
- Empty file
- Parse errors (CSV delimiter issues)
- No valid records found
- Too many validation errors

**User Feedback:**
- Toast notifications for all states
- Loading indicators during parsing
- Success animations on completion
- Retry functionality for failed uploads
- Detailed error messages

---

## 6. KPI Card Implementation

### 6.1 KPI Grid Component

**Location:** `components/kpi/KPIGrid.tsx`

**Card Types:**
1. **FeaturedKPI** (Total Revenue)
   - Larger layout (5-column span)
   - Includes sparkline chart
   - More prominent value display
   - Gradient background wash

2. **CompactKPI** (Orders, Active Users, Growth Rate)
   - Smaller layout (3-column grid)
   - Vertical layout with icon at top
   - Includes sparkline chart
   - Consistent styling with FeaturedKPI

### 6.2 Sparkline Generation

**Location:** `components/kpi/KPIGrid.tsx` (lines 12-17)

```typescript
function generateSparklineData(change: number) {
  const isPositive = change >= 0;
  return Array.from({ length: 12 }).map((_, i) => ({
    value: 100 + (isPositive ? i * (Math.random() * 5) : -i * (Math.random() * 5)) + Math.random() * 10,
  }));
}
```

**Features:**
- 12 data points representing trend
- Direction based on growth percentage
- Random variation for realistic appearance
- Color-coded (green for positive, red for negative)

### 6.3 Value Formatting

**Currency Formatting:**
- Values ≥ 1,000,000: Divide by 1M, show "M" suffix
- Values ≥ 1,000: Divide by 1K, show "K" suffix
- Decimal precision: 2 for millions, 1 for thousands

**Number Formatting:**
- Comma separators
- No decimal places by default
- Custom decimal precision for percentages

### 6.4 Animation Effects

**Entrance Animation:**
- Staggered delay for each card
- Opacity, scale, and blur transitions
- Duration: 500ms per card
- Easing: Custom cubic-bezier

**Hover Effects:**
- Subtle lift (-3px Y translation)
- Cursor glow effect (radial gradient)
- Increased sparkline opacity
- Smooth transitions (200ms)

**CountUp Animation:**
- Numbers animate from 0 to final value
- Duration: 2.5 seconds
- Delayed start based on card position
- Comma separators during animation

---

## 7. Data Flow Summary

### 7.1 Initialization Flow

```
App Load → initializeMockData() → generateMockData(300) → recompute() → KPIs computed → Dashboard renders
```

### 7.2 Google Sheets Integration Flow

```
User configures sheets → fetchSheetData() → normalizeSheetRow() → setSheetsData() → recompute() → Dashboard updates
```

### 7.3 File Upload Flow

```
User drops file → processFile() → Parse (CSV/Excel) → parseUploadedFile() → upsertUploadedFile() → recompute() → Dashboard updates
```

### 7.4 Filter Change Flow

```
User changes filter → setFilter() → recompute() → applyFilters() → computeKPIs() → Dashboard updates
```

### 7.5 Chart Rendering Flow

```
filteredRecords change → useMemo() → buildTrendData/CategoryData/RegionData() → Charts render with animations
```

---

## 8. Performance Considerations

### 8.1 Optimizations Implemented

1. **Memoization**: Chart data computed only when filteredRecords change
2. **Debouncing**: Filter changes trigger recomputation
3. **Lazy Loading**: Charts render only when data is available
4. **ISR Caching**: Google Sheets data cached for 5 minutes
5. **Virtual Scrolling**: Not implemented (dataset size typically < 10,000 records)
6. **Animation Control**: Disabled on touch devices for performance

### 8.2 Scalability Limits

- **Mock Data**: 300 records (configurable)
- **File Upload**: 10MB max per file
- **Google Sheets**: 500 rows per sheet (configurable range)
- **Chart Performance**: Optimized for < 1,000 data points per chart
- **Memory**: All data stored in browser memory (Zustand)

---

## 9. Security Considerations

### 9.1 Data Privacy

- All processing happens client-side
- No data sent to external servers (except Google Sheets API)
- Uploaded files processed locally
- No persistent storage of uploaded data

### 9.2 API Key Management

- Google Sheets API key stored in environment variables
- Public sheet access (no OAuth required)
- Read-only access to sheets
- API key exposed in client-side code (acceptable for public data)

### 9.3 Input Validation

- File type validation (CSV, XLSX, XLS only)
- File size limits (10MB)
- Schema validation for all parsed data
- Type coercion for all numeric fields
- Default values for missing/invalid data

---

## 10. Technology Stack

### 10.1 Core Framework
- **Next.js 14**: React framework with App Router
- **React 18**: UI library
- **TypeScript**: Type safety

### 10.2 State Management
- **Zustand**: Lightweight state management
- **Zustand DevTools**: Debugging middleware

### 10.3 Data Processing
- **date-fns**: Date parsing and formatting
- **PapaParse**: CSV parsing
- **XLSX**: Excel file parsing

### 10.4 Visualization
- **Recharts**: Charting library
- **Framer Motion**: Animations
- **Lucide React**: Icons

### 10.5 UI Components
- **Tailwind CSS**: Styling
- **clsx / cn**: Class name utilities
- **react-hot-toast**: Toast notifications
- **react-dropzone**: File upload
- **react-countup**: Number animations

### 10.6 Development Tools
- **ESLint**: Code linting
- **TypeScript**: Type checking
- **PostCSS**: CSS processing

---

## 11. File Structure

```
dashboard/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx          # Main dashboard page
│   │   └── layout.tsx        # Dashboard layout
│   ├── globals.css           # Global styles
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Home page
├── components/
│   ├── charts/
│   │   └── ChartsSection.tsx  # Chart components
│   ├── filters/
│   │   └── Filters.tsx        # Filter controls
│   ├── hero/
│   │   └── HeroAnalytics.tsx  # Hero section
│   ├── insights/
│   │   └── AIInsights.tsx     # AI insights panel
│   ├── kpi/
│   │   └── KPIGrid.tsx        # KPI cards
│   ├── layout/
│   │   └── Sidebar.tsx        # Navigation sidebar
│   ├── table/
│   │   └── DataTable.tsx      # Data table
│   └── upload/
│       └── UploadZone.tsx      # File upload
├── lib/
│   ├── googleSheets.ts        # Google Sheets integration
│   ├── transform.ts           # Data transformation
│   └── utils.ts               # Utility functions
├── store/
│   └── dashboard.ts           # Zustand store
├── types/
│   └── index.ts               # TypeScript types
└── test-data/                 # Test data files
```

---

## 12. Conclusion

This dashboard implements a robust, scalable architecture for data analytics visualization. The unified data schema allows seamless integration of multiple data sources, while the reactive state management ensures real-time updates. The modular component structure and comprehensive error handling make the system maintainable and user-friendly.

Key strengths:
- Flexible data source integration
- Real-time KPI computation
- Interactive visualizations
- Client-side processing for privacy
- Responsive design with modern UI

The system is designed for datasets up to several thousand records and provides a solid foundation for extending with additional data sources, chart types, and analytics features.
