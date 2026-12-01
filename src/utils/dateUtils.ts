// =============================================================================
// BMS Session KPI Dashboard - Date Formatting Helpers (T020)
// =============================================================================

import { format, subDays, startOfMonth, startOfYear, differenceInCalendarDays, parseISO } from 'date-fns';
import { th } from 'date-fns/locale';
import type { DatePreset } from '@/types/colorectalScreening';

// ---------------------------------------------------------------------------
// Internal helper
// ---------------------------------------------------------------------------

/**
 * Normalises a `Date` object or ISO-8601 string into a `Date`.
 */
function toDate(date: Date | string): Date {
  if (typeof date === 'string') {
    return parseISO(date);
  }
  return date;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Formats a date as a human-readable string.
 *
 * @example formatDate(new Date(2026, 2, 17)) // "Mar 17, 2026"
 *
 * @param date - A `Date` object or ISO-8601 string.
 * @returns The formatted date string in `'MMM dd, yyyy'` format.
 */
export function formatDate(date: Date | string): string {
  return format(toDate(date), 'd MMM yyyy', { locale: th });
}

/**
 * Formats a date with time as a human-readable string.
 *
 * @example formatDateTime(new Date(2026, 2, 17, 14, 30)) // "Mar 17, 2026 14:30"
 *
 * @param date - A `Date` object or ISO-8601 string.
 * @returns The formatted date-time string in `'MMM dd, yyyy HH:mm'` format.
 */
export function formatDateTime(date: Date | string): string {
  return format(toDate(date), 'd MMM yyyy HH:mm', { locale: th });
}

/**
 * Formats a date as an ISO-8601 date string (date portion only).
 *
 * @example formatDateISO(new Date(2026, 2, 17)) // "2026-03-17"
 *
 * @param date - A `Date` object or ISO-8601 string.
 * @returns The formatted date string in `'yyyy-MM-dd'` format.
 */
export function formatDateISO(date: Date | string): string {
  return format(toDate(date), 'yyyy-MM-dd');
}

/**
 * Returns the ISO date strings for a range spanning the last N days up to today.
 *
 * @example getDateRange(7) // { startDate: "2026-03-10", endDate: "2026-03-17" }
 *
 * @param days - Number of days to look back from today.
 * @returns An object with `startDate` and `endDate` in `'yyyy-MM-dd'` format.
 */
export function getDateRange(days: number): { startDate: string; endDate: string } {
  const today = new Date();
  const start = subDays(today, days);

  return {
    startDate: formatDateISO(start),
    endDate: formatDateISO(today),
  };
}

/**
 * Returns a `Date` object representing N days ago from today.
 *
 * @param days - Number of days to subtract from today.
 * @returns A `Date` object N days in the past.
 */
export function getRelativeDate(days: number): Date {
  return subDays(new Date(), days);
}

// ---------------------------------------------------------------------------
// Thai Buddhist Era (พ.ศ.) formatting & preset range helpers
// ---------------------------------------------------------------------------

const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
] as const;

const THAI_MONTHS_FULL = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
] as const;

/**
 * Formats a date in Thai Buddhist Era (พ.ศ.), e.g. `"1 ธ.ค. 2569"`.
 * Returns `'-'` when input is null, empty, or invalid.
 */
export function formatDateBE(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const parsed = toDate(date);
  if (Number.isNaN(parsed.getTime())) return '-';

  const day = parsed.getDate();
  const month = THAI_MONTHS_SHORT[parsed.getMonth()];
  const yearBE = parsed.getFullYear() + 543;
  return `${day} ${month} ${yearBE}`;
}

/**
 * Formats a date and time in Thai Buddhist Era (พ.ศ.), e.g. `"1 ธ.ค. 2569 14:05"`.
 */
export function formatDateTimeBE(date: Date | string | null | undefined): string {
  if (!date) return '-';
  const parsed = toDate(date);
  if (Number.isNaN(parsed.getTime())) return '-';

  const hours = String(parsed.getHours()).padStart(2, '0');
  const minutes = String(parsed.getMinutes()).padStart(2, '0');
  return `${formatDateBE(parsed)} ${hours}:${minutes} น.`;
}

/**
 * Formats `"YYYY-MM"` to short Thai Buddhist Era label, e.g. `"พ.ย. 69"`.
 */
export function formatMonthYearShortBE(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11) {
    return yearMonth;
  }
  const shortYearBE = String((year + 543) % 100).padStart(2, '0');
  return `${THAI_MONTHS_SHORT[monthIdx]} ${shortYearBE}`;
}

/**
 * Formats `"YYYY-MM"` to full Thai Buddhist Era label, e.g. `"พฤศจิกายน 2569"`.
 */
export function formatMonthYearFullBE(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11) {
    return yearMonth;
  }
  return `${THAI_MONTHS_FULL[monthIdx]} ${year + 543}`;
}

/**
 * Computes ISO start/end date strings for a dashboard date preset.
 */
export function getDateRangeForPreset(
  preset: DatePreset,
  referenceDate: Date = new Date(),
  customStart?: string,
  customEnd?: string,
): { startDate: string; endDate: string } {
  const endDate = formatDateISO(referenceDate);

  switch (preset) {
    case 'today':
      return { startDate: endDate, endDate };
    case '7d':
      return { startDate: formatDateISO(subDays(referenceDate, 6)), endDate };
    case '30d':
      return { startDate: formatDateISO(subDays(referenceDate, 29)), endDate };
    case 'this_month':
      return { startDate: formatDateISO(startOfMonth(referenceDate)), endDate };
    case 'this_year':
      return { startDate: formatDateISO(startOfYear(referenceDate)), endDate };
    case 'custom':
      return {
        startDate: customStart || formatDateISO(startOfYear(referenceDate)),
        endDate: customEnd || endDate,
      };
  }
}

/**
 * Computes the immediately preceding period of the same inclusive day length.
 */
export function getPreviousPeriodRange(
  startDate: string,
  endDate: string,
): { startDate: string; endDate: string } {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const spanDays = Math.max(0, differenceInCalendarDays(end, start));
  const prevEnd = subDays(start, 1);
  const prevStart = subDays(prevEnd, spanDays);

  return {
    startDate: formatDateISO(prevStart),
    endDate: formatDateISO(prevEnd),
  };
}
