// =============================================================================
// Colorectal Cancer Screening Dashboard - Main Home Page
// =============================================================================

import { RefreshCw, AlertCircle, SearchX, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useColorectalScreening } from '@/hooks/useColorectalScreening';
import { ScreeningFilters } from '@/components/dashboard/ScreeningFilters';
import { ScreeningKpiCards } from '@/components/dashboard/ScreeningKpiCards';
import { ScreeningCharts } from '@/components/dashboard/ScreeningCharts';
import { TopCommunitiesCard } from '@/components/dashboard/TopCommunitiesCard';
import { ScreeningRecordsTable } from '@/components/dashboard/ScreeningRecordsTable';
import { formatDateTimeBE } from '@/utils/dateUtils';

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="กำลังโหลดข้อมูล">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <Card key={n} className="border-slate-200/80 bg-white">
            <CardContent className="p-5 space-y-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-9 w-28" />
              <Skeleton className="h-4 w-44" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-80 rounded-xl lg:col-span-7" />
        <Skeleton className="h-80 rounded-xl lg:col-span-5" />
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

export default function ColorectalScreeningDashboard() {
  const {
    filter,
    data,
    isLoading,
    error,
    setPreset,
    setCustomDateRange,
    setAgeRange,
    refetch,
  } = useColorectalScreening();

  const isEmpty =
    !isLoading &&
    !error &&
    data !== null &&
    data.kpis.occultBloodLabCount.current === 0 &&
    data.kpis.z121DiagCount.current === 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            ระบบคัดกรองมะเร็งลำไส้ใหญ่และไส้ตรง
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            ติดตามความครอบคลุมการตรวจ Occult blood และการวินิจฉัย Z121 ในกลุ่มประชากรเป้าหมายในเขตรับผิดชอบ (HOSxP)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {data?.lastUpdatedAt && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-600">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span>ข้อมูลล่าสุด: {formatDateTimeBE(data.lastUpdatedAt)}</span>
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refetch}
            disabled={isLoading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>รีเฟรชข้อมูล</span>
          </Button>
        </div>
      </header>

      {/* Filters */}
      <ScreeningFilters
        filter={filter}
        isLoading={isLoading}
        onPresetChange={setPreset}
        onCustomDateChange={setCustomDateRange}
        onAgeRangeChange={setAgeRange}
      />

      {/* Loading State */}
      {isLoading && <DashboardSkeleton />}

      {/* Error State */}
      {!isLoading && error && (
        <Card className="border-rose-200 bg-rose-50/70">
          <CardContent className="flex flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="rounded-full bg-rose-100 p-3 text-rose-600">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-rose-900">
                ไม่สามารถดึงข้อมูลการคัดกรองจากฐานข้อมูล HOSxP ได้
              </h2>
              <p className="text-sm text-rose-700">{error.message}</p>
            </div>
            <Button type="button" onClick={refetch} variant="destructive" size="sm">
              <RefreshCw className="h-4 w-4 mr-1.5" />
              ลองใหม่
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {isEmpty && data && (
        <>
          <ScreeningKpiCards kpis={data.kpis} minAge={filter.minAge} maxAge={filter.maxAge} />
          <Card className="border-slate-200 bg-white">
            <CardContent className="flex flex-col items-center justify-center gap-3 p-10 text-center">
              <div className="rounded-full bg-slate-100 p-3 text-slate-500">
                <SearchX className="h-6 w-6" />
              </div>
              <div className="space-y-1 max-w-md">
                <h2 className="text-base font-semibold text-slate-800">
                  ไม่พบข้อมูลการคัดกรอง Occult blood หรือ Diag Z121 ในช่วงเวลาที่เลือก
                </h2>
                <p className="text-sm text-slate-500">
                  ลองขยายช่วงเวลาเป็น &ldquo;ปีนี้&rdquo; หรือปรับช่วงอายุเป้าหมาย (เช่น 50–70 ปี) เพื่อดูข้อมูลเพิ่มเติม
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Populated Dashboard */}
      {!isLoading && !error && data && !isEmpty && (
        <div className="space-y-6">
          <ScreeningKpiCards kpis={data.kpis} minAge={filter.minAge} maxAge={filter.maxAge} />
          <ScreeningCharts monthlyTrend={data.monthlyTrend} labSummary={data.labSummary} />
          <TopCommunitiesCard communities={data.topCommunities} />
          <ScreeningRecordsTable
            records={data.records}
            startDate={filter.startDate}
            endDate={filter.endDate}
          />
        </div>
      )}
    </div>
  );
}
