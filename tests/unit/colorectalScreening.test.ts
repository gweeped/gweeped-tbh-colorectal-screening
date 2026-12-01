// =============================================================================
// Unit Tests: Colorectal Cancer Screening Service
// =============================================================================

import { describe, it, expect, vi } from 'vitest';
import {
  classifyLabResult,
  calculateChangePercent,
  formatNumberTH,
  formatSexLabel,
  buildTargetPopulationQuery,
  buildScreeningKpiQuery,
  buildZ121DiagKpiQuery,
  buildMonthlyTrendQuery,
  buildScreeningRecordsQuery,
  fetchColorectalScreeningDashboard,
} from '@/services/colorectalScreening';
import type { SqlApiParams, SqlApiResponse } from '@/types';
import type { ScreeningFilter } from '@/types/colorectalScreening';

function okResponse(data: Record<string, unknown>[]): SqlApiResponse {
  return {
    result: {},
    MessageCode: 200,
    Message: 'OK',
    RequestTime: '2026-12-01T14:00:00.000Z',
    data,
    field: [],
    field_name: [],
    record_count: data.length,
  };
}

describe('colorectalScreening service', () => {
  describe('classifyLabResult', () => {
    it('MUST classify negative variants as negative', () => {
      expect(classifyLabResult('negative')).toBe('negative');
      expect(classifyLabResult('Negative')).toBe('negative');
      expect(classifyLabResult('negative(14/12/2563)')).toBe('negative');
      expect(classifyLabResult('-')).toBe('negative');
      expect(classifyLabResult('ปกติ')).toBe('negative');
    });

    it('MUST classify positive variants including typos and weakly positive', () => {
      expect(classifyLabResult('Positive')).toBe('positive');
      expect(classifyLabResult('Positve')).toBe('positive');
      expect(classifyLabResult('Weakly positive')).toBe('positive');
      expect(classifyLabResult('weekly positive')).toBe('positive');
      expect(classifyLabResult('positive(stool เป็นเลือด)')).toBe('positive');
      expect(classifyLabResult('+')).toBe('positive');
    });

    it('MUST classify null or blank values as pending', () => {
      expect(classifyLabResult(null)).toBe('pending');
      expect(classifyLabResult(undefined)).toBe('pending');
      expect(classifyLabResult('   ')).toBe('pending');
    });

    it('MUST classify insufficient specimen or other notes as other', () => {
      expect(classifyLabResult('อุจจาระไม่พอ')).toBe('other');
      expect(classifyLabResult('specimenไม่เพียงพอ')).toBe('other');
      expect(classifyLabResult('off')).toBe('other');
    });
  });

  describe('calculateChangePercent', () => {
    it('MUST calculate percentage change when previous > 0', () => {
      expect(calculateChangePercent(150, 100)).toBe(50);
      expect(calculateChangePercent(75, 100)).toBe(-25);
    });

    it('MUST return 0 when both current and previous are 0', () => {
      expect(calculateChangePercent(0, 0)).toBe(0);
    });

    it('MUST return null when previous is 0 and current > 0', () => {
      expect(calculateChangePercent(10, 0)).toBeNull();
    });
  });

  describe('formatting helpers', () => {
    it('MUST format numbers with comma separators', () => {
      expect(formatNumberTH(5281)).toBe('5,281');
      expect(formatNumberTH(0)).toBe('0');
    });

    it('MUST map sex codes to Thai labels', () => {
      expect(formatSexLabel('1')).toBe('ชาย');
      expect(formatSexLabel('2')).toBe('หญิง');
      expect(formatSexLabel('')).toBe('ไม่ระบุ');
    });
  });

  describe('SQL builders', () => {
    it('MUST generate MySQL-specific age and date expressions', () => {
      const targetSql = buildTargetPopulationQuery('mysql');
      expect(targetSql).toContain('TIMESTAMPDIFF(YEAR, p.birthdate, CURDATE())');
      expect(targetSql).toContain('p.house_regist_type_id IN (1, 3)');

      const trendSql = buildMonthlyTrendQuery('mysql');
      expect(trendSql).toContain("DATE_FORMAT(COALESCE(lh.report_date, lh.order_date), '%Y-%m')");
    });

    it('MUST generate PostgreSQL-specific age and date expressions', () => {
      const kpiSql = buildScreeningKpiQuery('postgresql');
      expect(kpiSql).toContain('EXTRACT(YEAR FROM AGE(p.birthdate))');
      expect(kpiSql).toContain("LOWER(li.lab_items_name) LIKE '%occult blood%'");

      const z121Sql = buildZ121DiagKpiQuery('postgresql');
      expect(z121Sql).toContain("od.icd10 LIKE 'Z121%'");

      const trendSql = buildMonthlyTrendQuery('postgresql');
      expect(trendSql).toContain("TO_CHAR(COALESCE(lh.report_date, lh.order_date), 'YYYY-MM')");
    });

    it('MUST mask HN as xx***xx and exclude full name and CID in record queries', () => {
      const recordsSql = buildScreeningRecordsQuery('postgresql');
      expect(recordsSql).toContain("CONCAT(LEFT(TRIM(p.patient_hn), 2), '***', RIGHT(TRIM(p.patient_hn), 2))");
      expect(recordsSql).not.toMatch(/\bp\.cid\b/);
      expect(recordsSql).not.toMatch(/\bp\.fname\b/);
      expect(recordsSql).not.toMatch(/\bp\.lname\b/);
      expect(recordsSql).toContain('LIMIT 100');
    });
  });

  describe('fetchColorectalScreeningDashboard', () => {
    const filter: ScreeningFilter = {
      preset: 'this_year',
      startDate: '2026-01-01',
      endDate: '2026-12-01',
      minAge: 50,
      maxAge: 70,
    };

    it('MUST aggregate KPIs, trends, lab breakdown, communities, and masked records', async () => {
      const executeQuery = vi.fn(async (sql: string, params?: SqlApiParams) => {
        if (sql.includes('AS target_population') && !sql.includes('village_id')) {
          return okResponse([{ target_population: 5281 }]);
        }
        if (sql.includes('AS occult_blood_lab_count')) {
          const isCurr = params?.start_date?.value === '2026-01-01';
          return okResponse([
            isCurr
              ? {
                  total_screened: 180,
                  occult_blood_lab_count: 182,
                  positive_count: 45,
                  negative_count: 130,
                  latest_lab_date: '2026-11-24',
                }
              : {
                  total_screened: 120,
                  occult_blood_lab_count: 120,
                  positive_count: 30,
                  negative_count: 85,
                  latest_lab_date: '2025-11-20',
                },
          ]);
        }
        if (sql.includes('AS z121_diag_count')) {
          const isCurr = params?.start_date?.value === '2026-01-01';
          return okResponse([
            isCurr
              ? { z121_diag_count: 151, latest_diag_date: '2026-11-23' }
              : { z121_diag_count: 100, latest_diag_date: '2025-11-15' },
          ]);
        }
        if (sql.includes('AS month')) {
          return okResponse([
            {
              month: '2026-11',
              total_screened: 20,
              negative_count: 15,
              positive_count: 4,
              other_count: 1,
              z121_count: 18,
            },
          ]);
        }
        if (sql.includes('AS result_label')) {
          return okResponse([
            { result_label: 'Negative', lab_item_name: 'Occult blood', cnt: 130 },
            { result_label: 'Positive', lab_item_name: 'Occult blood', cnt: 45 },
            { result_label: 'รอผลตรวจ', lab_item_name: 'Occult blood', cnt: 7 },
          ]);
        }
        if (sql.includes('AS target_population') && sql.includes('village_id')) {
          return okResponse([{ village_id: '1', village_moo: '1', village_name: 'ตาบาปอเย๊าะ', target_population: 510 }]);
        }
        if (sql.includes('AS screened_count')) {
          return okResponse([
            {
              village_id: '1',
              village_moo: '1',
              village_name: 'ตาบาปอเย๊าะ',
              screened_count: 46,
              positive_count: 17,
              z121_count: 45,
            },
          ]);
        }
        if (sql.includes('AS masked_hn')) {
          return okResponse([
            {
              masked_hn: '01***62',
              age: 57,
              sex: '2',
              village_name: 'ตาบาปอเย๊าะ',
              lab_item_name: 'Occult blood',
              lab_order_date: '2026-11-19',
              lab_report_date: '2026-11-19',
              lab_result: 'Positive',
              z121_diag_date: '2026-11-19',
            },
          ]);
        }
        return okResponse([]);
      });

      const result = await fetchColorectalScreeningDashboard(executeQuery, 'postgresql', filter);

      expect(result.kpis.totalTargetPopulation).toBe(5281);
      expect(result.kpis.totalScreened.current).toBe(180);
      expect(result.kpis.totalScreened.changePercent).toBe(50);
      expect(result.kpis.occultBloodLabCount.current).toBe(182);
      expect(result.kpis.z121DiagCount.current).toBe(151);
      expect(result.kpis.latestLabDate).toBe('2026-11-24');
      expect(result.kpis.latestDiagDate).toBe('2026-11-23');

      expect(result.monthlyTrend).toHaveLength(1);
      expect(result.labSummary.total).toBe(182);
      expect(result.labSummary.positiveCount).toBe(45);
      expect(result.labSummary.negativeCount).toBe(130);
      expect(result.labSummary.pendingCount).toBe(7);

      expect(result.topCommunities[0]).toMatchObject({
        villageName: 'ตาบาปอเย๊าะ',
        targetPopulation: 510,
        screenedCount: 46,
        coveragePercent: 9,
      });

      expect(result.records[0]).toMatchObject({
        maskedHn: '01***62',
        sex: 'หญิง',
        resultCategory: 'positive',
        z121DiagDate: '2026-11-19',
      });
    });

    it('MUST throw an error when BMS API returns non-200 MessageCode', async () => {
      const executeQuery = vi.fn(async () => ({
        result: {},
        MessageCode: 409,
        Message: 'SQL syntax error',
        RequestTime: '2026-12-01T14:00:00.000Z',
      }));

      await expect(
        fetchColorectalScreeningDashboard(executeQuery, 'postgresql', filter),
      ).rejects.toThrow('SQL syntax error');
    });
  });
});
