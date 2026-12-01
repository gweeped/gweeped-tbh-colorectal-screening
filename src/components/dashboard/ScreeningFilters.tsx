// =============================================================================
// Screening Filters - Date Preset / Custom Range & Target Age Range Selector
// =============================================================================

import { useState } from 'react';
import { Calendar, Users } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDateBE } from '@/utils/dateUtils';
import type { DatePreset, ScreeningFilter } from '@/types/colorectalScreening';

interface ScreeningFiltersProps {
  filter: ScreeningFilter;
  isLoading: boolean;
  onPresetChange: (preset: DatePreset) => void;
  onCustomDateChange: (startDate: string, endDate: string) => void;
  onAgeRangeChange: (minAge: number, maxAge: number) => void;
}

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'today', label: 'วันนี้' },
  { value: '7d', label: '7 วัน' },
  { value: '30d', label: '30 วัน' },
  { value: 'this_month', label: 'เดือนนี้' },
  { value: 'this_year', label: 'ปีนี้' },
  { value: 'custom', label: 'กำหนดช่วงเอง' },
];

const AGE_PRESETS: { label: string; min: number; max: number }[] = [
  { label: '50–70 ปี (เกณฑ์ สธ.)', min: 50, max: 70 },
  { label: '45–75 ปี', min: 45, max: 75 },
  { label: '60 ปีขึ้นไป', min: 60, max: 120 },
  { label: 'ทุกช่วงอายุ', min: 0, max: 120 },
];

export function ScreeningFilters({
  filter,
  isLoading,
  onPresetChange,
  onCustomDateChange,
  onAgeRangeChange,
}: ScreeningFiltersProps) {
  const [minAgeInput, setMinAgeInput] = useState(String(filter.minAge));
  const [maxAgeInput, setMaxAgeInput] = useState(String(filter.maxAge));
  const [customStart, setCustomStart] = useState(filter.startDate);
  const [customEnd, setCustomEnd] = useState(filter.endDate);

  const handleSelectAgePreset = (min: number, max: number) => {
    setMinAgeInput(String(min));
    setMaxAgeInput(String(max));
    onAgeRangeChange(min, max);
  };

  const handleSelectDatePreset = (preset: DatePreset) => {
    onPresetChange(preset);
  };

  const handleApplyAge = (e: React.FormEvent) => {
    e.preventDefault();
    const min = Number(minAgeInput);
    const max = Number(maxAgeInput);
    if (!Number.isFinite(min) || !Number.isFinite(max)) return;
    onAgeRangeChange(min, max);
  };

  const handleApplyCustomDate = (e: React.FormEvent) => {
    e.preventDefault();
    onCustomDateChange(customStart, customEnd);
  };

  return (
    <Card className="border-slate-200/80 bg-white/95 shadow-sm">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          {/* Date Range Filter */}
          <div className="space-y-2.5 flex-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Calendar className="h-4 w-4 text-sky-600" />
              <span>ช่วงเวลาการคัดกรอง</span>
              <span className="text-xs font-normal text-slate-500">
                ({formatDateBE(filter.startDate)} – {formatDateBE(filter.endDate)})
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="ตัวกรองช่วงเวลา">
              {DATE_PRESETS.map((item) => {
                const active = filter.preset === item.value;
                return (
                  <Button
                    key={item.value}
                    type="button"
                    size="sm"
                    variant={active ? 'default' : 'outline'}
                    disabled={isLoading}
                    onClick={() => handleSelectDatePreset(item.value)}
                    className={
                      active
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                    }
                  >
                    {item.label}
                  </Button>
                );
              })}
            </div>

            {filter.preset === 'custom' && (
              <form
                onSubmit={handleApplyCustomDate}
                className="flex flex-wrap items-end gap-2 pt-1"
              >
                <div>
                  <label htmlFor="custom-start-date" className="block text-xs text-slate-500 mb-1">
                    ตั้งแต่วันที่
                  </label>
                  <Input
                    id="custom-start-date"
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="h-8 w-40 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="custom-end-date" className="block text-xs text-slate-500 mb-1">
                    ถึงวันที่
                  </label>
                  <Input
                    id="custom-end-date"
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="h-8 w-40 text-xs"
                  />
                </div>
                <Button type="submit" size="sm" disabled={isLoading} className="h-8">
                  ค้นหาช่วงวันที่
                </Button>
              </form>
            )}
          </div>

          {/* Target Population Age Range Filter */}
          <div className="space-y-2.5 lg:border-l lg:border-slate-200 lg:pl-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Users className="h-4 w-4 text-emerald-600" />
              <span>ช่วงอายุประชากรเป้าหมายในเขต</span>
              <span className="text-xs font-normal text-slate-500">
                ({filter.minAge}–{filter.maxAge} ปี)
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="ตัวกรองช่วงอายุสำเร็จรูป">
              {AGE_PRESETS.map((preset) => {
                const active = filter.minAge === preset.min && filter.maxAge === preset.max;
                return (
                  <Button
                    key={preset.label}
                    type="button"
                    size="sm"
                    variant={active ? 'default' : 'outline'}
                    disabled={isLoading}
                    onClick={() => handleSelectAgePreset(preset.min, preset.max)}
                    className={
                      active
                        ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-100'
                    }
                  >
                    {preset.label}
                  </Button>
                );
              })}
            </div>

            <form onSubmit={handleApplyAge} className="flex flex-wrap items-center gap-2">
              <label htmlFor="min-age-input" className="text-xs text-slate-600">
                อายุตั้งแต่
              </label>
              <Input
                id="min-age-input"
                type="number"
                min={0}
                max={120}
                value={minAgeInput}
                onChange={(e) => setMinAgeInput(e.target.value)}
                className="h-8 w-20 text-xs text-center"
                aria-label="อายุต่ำสุด"
              />
              <span className="text-xs text-slate-500">ถึง</span>
              <Input
                id="max-age-input"
                type="number"
                min={0}
                max={120}
                value={maxAgeInput}
                onChange={(e) => setMaxAgeInput(e.target.value)}
                className="h-8 w-20 text-xs text-center"
                aria-label="อายุสูงสุด"
              />
              <span className="text-xs text-slate-500">ปี</span>
              <Button
                type="submit"
                size="sm"
                variant="secondary"
                disabled={isLoading}
                className="h-8 text-xs"
              >
                ปรับช่วงอายุ
              </Button>
            </form>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
