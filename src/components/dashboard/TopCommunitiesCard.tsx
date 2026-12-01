// =============================================================================
// Top Communities Card - TOP ชุมชนที่ได้รับการคัดกรองมากที่สุด
// =============================================================================

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatNumberTH } from '@/services/colorectalScreening';
import type { TopCommunityItem } from '@/types/colorectalScreening';

interface TopCommunitiesCardProps {
  communities: TopCommunityItem[];
}

export function TopCommunitiesCard({ communities }: TopCommunitiesCardProps) {
  const chartData = communities.map((c) => ({
    ...c,
    displayName: c.villageMoo ? `ม.${c.villageMoo} ${c.villageName}` : c.villageName,
  }));

  return (
    <Card className="border-slate-200/80 bg-white shadow-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-emerald-600" />
          <CardTitle className="text-base font-semibold text-slate-900">
            TOP ชุมชนที่ได้รับการคัดกรองมากที่สุด (10 อันดับแรก)
          </CardTitle>
        </div>
        <CardDescription>
          จัดอันดับตามจำนวนประชากรในเขตที่เข้ารับการคัดกรอง พร้อมอัตราความครอบคลุมและจำนวนพบผลบวก
        </CardDescription>
      </CardHeader>

      <CardContent>
        {communities.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
            ไม่พบข้อมูลชุมชนที่ได้รับการคัดกรองในช่วงเวลาและช่วงอายุที่เลือก
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Horizontal Bar Chart */}
            <div className="h-72 w-full xl:col-span-5">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickFormatter={(v: number) => formatNumberTH(v)}
                  />
                  <YAxis
                    type="category"
                    dataKey="displayName"
                    width={130}
                    tick={{ fontSize: 11, fill: '#334155' }}
                  />
                  <Tooltip
                    formatter={(value, name) => [`${formatNumberTH(Number(value ?? 0))} ราย`, String(name)]}
                    contentStyle={{ borderRadius: '0.5rem', borderColor: '#e2e8f0', fontSize: '0.8125rem' }}
                  />
                  <Bar
                    dataKey="screenedCount"
                    name="คัดกรองแล้ว"
                    fill="#0284c7"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Community Ranking Table */}
            <div className="xl:col-span-7 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/80">
                    <TableHead className="w-12 text-center">อันดับ</TableHead>
                    <TableHead>ชุมชน / หมู่บ้าน</TableHead>
                    <TableHead className="text-right">กลุ่มเป้าหมาย (คน)</TableHead>
                    <TableHead className="text-right">คัดกรองแล้ว (ราย)</TableHead>
                    <TableHead className="text-right">ครอบคลุม (%)</TableHead>
                    <TableHead className="text-right">ผลบวก (ราย)</TableHead>
                    <TableHead className="text-right">Diag Z121 (ครั้ง)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {communities.map((item, idx) => (
                    <TableRow key={item.villageId}>
                      <TableCell className="text-center font-semibold text-slate-600">
                        {idx + 1}
                      </TableCell>
                      <TableCell className="font-medium text-slate-900">
                        {item.villageMoo ? `หมู่ ${item.villageMoo} ` : ''}
                        {item.villageName}
                      </TableCell>
                      <TableCell className="text-right text-slate-600">
                        {formatNumberTH(item.targetPopulation)}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-sky-700">
                        {formatNumberTH(item.screenedCount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={
                            item.coveragePercent >= 50
                              ? 'font-medium text-emerald-700'
                              : 'text-slate-600'
                          }
                        >
                          {item.coveragePercent.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span
                          className={
                            item.positiveCount > 0
                              ? 'inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700'
                              : 'text-slate-400'
                          }
                        >
                          {formatNumberTH(item.positiveCount)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right text-slate-700">
                        {formatNumberTH(item.z121Count)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
