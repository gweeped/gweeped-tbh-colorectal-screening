// =============================================================================
// Colorectal Cancer Screening Dashboard - Domain Types
// =============================================================================

export type DatePreset = 'today' | '7d' | '30d' | 'this_month' | 'this_year' | 'custom';

export type LabResultCategory = 'negative' | 'positive' | 'pending' | 'other';

export interface ScreeningFilter {
  preset: DatePreset;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  minAge: number;
  maxAge: number;
}

export interface KpiMetricWithComparison {
  current: number;
  previous: number;
  changePercent: number | null;
}

export interface ScreeningKpiSummary {
  totalTargetPopulation: number;
  totalScreened: KpiMetricWithComparison;
  occultBloodLabCount: KpiMetricWithComparison;
  z121DiagCount: KpiMetricWithComparison;
  positiveCount: KpiMetricWithComparison;
  negativeCount: KpiMetricWithComparison;
  positiveRatePercent: number;
  coverageRatePercent: number;
  latestLabDate: string | null;
  latestDiagDate: string | null;
}

export interface MonthlyScreeningTrend {
  month: string; // YYYY-MM
  totalScreened: number;
  negativeCount: number;
  positiveCount: number;
  otherCount: number;
  z121Count: number;
}

export interface LabResultBreakdownItem {
  resultLabel: string;
  labItemName: string;
  category: LabResultCategory;
  count: number;
  percentage: number;
}

export interface LabResultSummary {
  total: number;
  negativeCount: number;
  positiveCount: number;
  pendingCount: number;
  otherCount: number;
  breakdown: LabResultBreakdownItem[];
}

export interface TopCommunityItem {
  villageId: string;
  villageMoo: string;
  villageName: string;
  targetPopulation: number;
  screenedCount: number;
  positiveCount: number;
  z121Count: number;
  coveragePercent: number;
}

export interface ScreeningRecordRow {
  maskedHn: string;
  age: number;
  sex: string;
  villageName: string;
  labItemName: string;
  labOrderDate: string | null;
  labReportDate: string | null;
  labResult: string;
  resultCategory: LabResultCategory;
  z121DiagDate: string | null;
}

export interface ColorectalScreeningDashboardData {
  kpis: ScreeningKpiSummary;
  monthlyTrend: MonthlyScreeningTrend[];
  labSummary: LabResultSummary;
  topCommunities: TopCommunityItem[];
  records: ScreeningRecordRow[];
  lastUpdatedAt: Date;
}
