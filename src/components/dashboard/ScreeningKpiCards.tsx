// =============================================================================
// Screening KPI Cards - Top Executive & Operational Summary Cards
// =============================================================================

import {
  Users,
  FlaskConical,
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { formatDateBE } from '@/utils/dateUtils';
import { formatNumberTH } from '@/services/colorectalScreening';
import type { ScreeningKpiSummary } from '@/types/colorectalScreening';

interface ScreeningKpiCardsProps {
  kpis: ScreeningKpiSummary;
  minAge: number;
  maxAge: number;
}

function ComparisonPill({
  changePercent,
  previousValue,
  unit,
  invertSemantic = false,
}: {
  changePercent: number | null;
  previousValue: number;
  unit: string;
  invertSemantic?: boolean;
}) {
  if (changePercent === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
        <Minus className="h-3 w-3" />
        ช่วงก่อนหน้า {formatNumberTH(previousValue)} {unit}
      </span>
    );
  }

  const isUp = changePercent > 0;
  const isZero = changePercent === 0;

  let toneClass = 'bg-slate-100 text-slate-600';
  if (!isZero) {
    const isGood = invertSemantic ? !isUp : isUp;
    toneClass = isGood
      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
      : 'bg-rose-50 text-rose-700 border border-rose-200';
  }

  const sign = isUp ? '+' : '';

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${toneClass}`}>
      {isZero ? (
        <Minus className="h-3 w-3" />
      ) : isUp ? (
        <TrendingUp className="h-3 w-3" />
      ) : (
        <TrendingDown className="h-3 w-3" />
      )}
      <span>
        {sign}
        {changePercent.toFixed(1)}% เทียบช่วงก่อนหน้า
      </span>
    </span>
  );
}

export function ScreeningKpiCards({ kpis, minAge, maxAge }: ScreeningKpiCardsProps) {
  return (
    <section aria-label="ตัวชี้วัดสำคัญการคัดกรอง" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* KPI 1: Total Screened vs Target In-Area Population */}
      <Card className="border-slate-200/80 bg-white shadow-sm">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-slate-500">จำนวนคัดกรองทั้งหมด</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {formatNumberTH(kpis.totalScreened.current)}{' '}
                <span className="text-base font-normal text-slate-500">ราย</span>
              </p>
            </div>
            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-600">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="space-y-1.5">
            <ComparisonPill
              changePercent={kpis.totalScreened.changePercent}
              previousValue={kpis.totalScreened.previous}
              unit="ราย"
            />
            <p className="text-xs text-slate-500">
              ประชากรในเขต ({minAge}–{maxAge} ปี):{' '}
              <strong className="text-slate-700">{formatNumberTH(kpis.totalTargetPopulation)}</strong>{' '}
              คน (ครอบคลุม <strong className="text-sky-700">{kpis.coverageRatePercent.toFixed(1)}%</strong>)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* KPI 2: Occult Blood Lab Count + Latest Lab Date */}
      <Card className="border-slate-200/80 bg-white shadow-sm">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-slate-500">พบการตรวจ Lab &ldquo;Occult blood&rdquo;</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {formatNumberTH(kpis.occultBloodLabCount.current)}{' '}
                <span className="text-base font-normal text-slate-500">ครั้ง</span>
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <FlaskConical className="h-5 w-5" />
            </div>
          </div>
          <div className="space-y-1.5">
            <ComparisonPill
              changePercent={kpis.occultBloodLabCount.changePercent}
              previousValue={kpis.occultBloodLabCount.previous}
              unit="ครั้ง"
            />
            <p className="text-xs text-slate-500">
              วันที่ตรวจ Lab ล่าสุด:{' '}
              <strong className="text-slate-800">{formatDateBE(kpis.latestLabDate)}</strong>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* KPI 3: ICD-10 Z121 Diagnosis + Latest Diag Date */}
      <Card className="border-slate-200/80 bg-white shadow-sm">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-slate-500">การวินิจฉัยรหัส &ldquo;Z121&rdquo;</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {formatNumberTH(kpis.z121DiagCount.current)}{' '}
                <span className="text-base font-normal text-slate-500">ครั้ง</span>
              </p>
            </div>
            <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
              <Stethoscope className="h-5 w-5" />
            </div>
          </div>
          <div className="space-y-1.5">
            <ComparisonPill
              changePercent={kpis.z121DiagCount.changePercent}
              previousValue={kpis.z121DiagCount.previous}
              unit="ครั้ง"
            />
            <p className="text-xs text-slate-500">
              วันที่ถูก Diag &apos;Z121&apos; ล่าสุด:{' '}
              <strong className="text-slate-800">{formatDateBE(kpis.latestDiagDate)}</strong>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* KPI 4: Positive vs Negative Semantic Summary */}
      <Card className="border-rose-200/70 bg-white shadow-sm">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-slate-500">ผลตรวจผิดปกติ (Positive)</p>
              <p className="mt-1 text-3xl font-bold tracking-tight text-rose-600">
                {formatNumberTH(kpis.positiveCount.current)}{' '}
                <span className="text-base font-normal text-rose-500">
                  ราย ({kpis.positiveRatePercent.toFixed(1)}%)
                </span>
              </p>
            </div>
            <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="space-y-1.5">
            <ComparisonPill
              changePercent={kpis.positiveCount.changePercent}
              previousValue={kpis.positiveCount.previous}
              unit="ราย"
              invertSemantic
            />
            <p className="flex items-center gap-1 text-xs text-emerald-700 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>ผลปกติ (Negative): {formatNumberTH(kpis.negativeCount.current)} ราย</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
