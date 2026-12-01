// =============================================================================
// Colorectal Cancer Screening Dashboard - Service Layer
// All SQL builders, privacy masking, result normalization, and data aggregation
// =============================================================================

import type { DatabaseType, SqlApiParams, SqlApiResponse } from '@/types';
import type {
  ColorectalScreeningDashboardData,
  KpiMetricWithComparison,
  LabResultBreakdownItem,
  LabResultCategory,
  LabResultSummary,
  MonthlyScreeningTrend,
  ScreeningFilter,
  ScreeningKpiSummary,
  ScreeningRecordRow,
  TopCommunityItem,
} from '@/types/colorectalScreening';
import { queryBuilder } from '@/services/queryBuilder';
import { getPreviousPeriodRange } from '@/utils/dateUtils';

type QueryExecutor = (sql: string, params?: SqlApiParams) => Promise<SqlApiResponse>;

// ---------------------------------------------------------------------------
// Formatting & Classification Helpers
// ---------------------------------------------------------------------------

/** Formats a number with Thai locale comma separators (e.g. 1,234). */
export function formatNumberTH(value: number): string {
  return value.toLocaleString('th-TH');
}

/**
 * Classifies raw HOSxP `lab_order_result` strings for Occult Blood / FIT.
 * Handles real-world hospital variants (e.g., "Positve" typo, dated strings,
 * "อุจจาระไม่พอ", empty/null).
 */
export function classifyLabResult(rawResult: string | null | undefined): LabResultCategory {
  if (!rawResult || !rawResult.trim()) {
    return 'pending';
  }

  const normalized = rawResult.trim().toLowerCase();

  if (
    normalized.includes('posit') ||
    normalized.includes('weakly') ||
    normalized.includes('weekly') ||
    normalized.includes('reactive') ||
    normalized === '+'
  ) {
    return 'positive';
  }

  if (
    normalized.includes('negat') ||
    normalized.includes('ปกติ') ||
    normalized === '-'
  ) {
    return 'negative';
  }

  return 'other';
}

/** Maps HOSxP sex code (`'1'`, `'2'`) to Thai label. */
export function formatSexLabel(sexCode: string | null | undefined): string {
  if (sexCode === '1') return 'ชาย';
  if (sexCode === '2') return 'หญิง';
  return 'ไม่ระบุ';
}

/**
 * Computes percentage change vs previous period.
 * Returns `null` when previous is 0 and current is 0, or when previous is 0.
 */
export function calculateChangePercent(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function buildMetric(current: number, previous: number): KpiMetricWithComparison {
  return {
    current,
    previous,
    changePercent: calculateChangePercent(current, previous),
  };
}

function toNumber(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toDateStringOrNull(val: unknown): string | null {
  if (typeof val !== 'string' || !val.trim()) return null;
  // Normalize ISO datetime ("2026-11-24T00:00:00Z") to YYYY-MM-DD if needed
  return val.slice(0, 10);
}

function assertSqlResponseOk(response: SqlApiResponse): void {
  if (response.MessageCode !== 200 && response.MessageCode !== 0) {
    throw new Error(response.Message || `SQL query failed with code ${response.MessageCode}`);
  }
}

// ---------------------------------------------------------------------------
// Shared SQL Fragments (MySQL & PostgreSQL compatible)
// ---------------------------------------------------------------------------

const IN_AREA_PERSON_FILTER = `
  p.house_regist_type_id IN (1, 3)
  AND (p.death <> 'Y' OR p.death IS NULL)
  AND (p.person_discharge_id = 9 OR p.person_discharge_id IS NULL)
  AND p.birthdate IS NOT NULL
`;

const OCCULT_BLOOD_ITEM_FILTER = `LOWER(li.lab_items_name) LIKE '%occult blood%'`;

const LAB_EFFECTIVE_DATE = `COALESCE(lh.report_date, lh.order_date)`;

const SQL_POSITIVE_COND = `(
  LOWER(COALESCE(lo.lab_order_result, '')) LIKE '%posit%'
  OR LOWER(COALESCE(lo.lab_order_result, '')) LIKE '%weakly%'
  OR LOWER(COALESCE(lo.lab_order_result, '')) LIKE '%weekly%'
  OR LOWER(COALESCE(lo.lab_order_result, '')) LIKE '%reactive%'
  OR TRIM(COALESCE(lo.lab_order_result, '')) = '+'
)`;

const SQL_NEGATIVE_COND = `(
  LOWER(COALESCE(lo.lab_order_result, '')) LIKE '%negat%'
  OR TRIM(COALESCE(lo.lab_order_result, '')) = '-'
)`;

// ---------------------------------------------------------------------------
// Parameterized SQL Query Builders
// ---------------------------------------------------------------------------

export function buildAgeParams(filter: Pick<ScreeningFilter, 'minAge' | 'maxAge'>): SqlApiParams {
  return {
    min_age: { value: String(filter.minAge), value_type: 'integer' },
    max_age: { value: String(filter.maxAge), value_type: 'integer' },
  };
}

export function buildDateAgeParams(
  startDate: string,
  endDate: string,
  minAge: number,
  maxAge: number,
): SqlApiParams {
  return {
    start_date: { value: startDate, value_type: 'date' },
    end_date: { value: endDate, value_type: 'date' },
    min_age: { value: String(minAge), value_type: 'integer' },
    max_age: { value: String(maxAge), value_type: 'integer' },
  };
}

export function buildTargetPopulationQuery(dbType: DatabaseType): string {
  const ageExpr = queryBuilder.ageCalc(dbType, 'p.birthdate');
  return `
    SELECT COUNT(*) AS target_population
    FROM person p
    WHERE ${IN_AREA_PERSON_FILTER}
      AND ${ageExpr} BETWEEN :min_age AND :max_age
  `;
}

export function buildScreeningKpiQuery(dbType: DatabaseType): string {
  const ageExpr = queryBuilder.ageCalc(dbType, 'p.birthdate');
  return `
    SELECT
      COUNT(DISTINCT p.person_id) AS total_screened,
      COUNT(DISTINCT lh.lab_order_number) AS occult_blood_lab_count,
      SUM(CASE WHEN ${SQL_POSITIVE_COND} THEN 1 ELSE 0 END) AS positive_count,
      SUM(CASE WHEN ${SQL_NEGATIVE_COND} THEN 1 ELSE 0 END) AS negative_count,
      MAX(${LAB_EFFECTIVE_DATE}) AS latest_lab_date
    FROM lab_head lh
    INNER JOIN lab_order lo ON lh.lab_order_number = lo.lab_order_number
    INNER JOIN lab_items li ON lo.lab_items_code = li.lab_items_code
    INNER JOIN person p ON lh.hn = p.patient_hn
    WHERE ${OCCULT_BLOOD_ITEM_FILTER}
      AND ${IN_AREA_PERSON_FILTER}
      AND p.patient_hn IS NOT NULL AND p.patient_hn <> ''
      AND ${ageExpr} BETWEEN :min_age AND :max_age
      AND ${LAB_EFFECTIVE_DATE} BETWEEN :start_date AND :end_date
  `;
}

export function buildZ121DiagKpiQuery(dbType: DatabaseType): string {
  const ageExpr = queryBuilder.ageCalc(dbType, 'p.birthdate');
  return `
    SELECT
      COUNT(DISTINCT od.vn) AS z121_diag_count,
      MAX(od.vstdate) AS latest_diag_date
    FROM ovstdiag od
    INNER JOIN person p ON od.hn = p.patient_hn
    WHERE od.icd10 LIKE 'Z121%'
      AND ${IN_AREA_PERSON_FILTER}
      AND p.patient_hn IS NOT NULL AND p.patient_hn <> ''
      AND ${ageExpr} BETWEEN :min_age AND :max_age
      AND od.vstdate BETWEEN :start_date AND :end_date
  `;
}

export function buildMonthlyTrendQuery(dbType: DatabaseType): string {
  const ageExpr = queryBuilder.ageCalc(dbType, 'p.birthdate');
  const monthExpr = queryBuilder.dateFormat(dbType, LAB_EFFECTIVE_DATE, '%Y-%m');
  return `
    SELECT
      ${monthExpr} AS month,
      COUNT(DISTINCT p.person_id) AS total_screened,
      SUM(CASE WHEN ${SQL_NEGATIVE_COND} THEN 1 ELSE 0 END) AS negative_count,
      SUM(CASE WHEN ${SQL_POSITIVE_COND} THEN 1 ELSE 0 END) AS positive_count,
      SUM(CASE WHEN NOT ${SQL_POSITIVE_COND} AND NOT ${SQL_NEGATIVE_COND} THEN 1 ELSE 0 END) AS other_count,
      COUNT(DISTINCT od.vn) AS z121_count
    FROM lab_head lh
    INNER JOIN lab_order lo ON lh.lab_order_number = lo.lab_order_number
    INNER JOIN lab_items li ON lo.lab_items_code = li.lab_items_code
    INNER JOIN person p ON lh.hn = p.patient_hn
    LEFT JOIN ovstdiag od ON lh.vn = od.vn AND od.icd10 LIKE 'Z121%'
    WHERE ${OCCULT_BLOOD_ITEM_FILTER}
      AND ${IN_AREA_PERSON_FILTER}
      AND p.patient_hn IS NOT NULL AND p.patient_hn <> ''
      AND ${ageExpr} BETWEEN :min_age AND :max_age
      AND ${LAB_EFFECTIVE_DATE} BETWEEN :start_date AND :end_date
    GROUP BY ${monthExpr}
    ORDER BY month ASC
  `;
}

export function buildLabResultBreakdownQuery(dbType: DatabaseType): string {
  const ageExpr = queryBuilder.ageCalc(dbType, 'p.birthdate');
  return `
    SELECT
      COALESCE(NULLIF(TRIM(lo.lab_order_result), ''), 'รอผลตรวจ') AS result_label,
      li.lab_items_name AS lab_item_name,
      COUNT(*) AS cnt
    FROM lab_head lh
    INNER JOIN lab_order lo ON lh.lab_order_number = lo.lab_order_number
    INNER JOIN lab_items li ON lo.lab_items_code = li.lab_items_code
    INNER JOIN person p ON lh.hn = p.patient_hn
    WHERE ${OCCULT_BLOOD_ITEM_FILTER}
      AND ${IN_AREA_PERSON_FILTER}
      AND p.patient_hn IS NOT NULL AND p.patient_hn <> ''
      AND ${ageExpr} BETWEEN :min_age AND :max_age
      AND ${LAB_EFFECTIVE_DATE} BETWEEN :start_date AND :end_date
    GROUP BY COALESCE(NULLIF(TRIM(lo.lab_order_result), ''), 'รอผลตรวจ'), li.lab_items_name
    ORDER BY cnt DESC
    LIMIT 30
  `;
}

export function buildCommunityTargetQuery(dbType: DatabaseType): string {
  const ageExpr = queryBuilder.ageCalc(dbType, 'p.birthdate');
  const villageIdText = queryBuilder.castToText(dbType, 'v.village_id');
  return `
    SELECT
      ${villageIdText} AS village_id,
      COALESCE(v.village_moo, '') AS village_moo,
      COALESCE(v.village_name, 'ไม่ระบุ') AS village_name,
      COUNT(DISTINCT p.person_id) AS target_population
    FROM person p
    LEFT JOIN house h ON p.house_id = h.house_id
    LEFT JOIN village v ON COALESCE(h.village_id, p.village_id) = v.village_id
    WHERE ${IN_AREA_PERSON_FILTER}
      AND ${ageExpr} BETWEEN :min_age AND :max_age
      AND v.village_id IS NOT NULL
      AND COALESCE(v.village_moo, '') <> '0'
    GROUP BY ${villageIdText}, v.village_moo, v.village_name
  `;
}

export function buildTopCommunitiesQuery(dbType: DatabaseType): string {
  const ageExpr = queryBuilder.ageCalc(dbType, 'p.birthdate');
  const villageIdText = queryBuilder.castToText(dbType, 'v.village_id');
  return `
    SELECT
      ${villageIdText} AS village_id,
      COALESCE(v.village_moo, '') AS village_moo,
      COALESCE(v.village_name, 'ไม่ระบุ') AS village_name,
      COUNT(DISTINCT p.person_id) AS screened_count,
      SUM(CASE WHEN ${SQL_POSITIVE_COND} THEN 1 ELSE 0 END) AS positive_count,
      COUNT(DISTINCT od.vn) AS z121_count
    FROM lab_head lh
    INNER JOIN lab_order lo ON lh.lab_order_number = lo.lab_order_number
    INNER JOIN lab_items li ON lo.lab_items_code = li.lab_items_code
    INNER JOIN person p ON lh.hn = p.patient_hn
    LEFT JOIN house h ON p.house_id = h.house_id
    LEFT JOIN village v ON COALESCE(h.village_id, p.village_id) = v.village_id
    LEFT JOIN ovstdiag od ON lh.vn = od.vn AND od.icd10 LIKE 'Z121%'
    WHERE ${OCCULT_BLOOD_ITEM_FILTER}
      AND ${IN_AREA_PERSON_FILTER}
      AND p.patient_hn IS NOT NULL AND p.patient_hn <> ''
      AND ${ageExpr} BETWEEN :min_age AND :max_age
      AND ${LAB_EFFECTIVE_DATE} BETWEEN :start_date AND :end_date
      AND v.village_id IS NOT NULL
      AND COALESCE(v.village_moo, '') <> '0'
    GROUP BY ${villageIdText}, v.village_moo, v.village_name
    ORDER BY screened_count DESC
    LIMIT 10
  `;
}

export function buildScreeningRecordsQuery(dbType: DatabaseType): string {
  const ageExpr = queryBuilder.ageCalc(dbType, 'p.birthdate');
  return `
    SELECT
      CASE
        WHEN LENGTH(TRIM(p.patient_hn)) >= 4
        THEN CONCAT(LEFT(TRIM(p.patient_hn), 2), '***', RIGHT(TRIM(p.patient_hn), 2))
        ELSE '***'
      END AS masked_hn,
      ${ageExpr} AS age,
      p.sex AS sex,
      COALESCE(v.village_name, 'ไม่ระบุชุมชน') AS village_name,
      li.lab_items_name AS lab_item_name,
      lh.order_date AS lab_order_date,
      lh.report_date AS lab_report_date,
      COALESCE(NULLIF(TRIM(lo.lab_order_result), ''), 'รอผลตรวจ') AS lab_result,
      MAX(od.vstdate) AS z121_diag_date
    FROM lab_head lh
    INNER JOIN lab_order lo ON lh.lab_order_number = lo.lab_order_number
    INNER JOIN lab_items li ON lo.lab_items_code = li.lab_items_code
    INNER JOIN person p ON lh.hn = p.patient_hn
    LEFT JOIN house h ON p.house_id = h.house_id
    LEFT JOIN village v ON COALESCE(h.village_id, p.village_id) = v.village_id
    LEFT JOIN ovstdiag od ON lh.vn = od.vn AND od.icd10 LIKE 'Z121%'
    WHERE ${OCCULT_BLOOD_ITEM_FILTER}
      AND ${IN_AREA_PERSON_FILTER}
      AND p.patient_hn IS NOT NULL AND p.patient_hn <> ''
      AND ${ageExpr} BETWEEN :min_age AND :max_age
      AND ${LAB_EFFECTIVE_DATE} BETWEEN :start_date AND :end_date
    GROUP BY
      lh.lab_order_number,
      p.patient_hn,
      ${ageExpr},
      p.sex,
      v.village_name,
      li.lab_items_name,
      lh.order_date,
      lh.report_date,
      lo.lab_order_result
    ORDER BY ${LAB_EFFECTIVE_DATE} DESC, lh.lab_order_number DESC
    LIMIT 100
  `;
}

// ---------------------------------------------------------------------------
// Response Normalizers
// ---------------------------------------------------------------------------

function normalizeLabSummary(rows: Record<string, unknown>[]): LabResultSummary {
  let total = 0;
  let negativeCount = 0;
  let positiveCount = 0;
  let pendingCount = 0;
  let otherCount = 0;

  const rawItems = rows.map((row) => {
    const resultLabel = String(row['result_label'] ?? 'รอผลตรวจ');
    const labItemName = String(row['lab_item_name'] ?? 'Occult blood');
    const count = toNumber(row['cnt']);
    const category = resultLabel === 'รอผลตรวจ' ? 'pending' : classifyLabResult(resultLabel);

    total += count;
    if (category === 'negative') negativeCount += count;
    else if (category === 'positive') positiveCount += count;
    else if (category === 'pending') pendingCount += count;
    else otherCount += count;

    return { resultLabel, labItemName, category, count };
  });

  const breakdown: LabResultBreakdownItem[] = rawItems.map((item) => ({
    ...item,
    percentage: total > 0 ? Number(((item.count / total) * 100).toFixed(1)) : 0,
  }));

  return {
    total,
    negativeCount,
    positiveCount,
    pendingCount,
    otherCount,
    breakdown,
  };
}

// ---------------------------------------------------------------------------
// Orchestrator
// ---------------------------------------------------------------------------

/**
 * Fetches and aggregates all dashboard sections for the selected filter.
 */
export async function fetchColorectalScreeningDashboard(
  executeQuery: QueryExecutor,
  dbType: DatabaseType,
  filter: ScreeningFilter,
): Promise<ColorectalScreeningDashboardData> {
  const prevRange = getPreviousPeriodRange(filter.startDate, filter.endDate);
  const ageParams = buildAgeParams(filter);
  const currentParams = buildDateAgeParams(
    filter.startDate,
    filter.endDate,
    filter.minAge,
    filter.maxAge,
  );
  const previousParams = buildDateAgeParams(
    prevRange.startDate,
    prevRange.endDate,
    filter.minAge,
    filter.maxAge,
  );

  const [
    targetPopRes,
    currKpiRes,
    prevKpiRes,
    currZ121Res,
    prevZ121Res,
    trendRes,
    labBreakdownRes,
    communityTargetRes,
    topCommunitiesRes,
    recordsRes,
  ] = await Promise.all([
    executeQuery(buildTargetPopulationQuery(dbType), ageParams),
    executeQuery(buildScreeningKpiQuery(dbType), currentParams),
    executeQuery(buildScreeningKpiQuery(dbType), previousParams),
    executeQuery(buildZ121DiagKpiQuery(dbType), currentParams),
    executeQuery(buildZ121DiagKpiQuery(dbType), previousParams),
    executeQuery(buildMonthlyTrendQuery(dbType), currentParams),
    executeQuery(buildLabResultBreakdownQuery(dbType), currentParams),
    executeQuery(buildCommunityTargetQuery(dbType), ageParams),
    executeQuery(buildTopCommunitiesQuery(dbType), currentParams),
    executeQuery(buildScreeningRecordsQuery(dbType), currentParams),
  ]);

  [
    targetPopRes,
    currKpiRes,
    prevKpiRes,
    currZ121Res,
    prevZ121Res,
    trendRes,
    labBreakdownRes,
    communityTargetRes,
    topCommunitiesRes,
    recordsRes,
  ].forEach(assertSqlResponseOk);

  const totalTargetPopulation = toNumber(targetPopRes.data?.[0]?.['target_population']);
  const currKpi = currKpiRes.data?.[0] ?? {};
  const prevKpi = prevKpiRes.data?.[0] ?? {};
  const currZ121 = currZ121Res.data?.[0] ?? {};
  const prevZ121 = prevZ121Res.data?.[0] ?? {};

  const currScreened = toNumber(currKpi['total_screened']);
  const prevScreened = toNumber(prevKpi['total_screened']);
  const currLabCount = toNumber(currKpi['occult_blood_lab_count']);
  const prevLabCount = toNumber(prevKpi['occult_blood_lab_count']);
  const currPositive = toNumber(currKpi['positive_count']);
  const prevPositive = toNumber(prevKpi['positive_count']);
  const currNegative = toNumber(currKpi['negative_count']);
  const prevNegative = toNumber(prevKpi['negative_count']);
  const currZ121Count = toNumber(currZ121['z121_diag_count']);
  const prevZ121Count = toNumber(prevZ121['z121_diag_count']);

  const kpis: ScreeningKpiSummary = {
    totalTargetPopulation,
    totalScreened: buildMetric(currScreened, prevScreened),
    occultBloodLabCount: buildMetric(currLabCount, prevLabCount),
    z121DiagCount: buildMetric(currZ121Count, prevZ121Count),
    positiveCount: buildMetric(currPositive, prevPositive),
    negativeCount: buildMetric(currNegative, prevNegative),
    positiveRatePercent:
      currLabCount > 0 ? Number(((currPositive / currLabCount) * 100).toFixed(1)) : 0,
    coverageRatePercent:
      totalTargetPopulation > 0
        ? Number(((currScreened / totalTargetPopulation) * 100).toFixed(1))
        : 0,
    latestLabDate: toDateStringOrNull(currKpi['latest_lab_date']),
    latestDiagDate: toDateStringOrNull(currZ121['latest_diag_date']),
  };

  const monthlyTrend: MonthlyScreeningTrend[] = (trendRes.data ?? []).map((row) => ({
    month: String(row['month'] ?? ''),
    totalScreened: toNumber(row['total_screened']),
    negativeCount: toNumber(row['negative_count']),
    positiveCount: toNumber(row['positive_count']),
    otherCount: toNumber(row['other_count']),
    z121Count: toNumber(row['z121_count']),
  }));

  const labSummary = normalizeLabSummary(labBreakdownRes.data ?? []);

  const targetByVillage = new Map<string, number>();
  for (const row of communityTargetRes.data ?? []) {
    targetByVillage.set(
      String(row['village_id'] ?? ''),
      toNumber(row['target_population']),
    );
  }

  const topCommunities: TopCommunityItem[] = (topCommunitiesRes.data ?? []).map((row) => {
    const villageId = String(row['village_id'] ?? '');
    const screenedCount = toNumber(row['screened_count']);
    const targetPopulation = targetByVillage.get(villageId) ?? 0;
    return {
      villageId,
      villageMoo: String(row['village_moo'] ?? ''),
      villageName: String(row['village_name'] ?? 'ไม่ระบุ'),
      targetPopulation,
      screenedCount,
      positiveCount: toNumber(row['positive_count']),
      z121Count: toNumber(row['z121_count']),
      coveragePercent:
        targetPopulation > 0
          ? Number(((screenedCount / targetPopulation) * 100).toFixed(1))
          : 0,
    };
  });

  const records: ScreeningRecordRow[] = (recordsRes.data ?? []).map((row) => {
    const labResult = String(row['lab_result'] ?? 'รอผลตรวจ');
    const resultCategory =
      labResult === 'รอผลตรวจ' ? 'pending' : classifyLabResult(labResult);

    return {
      maskedHn: String(row['masked_hn'] ?? '***'),
      age: Math.trunc(toNumber(row['age'])),
      sex: formatSexLabel(String(row['sex'] ?? '')),
      villageName: String(row['village_name'] ?? 'ไม่ระบุชุมชน'),
      labItemName: String(row['lab_item_name'] ?? 'Occult blood'),
      labOrderDate: toDateStringOrNull(row['lab_order_date']),
      labReportDate: toDateStringOrNull(row['lab_report_date']),
      labResult,
      resultCategory,
      z121DiagDate: toDateStringOrNull(row['z121_diag_date']),
    };
  });

  return {
    kpis,
    monthlyTrend,
    labSummary,
    topCommunities,
    records,
    lastUpdatedAt: new Date(),
  };
}
