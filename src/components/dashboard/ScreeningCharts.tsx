// =============================================================================
// Screening Charts - Monthly Trend & Lab Result Summary
// =============================================================================

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatMonthYearShortBE, formatMonthYearFullBE } from '@/utils/dateUtils';
import { formatNumberTH } from '@/services/colorectalScreening';
import type {
  LabResultSummary,
  MonthlyScreeningTrend,
  LabResultCategory,
} from '@/types/colorectalScreening';

interface ScreeningChartsProps {
  monthlyTrend: MonthlyScreeningTrend[];
  labSummary: LabResultSummary;
}

const CATEGORY_COLORS: Record<LabResultCategory, string> = {
  negative: '#16a34a', // เขียว = ดี / ปกติ
  positive: '#dc2626', // แดง = น่ากังวล / ผิดปกติ
  pending: '#64748b',  // เทา = รอผลตรวจ
  other: '#d97706',    // เหลืองอำพัน = ไม่สมบูรณ์ / อื่นๆ
};

const CATEGORY_LABELS: Record<LabResultCategory, string> = {
  negative: 'ผลลบ (ปกติ)',
  positive: 'ผลบวก (น่ากังวล)',
  pending: 'รอผลตรวจ',
  other: 'สิ่งส่งตรวจไม่สมบูรณ์/อื่นๆ',
};

export function ScreeningCharts({ monthlyTrend, labSummary }: ScreeningChartsProps) {
  const chartTrendData = monthlyTrend.map((row) => ({
    ...row,
    monthLabel: formatMonthYearShortBE(row.month),
    monthFull: formatMonthYearFullBE(row.month),
  }));

  const pieData = [
    { name: CATEGORY_LABELS.negative, value: labSummary.negativeCount, color: CATEGORY_COLORS.negative },
    { name: CATEGORY_LABELS.positive, value: labSummary.positiveCount, color: CATEGORY_COLORS.positive },
    { name: CATEGORY_LABELS.pending, value: labSummary.pendingCount, color: CATEGORY_COLORS.pending },
    { name: CATEGORY_LABELS.other, value: labSummary.otherCount, color: CATEGORY_COLORS.other },
  ].filter((item) => item.value > 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* (3) Monthly Screening Trend Chart */}
      <Card className="border-slate-200/80 bg-white shadow-sm lg:col-span-7">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold text-slate-900">
            แนวโน้มผลการคัดกรองรายเดือน
          </CardTitle>
          <CardDescription>
            เปรียบเทียบจำนวนผู้รับการตรวจ Occult blood แยกตามผลตรวจ (หน่วย: ครั้ง) และจำนวนวินิจฉัย Z121
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartTrendData.length === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
              ไม่มีข้อมูลแนวโน้มรายเดือนในช่วงเวลาที่เลือก
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartTrendData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#475569' }}
                    tickFormatter={(v: number) => formatNumberTH(v)}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      `${formatNumberTH(Number(value ?? 0))} ครั้ง`,
                      String(name),
                    ]}
                    labelFormatter={(_label, payload) => {
                      const first = payload?.[0]?.payload as { monthFull?: string } | undefined;
                      return first?.monthFull ? `เดือน ${first.monthFull}` : '';
                    }}
                    contentStyle={{
                      borderRadius: '0.5rem',
                      borderColor: '#e2e8f0',
                      fontSize: '0.8125rem',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                  <Bar
                    dataKey="negativeCount"
                    name="ผลลบ (ปกติ)"
                    stackId="result"
                    fill={CATEGORY_COLORS.negative}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="positiveCount"
                    name="ผลบวก (น่ากังวล)"
                    stackId="result"
                    fill={CATEGORY_COLORS.positive}
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="otherCount"
                    name="รอผล / อื่นๆ"
                    stackId="result"
                    fill={CATEGORY_COLORS.other}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="z121Count"
                    name="วินิจฉัย Z121"
                    fill="#6366f1"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* (4) Lab Result Summary */}
      <Card className="border-slate-200/80 bg-white shadow-sm lg:col-span-5">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold text-slate-900">
            สรุปผล Lab Result (Occult blood)
          </CardTitle>
          <CardDescription>
            สัดส่วนผลการตรวจทั้งหมด {formatNumberTH(labSummary.total)} รายการ
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {pieData.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
              ยังไม่พบผลตรวจ Lab ในช่วงเวลาที่เลือก
            </div>
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${formatNumberTH(Number(value ?? 0))} รายการ`, 'จำนวน']}
                    />
                    <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Raw lab result breakdown */}
              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-600">รายละเอียดค่าผล Lab ที่บันทึกในระบบ</p>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {labSummary.breakdown.map((item) => {
                    const badgeClass =
                      item.category === 'negative'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : item.category === 'positive'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : item.category === 'pending'
                            ? 'bg-slate-100 text-slate-700 border-slate-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200';

                    return (
                      <div
                        key={`${item.labItemName}-${item.resultLabel}`}
                        className="flex items-center justify-between rounded-md bg-slate-50/70 px-2.5 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge variant="outline" className={`shrink-0 ${badgeClass}`}>
                            {item.resultLabel}
                          </Badge>
                        </div>
                        <div className="shrink-0 font-medium text-slate-700">
                          {formatNumberTH(item.count)} ครั้ง{' '}
                          <span className="text-slate-400">({item.percentage.toFixed(1)}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
