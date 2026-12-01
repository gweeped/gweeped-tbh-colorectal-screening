// =============================================================================
// Unit Tests: CSV & Excel (.xlsx) Export Utilities
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  buildScreeningExportRows,
  generateCsvContent,
  generateXlsxBytes,
  downloadScreeningCsv,
  downloadScreeningXlsx,
} from '@/utils/exportRecords';
import type { ScreeningRecordRow } from '@/types/colorectalScreening';

const sampleRecords: ScreeningRecordRow[] = [
  {
    maskedHn: '01***62',
    age: 57,
    sex: 'หญิง',
    villageName: 'ตาบาปอเย๊าะ, หมู่ 1',
    labItemName: 'Occult blood',
    labOrderDate: '2026-11-19',
    labReportDate: '2026-11-19',
    labResult: 'Positive',
    resultCategory: 'positive',
    z121DiagDate: '2026-11-19',
  },
  {
    maskedHn: '02***79',
    age: 70,
    sex: 'ชาย',
    villageName: 'ตาบาปาเร๊ะ',
    labItemName: 'Occult blood',
    labOrderDate: '2026-11-23',
    labReportDate: '2026-11-24',
    labResult: 'Negative',
    resultCategory: 'negative',
    z121DiagDate: null,
  },
];

describe('exportRecords utilities', () => {
  it('MUST map records to Thai headers, masked HN, and Thai BE dates', () => {
    const { headers, rows } = buildScreeningExportRows(sampleRecords);

    expect(headers).toContain('HN (ปกปิด)');
    expect(headers).toContain("วันที่ถูก Diag 'Z121' (พ.ศ.)");
    expect(rows[0]).toEqual([
      '01***62',
      57,
      'หญิง',
      'ตาบาปอเย๊าะ, หมู่ 1',
      'Occult blood',
      '19 พ.ย. 2569',
      '19 พ.ย. 2569',
      'Positive',
      '19 พ.ย. 2569',
    ]);
    expect(rows[1][8]).toBe('ไม่พบรหัส Z121');
  });

  it('MUST generate UTF-8 BOM CSV and properly escape commas and quotes', () => {
    const csv = generateCsvContent(
      ['HN (ปกปิด)', 'ชุมชน', 'หมายเหตุ'],
      [['01***62', 'ตาบาปอเย๊าะ, หมู่ 1', 'ผล "Positive"']],
    );

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"ตาบาปอเย๊าะ, หมู่ 1"');
    expect(csv).toContain('"ผล ""Positive"""');
  });

  it('MUST generate a valid OOXML ZIP (.xlsx) containing worksheet XML and Thai text', () => {
    const { headers, rows } = buildScreeningExportRows(sampleRecords);
    const bytes = generateXlsxBytes('Occult_Blood_Z121', headers, rows);

    // ZIP local file header signature PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    // ZIP end of central directory signature PK\x05\x06 at tail
    expect(bytes[bytes.length - 22]).toBe(0x50);
    expect(bytes[bytes.length - 21]).toBe(0x4b);
    expect(bytes[bytes.length - 20]).toBe(0x05);
    expect(bytes[bytes.length - 19]).toBe(0x06);

    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('[Content_Types].xml');
    expect(decoded).toContain('xl/worksheets/sheet1.xml');
    expect(decoded).toContain('01***62');
    expect(decoded).toContain('19 พ.ย. 2569');
  });

  describe('download triggers', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn();

    beforeEach(() => {
      vi.stubGlobal('URL', {
        ...URL,
        createObjectURL,
        revokeObjectURL,
      });
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.clearAllMocks();
    });

    it('MUST trigger .csv and .xlsx file downloads via anchor click', () => {
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

      downloadScreeningCsv(sampleRecords, 'test-screening');
      downloadScreeningXlsx(sampleRecords, 'test-screening');

      expect(createObjectURL).toHaveBeenCalledTimes(2);
      expect(revokeObjectURL).toHaveBeenCalledTimes(2);
      expect(clickSpy).toHaveBeenCalledTimes(2);

      clickSpy.mockRestore();
    });
  });
});
