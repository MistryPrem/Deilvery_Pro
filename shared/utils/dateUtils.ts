export interface CalendarDay {
  date: Date;
  isoDate: string;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isDisabled: boolean;
}

export interface TimeSlot {
  value: string; // "HH:mm" 24-hour format
  label: string; // "hh:mm AM/PM" or "HH:mm"
  hours: number;
  minutes: number;
}

export const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseIsoDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) {
    const parsed = new Date(iso);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isSameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isDateDisabled(date: Date, minDate?: Date | null, maxDate?: Date | null): boolean {
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  if (minDate) {
    const minStart = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()).getTime();
    if (dayStart < minStart) return true;
  }
  if (maxDate) {
    const maxStart = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()).getTime();
    if (dayStart > maxStart) return true;
  }
  return false;
}

export function buildCalendarMonthGrid(
  year: number,
  month: number,
  minDate?: Date | null,
  maxDate?: Date | null,
): CalendarDay[] {
  const today = new Date();
  const firstDayOfMonth = new Date(year, month, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells: CalendarDay[] = [];

  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthDays - i);
    cells.push({
      date: d,
      isoDate: toIsoDate(d),
      dayOfMonth: d.getDate(),
      isCurrentMonth: false,
      isToday: isSameDay(d, today),
      isDisabled: isDateDisabled(d, minDate, maxDate),
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    cells.push({
      date: d,
      isoDate: toIsoDate(d),
      dayOfMonth: day,
      isCurrentMonth: true,
      isToday: isSameDay(d, today),
      isDisabled: isDateDisabled(d, minDate, maxDate),
    });
  }

  const remaining = 42 - cells.length;
  for (let day = 1; day <= remaining; day++) {
    const d = new Date(year, month + 1, day);
    cells.push({
      date: d,
      isoDate: toIsoDate(d),
      dayOfMonth: day,
      isCurrentMonth: false,
      isToday: isSameDay(d, today),
      isDisabled: isDateDisabled(d, minDate, maxDate),
    });
  }

  return cells;
}

export function formatDisplayDate(date: Date | null): string {
  if (!date) return '';
  return `${MONTH_NAMES[date.getMonth()].slice(0, 3)} ${pad2(date.getDate())}, ${date.getFullYear()}`;
}

export function formatTimeLabel(hours: number, minutes: number, use24Hour = false): string {
  if (use24Hour) {
    return `${pad2(hours)}:${pad2(minutes)}`;
  }
  const period = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${pad2(h12)}:${pad2(minutes)} ${period}`;
}

export function generateTimeSlots(stepMinutes = 30, use24Hour = false): TimeSlot[] {
  const safeStep = stepMinutes > 0 && stepMinutes <= 60 ? stepMinutes : 30;
  const slots: TimeSlot[] = [];
  for (let total = 0; total < 24 * 60; total += safeStep) {
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    slots.push({
      value: `${pad2(hours)}:${pad2(minutes)}`,
      label: formatTimeLabel(hours, minutes, use24Hour),
      hours,
      minutes,
    });
  }
  return slots;
}

export function combineDateAndTimeToIsoUtc(date: Date, timeHHmm: string): string {
  const [hStr, mStr] = timeHHmm.split(':');
  const hours = Number(hStr) || 0;
  const minutes = Number(mStr) || 0;
  const combined = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes, 0, 0);
  return combined.toISOString();
}
