// =============================================================================
// Colorectal Cancer Screening Dashboard - State & Data Hook
// =============================================================================

import { useState, useCallback, useEffect, useRef } from 'react';
import { useBmsSessionContext } from '@/contexts/BmsSessionContext';
import { fetchColorectalScreeningDashboard } from '@/services/colorectalScreening';
import { getDateRangeForPreset } from '@/utils/dateUtils';
import type {
  ColorectalScreeningDashboardData,
  DatePreset,
  ScreeningFilter,
} from '@/types/colorectalScreening';

export const DEFAULT_MIN_AGE = 50;
export const DEFAULT_MAX_AGE = 70;

function createInitialFilter(): ScreeningFilter {
  const { startDate, endDate } = getDateRangeForPreset('this_year');
  return {
    preset: 'this_year',
    startDate,
    endDate,
    minAge: DEFAULT_MIN_AGE,
    maxAge: DEFAULT_MAX_AGE,
  };
}

export function useColorectalScreening() {
  const { session, sessionState, executeQuery } = useBmsSessionContext();
  const [filter, setFilter] = useState<ScreeningFilter>(createInitialFilter);
  const [data, setData] = useState<ColorectalScreeningDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const requestSeqRef = useRef(0);

  const loadData = useCallback(
    async (activeFilter: ScreeningFilter) => {
      if (sessionState !== 'connected' || !session) return;

      const seq = ++requestSeqRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const result = await fetchColorectalScreeningDashboard(
          executeQuery,
          session.databaseType,
          activeFilter,
        );
        if (seq !== requestSeqRef.current) return;
        setData(result);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        setError(
          err instanceof Error
            ? err
            : new Error('ไม่สามารถโหลดข้อมูลการคัดกรองมะเร็งลำไส้ได้'),
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [sessionState, session, executeQuery],
  );

  useEffect(() => {
    void loadData(filter);
  }, [filter, loadData]);

  const setPreset = useCallback((preset: DatePreset) => {
    setFilter((prev) => {
      const range = getDateRangeForPreset(preset, new Date(), prev.startDate, prev.endDate);
      return { ...prev, preset, ...range };
    });
  }, []);

  const setCustomDateRange = useCallback((startDate: string, endDate: string) => {
    if (!startDate || !endDate) return;
    const normalizedStart = startDate <= endDate ? startDate : endDate;
    const normalizedEnd = startDate <= endDate ? endDate : startDate;
    setFilter((prev) => ({
      ...prev,
      preset: 'custom',
      startDate: normalizedStart,
      endDate: normalizedEnd,
    }));
  }, []);

  const setAgeRange = useCallback((minAge: number, maxAge: number) => {
    const safeMin = Math.max(0, Math.min(120, Math.trunc(minAge)));
    const safeMax = Math.max(0, Math.min(120, Math.trunc(maxAge)));
    const finalMin = Math.min(safeMin, safeMax);
    const finalMax = Math.max(safeMin, safeMax);
    setFilter((prev) => ({
      ...prev,
      minAge: finalMin,
      maxAge: finalMax,
    }));
  }, []);

  const refetch = useCallback(() => {
    void loadData(filter);
  }, [filter, loadData]);

  return {
    filter,
    data,
    isLoading,
    error,
    setPreset,
    setCustomDateRange,
    setAgeRange,
    refetch,
  };
}
