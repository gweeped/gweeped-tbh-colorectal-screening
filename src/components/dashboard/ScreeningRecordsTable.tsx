// =============================================================================
// Screening Records Table - Occult Blood Test Dates & Z121 Diagnosis Dates
// Sensitive fields (full name, CID) are excluded; HN is masked at SQL level.
// =============================================================================

import { useState, useMemo } from 'react';
import { ShieldCheck, FileCheck2, FileSpreadsheet, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateBE } from '@/utils/dateUtils';
import { formatNumberTH } from '@/services/colorectalScreening';
import { downloadScreeningCsv, downloadScreeningXlsx } from '@/utils/exportRecords';
import type { ScreeningRecordRow } from '@/types/colorectalScreening';

interface ScreeningRecordsTableProps {
  records: ScreeningRecordRow[];
  startDate?: string;
  endDate?: string;
}

type RecordFilterMode = 'all' | 'positive' | 'negative' | 'z121';

export function ScreeningRecordsTable({
  records,
  startDate,
  endDate,
}: ScreeningRecordsTableProps) {
  const [filterMode, setFilterMode] = useState<RecordFilterMode>('all');

  const filteredRecords = useMemo(() => {
    switch (filterMode) {
      case 'positive':
        return records.filter((r) => r.resultCategory === 'positive');
      case 'negative':
        return records.filter((r) => r.resultCategory === 'negative');
      case 'z121':
        return records.filter((r) => Boolean(r.z121DiagDate));
      case 'all':
      default:
        return records;
    }
  }, [records, filterMode]);

  const exportFilename =
    startDate && endDate
      ? `colorectal-screening-${startDate}_to_${endDate}`
      : 'colorectal-screening-records';

  return (
    <Card className="border-slate-200/80 bg-white shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-indigo-600" />
              <CardTitle className="text-base font-semibold text-slate-900">
                รายการตรวจ Lab &ldquo;Occult blood&rdquo; และวันที่ถูก Diag &apos;Z121&apos;
              </CardTitle>
            </div>
            <CardDescription className="mt-1 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>
                แสดงข้อมูลแบบปกป้องส่วนบุคคล (ปิดบังเลข HN รูปแบบ xx***xx และไม่แสดงชื่อ-สกุล) ล่าสุดสูงสุด 100 รายการ
              </span>
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="ตัวกรองรายการตรวจ">
              {[
                { id: 'all' as const, label: `ทั้งหมด (${formatNumberTH(records.length)})` },
                { id: 'positive' as const, label: 'ผลบวก (น่ากังวล)' },
                { id: 'negative' as const, label: 'ผลลบ (ปกติ)' },
                { id: 'z121' as const, label: "มี Diag 'Z121'" },
              ].map((btn) => (
                <Button
                  key={btn.id}
                  type="button"
                  size="sm"
                  variant={filterMode === btn.id ? 'default' : 'outline'}
                  onClick={() => setFilterMode(btn.id)}
                  className="h-8 text-xs"
                >
                  {btn.label}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 sm:border-l sm:border-slate-200 sm:pl-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={filteredRecords.length === 0}
                onClick={() => downloadScreeningXlsx(filteredRecords, exportFilename)}
                className="h-8 gap-1.5 border-emerald-200 bg-emerald-50/70 text-xs text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>ดาวน์โหลด Excel</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={filteredRecords.length === 0}
                onClick={() => downloadScreeningCsv(filteredRecords, exportFilename)}
                className="h-8 gap-1.5 text-xs text-slate-700 hover:bg-slate-100"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ดาวน์โหลด CSV</span>
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {filteredRecords.length === 0 ? (
          <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
            ไม่พบรายการที่ตรงกับตัวกรองนี้
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/90 sticky top-0 z-10">
                  <TableHead>HN (ปกปิด)</TableHead>
                  <TableHead>อายุ / เพศ</TableHead>
                  <TableHead>ชุมชน</TableHead>
                  <TableHead>วันที่สั่งตรวจ Lab</TableHead>
                  <TableHead>วันที่รายงานผล Lab</TableHead>
                  <TableHead>ผล Lab Result</TableHead>
                  <TableHead>วันที่ถูก Diag &apos;Z121&apos;</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((row, idx) => {
                  const badgeClass =
                    row.resultCategory === 'negative'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : row.resultCategory === 'positive'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : row.resultCategory === 'pending'
                          ? 'bg-slate-100 text-slate-600 border-slate-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200';

                  return (
                    <TableRow key={`${row.maskedHn}-${row.labOrderDate ?? ''}-${idx}`}>
                      <TableCell className="font-mono text-xs font-medium text-slate-700">
                        {row.maskedHn}
                      </TableCell>
                      <TableCell className="text-slate-700 whitespace-nowrap">
                        {formatNumberTH(row.age)} ปี / {row.sex}
                      </TableCell>
                      <TableCell className="text-slate-700">{row.villageName}</TableCell>
                      <TableCell className="text-slate-600 whitespace-nowrap">
                        {formatDateBE(row.labOrderDate)}
                      </TableCell>
                      <TableCell className="text-slate-700 font-medium whitespace-nowrap">
                        {formatDateBE(row.labReportDate)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={badgeClass}>
                          {row.labResult}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {row.z121DiagDate ? (
                          <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                            {formatDateBE(row.z121DiagDate)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">ไม่พบรหัส Z121</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
