// =============================================================================
// Unit Tests: Thai Buddhist Era Date Helpers & Preset Ranges
// =============================================================================

import { describe, it, expect } from 'vitest';
import {
  formatDateBE,
  formatDateTimeBE,
  formatMonthYearShortBE,
  formatMonthYearFullBE,
  getDateRangeForPreset,
  getPreviousPeriodRange,
} from '@/utils/dateUtils';

describe('dateUtils BE & preset helpers', () => {
  it('MUST format ISO date in Thai Buddhist Era (พ.ศ.)', () => {
    expect(formatDateBE('2026-12-01')).toBe('1 ธ.ค. 2569');
    expect(formatDateBE('2026-01-15')).toBe('15 ม.ค. 2569');
    expect(formatDateBE(null)).toBe('-');
  });

  it('MUST format Date with time in Thai Buddhist Era (พ.ศ.)', () => {
    const dt = new Date(2026, 11, 1, 14, 5);
    expect(formatDateTimeBE(dt)).toBe('1 ธ.ค. 2569 14:05 น.');
  });

  it('MUST format YYYY-MM into short and full Thai BE month labels', () => {
    expect(formatMonthYearShortBE('2026-11')).toBe('พ.ย. 69');
    expect(formatMonthYearFullBE('2026-11')).toBe('พฤศจิกายน 2569');
  });

  it('MUST compute date ranges for presets relative to referenceDate', () => {
    const ref = new Date(2026, 11, 1); // 2026-12-01
    expect(getDateRangeForPreset('today', ref)).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-01',
    });
    expect(getDateRangeForPreset('7d', ref)).toEqual({
      startDate: '2026-11-25',
      endDate: '2026-12-01',
    });
    expect(getDateRangeForPreset('this_month', ref)).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-01',
    });
    expect(getDateRangeForPreset('this_year', ref)).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-12-01',
    });
  });

  it('MUST compute an equal-length previous period range', () => {
    expect(getPreviousPeriodRange('2026-11-01', '2026-11-30')).toEqual({
      startDate: '2026-10-02',
      endDate: '2026-10-31',
    });
  });
});
